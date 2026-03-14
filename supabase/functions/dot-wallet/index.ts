import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const DOT_BASE_URL = "https://gateway.dotbank.africa";

async function getDotAccessToken(): Promise<string> {
  const clientId = Deno.env.get("DOT_CLIENT_ID");
  const clientSecret = Deno.env.get("DOT_CLIENT_SECRET");

  if (!clientId || !clientSecret) {
    throw new Error("WALLET_CONFIG_ERROR");
  }

  const credentials = btoa(`${clientId}:${clientSecret}`);

  const response = await fetch(`${DOT_BASE_URL}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("DOT auth error:", errorText);
    throw new Error("WALLET_AUTH_ERROR");
  }

  const data = await response.json();
  return data.access_token;
}

function getSupabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

function getSupabaseClient(authHeader: string) {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );
}

async function getUserFromRequest(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Missing authorization header");

  const supabase = getSupabaseClient(authHeader);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Unauthorized");
  return { user, supabase, authHeader };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    switch (action) {
      case "create-wallet":
        return await handleCreateWallet(req);
      case "get-wallet":
        return await handleGetWallet(req);
      case "transfer":
        return await handleTransfer(req);
      case "get-transactions":
        return await handleGetTransactions(req);
      case "pay-appointment":
        return await handlePayAppointment(req);
      case "pay-insurance":
        return await handlePayInsurance(req);
      case "webhook":
        return await handleWebhook(req);
      default:
        return jsonResponse({ error: "Invalid action" }, 400);
    }
  } catch (error: unknown) {
    console.error("Wallet error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    
    // Return user-friendly errors
    if (message === "WALLET_CONFIG_ERROR") {
      return jsonResponse({ error: "Wallet service is being configured. Please try again later.", errorCode: "CONFIG_ERROR" }, 503);
    }
    if (message === "WALLET_AUTH_ERROR") {
      return jsonResponse({ error: "Wallet service is temporarily unavailable. Please try again later.", errorCode: "AUTH_ERROR" }, 503);
    }
    
    return jsonResponse({ error: message }, 500);
  }
});

async function handleCreateWallet(req: Request) {
  const { user } = await getUserFromRequest(req);
  const body = await req.json();
  const { firstname, lastname, dateOfBirth, gender } = body;

  if (!firstname || !lastname) {
    return jsonResponse({ error: "First name and last name are required" }, 400);
  }

  const supabaseAdmin = getSupabaseAdmin();

  // Check if wallet already exists
  const { data: existingWallet } = await supabaseAdmin
    .from("wallets")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingWallet?.dot_account_no) {
    return jsonResponse({ error: "Wallet already exists", wallet: existingWallet }, 400);
  }

  const externalId = `imisi-${user.id}`;

  // Create virtual account on DOT
  const token = await getDotAccessToken();
  const dotResponse = await fetch(`${DOT_BASE_URL}/api/v1/vaas`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      dateOfBirth: dateOfBirth || "1990-01-01",
      externalId,
      firstname,
      gender: gender || "MALE",
      lastname,
    }),
  });

  if (!dotResponse.ok) {
    const errorText = await dotResponse.text();
    console.error("DOT create account error:", errorText);
    throw new Error("Could not create virtual account. Please try again later.");
  }

  const dotData = await dotResponse.json();

  // Upsert wallet record
  const walletData = {
    user_id: user.id,
    dot_external_id: externalId,
    dot_account_no: dotData.accountNo,
    dot_account_id: dotData.id,
    status: dotData.status === "ACTIVE" ? "active" : "pending",
    balance: 0,
  };

  let wallet;
  if (existingWallet) {
    const { data, error } = await supabaseAdmin
      .from("wallets")
      .update(walletData)
      .eq("id", existingWallet.id)
      .select()
      .single();
    if (error) throw error;
    wallet = data;
  } else {
    const { data, error } = await supabaseAdmin
      .from("wallets")
      .insert(walletData)
      .select()
      .single();
    if (error) throw error;
    wallet = data;
  }

  return jsonResponse({ success: true, wallet });
}

async function handleGetWallet(req: Request) {
  const { user } = await getUserFromRequest(req);
  const supabaseAdmin = getSupabaseAdmin();

  const { data: wallet, error } = await supabaseAdmin
    .from("wallets")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  return jsonResponse({ wallet });
}

async function handleTransfer(req: Request) {
  const { user } = await getUserFromRequest(req);
  const body = await req.json();
  const { amount, recipientAccountNo, recipientBankCode, recipientName, narration } = body;

  if (!amount || !recipientAccountNo || !recipientBankCode) {
    return jsonResponse({ error: "Amount, recipient account and bank code are required" }, 400);
  }

  const supabaseAdmin = getSupabaseAdmin();

  const { data: wallet, error: walletError } = await supabaseAdmin
    .from("wallets")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (walletError || !wallet) {
    return jsonResponse({ error: "Wallet not found" }, 404);
  }

  if (wallet.balance < amount) {
    return jsonResponse({ error: "Insufficient balance" }, 400);
  }

  const transactionRef = `imisi-txn-${Date.now()}-${Math.random().toString(36).substring(7)}`;

  const token = await getDotAccessToken();
  const transferResponse = await fetch(`${DOT_BASE_URL}/api/v1/transfers/submit`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      amount,
      remarks: narration || "Transfer from imisi Health wallet",
      channel: "WEB",
      transactionRef,
      sourceAccountNo: wallet.dot_account_no,
      sender: {
        accountNo: wallet.dot_account_no,
        fullName: recipientName || "imisi Health User",
        narration: narration || "Wallet transfer",
      },
      beneficiary: {
        accountNo: recipientAccountNo,
        fullName: recipientName || "Recipient",
        bankCode: recipientBankCode,
        narration: narration || "Wallet transfer",
      },
    }),
  });

  const transferData = await transferResponse.json();

  if (!transferResponse.ok) {
    console.error("DOT transfer error:", transferData);
    throw new Error("Transfer could not be completed. Please try again.");
  }

  const newBalance = wallet.balance - amount;
  await supabaseAdmin
    .from("wallets")
    .update({ balance: newBalance })
    .eq("id", wallet.id);

  const { data: transaction, error: txError } = await supabaseAdmin
    .from("wallet_transactions")
    .insert({
      wallet_id: wallet.id,
      type: "transfer",
      amount: -amount,
      balance_after: newBalance,
      description: narration || `Transfer to ${recipientName || recipientAccountNo}`,
      reference: transactionRef,
      dot_reference: transferData.transactionRef,
      recipient_account_no: recipientAccountNo,
      recipient_bank_code: recipientBankCode,
      recipient_name: recipientName,
      status: transferData.state === "SUCCEEDED" ? "completed" : "pending",
      metadata: transferData,
    })
    .select()
    .single();

  if (txError) console.error("Transaction record error:", txError);

  return jsonResponse({ success: true, transaction, transfer: transferData });
}

async function handleGetTransactions(req: Request) {
  const { user } = await getUserFromRequest(req);
  const supabaseAdmin = getSupabaseAdmin();

  const { data: wallet } = await supabaseAdmin
    .from("wallets")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!wallet) return jsonResponse({ transactions: [] });

  const { data: transactions, error } = await supabaseAdmin
    .from("wallet_transactions")
    .select("*")
    .eq("wallet_id", wallet.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  return jsonResponse({ transactions: transactions || [] });
}

async function handlePayAppointment(req: Request) {
  const { user } = await getUserFromRequest(req);
  const body = await req.json();
  const { appointmentId, amount } = body;

  if (!appointmentId || !amount || amount <= 0) {
    return jsonResponse({ error: "Appointment ID and valid amount are required" }, 400);
  }

  const supabaseAdmin = getSupabaseAdmin();

  const { data: wallet, error: walletError } = await supabaseAdmin
    .from("wallets")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (walletError || !wallet) {
    return jsonResponse({ error: "Wallet not found. Please create a wallet first." }, 404);
  }

  if (wallet.balance < amount) {
    return jsonResponse({ error: "Insufficient wallet balance" }, 400);
  }

  const { data: patient } = await supabaseAdmin
    .from("patients")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!patient) {
    return jsonResponse({ error: "Patient profile not found" }, 404);
  }

  const { data: appointment } = await supabaseAdmin
    .from("appointments")
    .select("id, provider_id, service_type")
    .eq("id", appointmentId)
    .eq("patient_id", patient.id)
    .single();

  if (!appointment) {
    return jsonResponse({ error: "Appointment not found or access denied" }, 404);
  }

  const newBalance = wallet.balance - amount;
  await supabaseAdmin
    .from("wallets")
    .update({ balance: newBalance })
    .eq("id", wallet.id);

  const reference = `apt-pay-${appointmentId.substring(0, 8)}-${Date.now()}`;
  await supabaseAdmin.from("wallet_transactions").insert({
    wallet_id: wallet.id,
    type: "appointment_payment",
    amount: -amount,
    balance_after: newBalance,
    description: `Payment for appointment (${appointment.service_type || "consultation"})`,
    reference,
    status: "completed",
    metadata: { appointmentId, providerId: appointment.provider_id },
  });

  return jsonResponse({ success: true, newBalance });
}

async function handlePayInsurance(req: Request) {
  const { user } = await getUserFromRequest(req);
  const body = await req.json();
  const { planType, amount } = body;

  if (!planType || !amount || amount <= 0) {
    return jsonResponse({ error: "Plan type and valid amount are required" }, 400);
  }

  const supabaseAdmin = getSupabaseAdmin();

  const { data: wallet, error: walletError } = await supabaseAdmin
    .from("wallets")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (walletError || !wallet) {
    return jsonResponse({ error: "Wallet not found. Please create a wallet first." }, 404);
  }

  if (wallet.balance < amount) {
    return jsonResponse({ error: "Insufficient wallet balance" }, 400);
  }

  const newBalance = wallet.balance - amount;
  await supabaseAdmin
    .from("wallets")
    .update({ balance: newBalance })
    .eq("id", wallet.id);

  const reference = `ins-${planType}-${Date.now()}`;
  await supabaseAdmin.from("wallet_transactions").insert({
    wallet_id: wallet.id,
    type: "insurance_payment",
    amount: -amount,
    balance_after: newBalance,
    description: `Confam Health ${planType} plan purchase`,
    reference,
    status: "completed",
    metadata: { planType, userId: user.id },
  });

  return jsonResponse({ success: true, newBalance });
}

async function handleWebhook(req: Request) {
  const body = await req.json();
  console.log("DOT webhook received:", JSON.stringify(body));

  const { reference, externalId, amount, accountNo, sourceAccountName, status } = body;

  if (!externalId || !amount) {
    return jsonResponse({ reference, status: "ACKNOWLEDGED" });
  }

  const supabaseAdmin = getSupabaseAdmin();

  const { data: wallet } = await supabaseAdmin
    .from("wallets")
    .select("*")
    .eq("dot_external_id", externalId)
    .single();

  if (!wallet) {
    console.error("Wallet not found for externalId:", externalId);
    return jsonResponse({ reference, status: "ACKNOWLEDGED" });
  }

  const newBalance = (wallet.balance || 0) + Number(amount);
  await supabaseAdmin
    .from("wallets")
    .update({ balance: newBalance })
    .eq("id", wallet.id);

  await supabaseAdmin.from("wallet_transactions").insert({
    wallet_id: wallet.id,
    type: "credit",
    amount: Number(amount),
    balance_after: newBalance,
    description: `Received from ${sourceAccountName || "Bank Transfer"}`,
    reference: reference || `webhook-${Date.now()}`,
    dot_reference: reference,
    status: "completed",
    metadata: body,
  });

  // Auto-settle pending Confam Health payment requests
  await autoSettleConfamRequests(supabaseAdmin, wallet, newBalance);

  return jsonResponse({ reference, status: "ACKNOWLEDGED" });
}

async function autoSettleConfamRequests(supabaseAdmin: any, wallet: any, currentBalance: number) {
  try {
    // Find pending payment requests for this wallet owner
    const { data: pendingRequests } = await supabaseAdmin
      .from("confam_payment_requests")
      .select("*")
      .eq("patient_user_id", wallet.user_id)
      .eq("status", "pending")
      .order("created_at", { ascending: true });

    if (!pendingRequests || pendingRequests.length === 0) return;

    let balance = currentBalance;

    for (const request of pendingRequests) {
      if (balance < request.amount) continue;

      // Deduct insurance from wallet
      balance -= request.amount;
      await supabaseAdmin
        .from("wallets")
        .update({ balance })
        .eq("id", wallet.id);

      await supabaseAdmin.from("wallet_transactions").insert({
        wallet_id: wallet.id,
        type: "insurance_payment",
        amount: -request.amount,
        balance_after: balance,
        description: `Confam Health ${request.plan_type} plan (auto-settled from bank transfer)`,
        reference: `ins-confam-auto-${request.plan_type}-${Date.now()}`,
        status: "completed",
        metadata: { requestId: request.id, planType: request.plan_type, autoSettled: true },
      });

      // Mark request as paid
      await supabaseAdmin
        .from("confam_payment_requests")
        .update({
          status: "paid",
          payer_name: "Bank Transfer",
          settled_at: new Date().toISOString(),
        })
        .eq("id", request.id);

      // Send notification to patient
      const resendKey = Deno.env.get("RESEND_API_KEY");
      if (resendKey) {
        try {
          const { Resend } = await import("https://esm.sh/resend@2.0.0");
          const resend = new Resend(resendKey);

          const { data: patientAuth } = await supabaseAdmin.auth.admin.getUserById(wallet.user_id);
          const patientEmail = patientAuth?.user?.email;
          const { data: patient } = await supabaseAdmin
            .from("patients")
            .select("full_name")
            .eq("user_id", wallet.user_id)
            .maybeSingle();

          if (patientEmail) {
            const planLabels: Record<string, string> = { monthly: "Monthly", quarterly: "Quarterly", biannual: "Biannual", annual: "Annual" };
            await resend.emails.send({
              from: "imisi Health <contact@imisihealth.com>",
              to: [patientEmail],
              subject: `🎉 Your Confam Health insurance has been auto-activated!`,
              html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333;">
                  <div style="background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
                    <h1 style="color: #fff; margin: 0; font-size: 22px;">🎉 Insurance Activated!</h1>
                    <p style="color: #d1fae5; margin: 8px 0 0;">imisi Health — Confam Health</p>
                  </div>
                  <div style="background: #fff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
                    <p>Hello <strong>${patient?.full_name || "there"}</strong>,</p>
                    <p>A bank transfer was received and your Confam Health <strong>${planLabels[request.plan_type] || request.plan_type}</strong> plan has been automatically activated!</p>
                    <div style="background: #ecfdf5; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #059669;">
                      <p style="margin: 6px 0;"><strong>Plan:</strong> ${planLabels[request.plan_type] || request.plan_type}</p>
                      <p style="margin: 6px 0;"><strong>Amount:</strong> ₦${request.amount.toLocaleString()}</p>
                      <p style="margin: 6px 0;"><strong>Status:</strong> ✅ Active</p>
                    </div>
                    <div style="text-align: center; margin-top: 25px;">
                      <a href="https://imisihealth.lovable.app/dashboard/confamhealth" style="background: #059669; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">View My Coverage</a>
                    </div>
                  </div>
                </div>
              `,
            });
          }
        } catch (e) {
          console.error("Failed to send auto-settle notification:", e);
        }
      }

      console.log(`Auto-settled Confam request ${request.id} for user ${wallet.user_id}`);
    }
  } catch (e) {
    console.error("Auto-settle error:", e);
  }
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
