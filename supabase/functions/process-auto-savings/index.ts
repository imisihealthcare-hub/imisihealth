import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function getSupabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = getSupabaseAdmin();
  const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

  try {
    // Fetch all active auto-deductions that are due
    const { data: dueDeductions, error: fetchError } = await supabase
      .from("savings_auto_deductions")
      .select("*, savings_goals!inner(id, title, target_amount, saved_amount, status, icon, category)")
      .eq("is_active", true)
      .lte("next_run_at", new Date().toISOString());

    if (fetchError) {
      console.error("Error fetching deductions:", fetchError);
      return jsonResponse({ error: fetchError.message }, 500);
    }

    if (!dueDeductions || dueDeductions.length === 0) {
      return jsonResponse({ message: "No due deductions", processed: 0 });
    }

    let processed = 0;
    let skipped = 0;
    const results: any[] = [];

    for (const deduction of dueDeductions) {
      const goal = (deduction as any).savings_goals;

      // Skip if goal is already completed or archived
      if (goal.status !== "active" || goal.saved_amount >= goal.target_amount) {
        await supabase
          .from("savings_auto_deductions")
          .update({ is_active: false })
          .eq("id", deduction.id);
        skipped++;
        continue;
      }

      // Get user's wallet
      const { data: wallet } = await supabase
        .from("wallets")
        .select("*")
        .eq("user_id", deduction.user_id)
        .single();

      // Get user email and name for notifications
      const { data: userData } = await supabase.auth.admin.getUserById(deduction.user_id);
      const userEmail = userData?.user?.email;
      const { data: patient } = await supabase
        .from("patients")
        .select("full_name")
        .eq("user_id", deduction.user_id)
        .maybeSingle();
      const userName = patient?.full_name || userData?.user?.email?.split("@")[0] || "User";

      if (!wallet || wallet.balance < deduction.amount) {
        // Send insufficient balance notification
        if (userEmail) {
          await sendNotificationEmail(resend, userEmail, userName, {
            type: "failed",
            goalTitle: goal.title,
            goalIcon: goal.icon || "🏥",
            amount: deduction.amount,
            frequency: deduction.frequency,
            reason: !wallet ? "No wallet found" : "Insufficient balance",
            walletBalance: wallet?.balance || 0,
          });
        }

        results.push({
          deduction_id: deduction.id,
          status: "skipped",
          reason: !wallet ? "no_wallet" : "insufficient_balance",
          notified: !!userEmail,
        });
        skipped++;
        continue;
      }

      // Calculate how much to actually deduct (don't exceed target)
      const remaining = goal.target_amount - goal.saved_amount;
      const actualAmount = Math.min(deduction.amount, remaining);

      // Deduct from wallet
      const newBalance = wallet.balance - actualAmount;
      await supabase
        .from("wallets")
        .update({ balance: newBalance })
        .eq("id", wallet.id);

      // Add to savings goal
      const newSaved = goal.saved_amount + actualAmount;
      await supabase
        .from("savings_goals")
        .update({ saved_amount: newSaved })
        .eq("id", goal.id);

      // Record transaction
      const reference = `auto-save-${deduction.id.substring(0, 8)}-${Date.now()}`;
      await supabase.from("wallet_transactions").insert({
        wallet_id: wallet.id,
        type: "auto_savings",
        amount: -actualAmount,
        balance_after: newBalance,
        description: `Auto-save to "${goal.title}"`,
        reference,
        status: "completed",
        metadata: {
          goal_id: goal.id,
          deduction_id: deduction.id,
          frequency: deduction.frequency,
        },
      });

      // Calculate next run date
      const nextRun = new Date();
      if (deduction.frequency === "weekly") {
        nextRun.setDate(nextRun.getDate() + 7);
      } else if (deduction.frequency === "monthly") {
        nextRun.setMonth(nextRun.getMonth() + 1);
      } else if (deduction.frequency === "daily") {
        nextRun.setDate(nextRun.getDate() + 1);
      }

      const goalCompleted = newSaved >= goal.target_amount;

      // Update deduction record
      await supabase
        .from("savings_auto_deductions")
        .update({
          next_run_at: nextRun.toISOString(),
          last_run_at: new Date().toISOString(),
          total_deducted: (deduction.total_deducted || 0) + actualAmount,
          is_active: !goalCompleted,
        })
        .eq("id", deduction.id);

      // Send success notification email
      if (userEmail) {
        await sendNotificationEmail(resend, userEmail, userName, {
          type: goalCompleted ? "goal_completed" : "success",
          goalTitle: goal.title,
          goalIcon: goal.icon || "🏥",
          amount: actualAmount,
          frequency: deduction.frequency,
          newBalance,
          savedAmount: newSaved,
          targetAmount: goal.target_amount,
          progress: Math.round((newSaved / goal.target_amount) * 100),
          nextRunDate: !goalCompleted ? nextRun.toLocaleDateString("en-US", {
            weekday: "long", month: "long", day: "numeric",
          }) : undefined,
        });
      }

      processed++;
      results.push({
        deduction_id: deduction.id,
        goal: goal.title,
        amount: actualAmount,
        status: goalCompleted ? "completed_goal" : "processed",
        notified: !!userEmail,
      });
    }

    console.log(`Auto-savings processed: ${processed}, skipped: ${skipped}`);
    return jsonResponse({ processed, skipped, results });
  } catch (error: unknown) {
    console.error("Auto-savings error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});

interface NotificationData {
  type: "success" | "failed" | "goal_completed";
  goalTitle: string;
  goalIcon: string;
  amount: number;
  frequency: string;
  reason?: string;
  walletBalance?: number;
  newBalance?: number;
  savedAmount?: number;
  targetAmount?: number;
  progress?: number;
  nextRunDate?: string;
}

async function sendNotificationEmail(
  resend: any,
  email: string,
  userName: string,
  data: NotificationData
) {
  try {
    const baseStyles = `
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6; color: #333;
    `;
    const contentStyle = `
      background: #ffffff; padding: 30px;
      border: 1px solid #e5e7eb; border-top: none;
      border-radius: 0 0 8px 8px;
    `;

    let subject = "";
    let headerBg = "";
    let headerIcon = "";
    let headerTitle = "";
    let bodyHtml = "";

    const formattedAmount = `₦${Number(data.amount).toLocaleString("en-NG")}`;

    if (data.type === "success") {
      subject = `✅ Auto-Save: ${formattedAmount} saved to "${data.goalTitle}"`;
      headerBg = "linear-gradient(135deg, #059669 0%, #10b981 100%)";
      headerIcon = "💰";
      headerTitle = "Auto-Save Successful";
      bodyHtml = `
        <p>Hello <strong>${userName}</strong>,</p>
        <p>Your scheduled auto-save has been processed successfully!</p>
        
        <div style="background: #f0fdf4; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #059669;">
          <h3 style="margin: 0 0 15px 0; color: #059669;">${data.goalIcon} ${data.goalTitle}</h3>
          <p style="margin: 8px 0;"><strong>💵 Amount Saved:</strong> ${formattedAmount}</p>
          <p style="margin: 8px 0;"><strong>📊 Progress:</strong> ${data.progress}% (₦${Number(data.savedAmount).toLocaleString("en-NG")} / ₦${Number(data.targetAmount).toLocaleString("en-NG")})</p>
          <p style="margin: 8px 0;"><strong>💳 Wallet Balance:</strong> ₦${Number(data.newBalance).toLocaleString("en-NG")}</p>
          <p style="margin: 8px 0;"><strong>🔄 Frequency:</strong> ${data.frequency}</p>
          ${data.nextRunDate ? `<p style="margin: 8px 0;"><strong>📅 Next Auto-Save:</strong> ${data.nextRunDate}</p>` : ""}
        </div>

        <div style="background: #f8fafc; border-radius: 8px; padding: 15px; margin: 15px 0;">
          <div style="background: #e5e7eb; border-radius: 999px; height: 12px; overflow: hidden;">
            <div style="background: linear-gradient(90deg, #059669, #10b981); height: 100%; width: ${data.progress}%; border-radius: 999px;"></div>
          </div>
          <p style="text-align: center; font-size: 13px; color: #666; margin-top: 8px;">${data.progress}% towards your goal</p>
        </div>
      `;
    } else if (data.type === "goal_completed") {
      subject = `🎉 Congratulations! "${data.goalTitle}" savings goal completed!`;
      headerBg = "linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)";
      headerIcon = "🎉";
      headerTitle = "Goal Completed!";
      bodyHtml = `
        <p>Hello <strong>${userName}</strong>,</p>
        <p>Amazing news! You've reached your savings goal! 🥳</p>
        
        <div style="background: #faf5ff; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #7c3aed; text-align: center;">
          <div style="font-size: 48px; margin-bottom: 10px;">🏆</div>
          <h3 style="margin: 0 0 5px 0; color: #7c3aed; font-size: 22px;">${data.goalTitle}</h3>
          <p style="font-size: 28px; font-weight: bold; color: #333; margin: 10px 0;">₦${Number(data.targetAmount).toLocaleString("en-NG")}</p>
          <p style="color: #666; font-size: 14px;">Target Reached! 🎯</p>
        </div>

        <div style="background: #f0fdf4; border-radius: 8px; padding: 15px; margin: 15px 0; text-align: center;">
          <div style="background: #059669; border-radius: 999px; height: 12px; width: 100%;"></div>
          <p style="font-size: 13px; color: #059669; font-weight: 600; margin-top: 8px;">100% Complete ✅</p>
        </div>

        <p style="color: #666;">Your auto-save for this goal has been automatically paused. You can now use these funds for your healthcare needs or set a new savings goal!</p>
      `;
    } else {
      subject = `⚠️ Auto-Save Failed: "${data.goalTitle}" - ${data.reason}`;
      headerBg = "linear-gradient(135deg, #dc2626 0%, #ef4444 100%)";
      headerIcon = "⚠️";
      headerTitle = "Auto-Save Failed";
      bodyHtml = `
        <p>Hello <strong>${userName}</strong>,</p>
        <p>Your scheduled auto-save could not be processed.</p>
        
        <div style="background: #fef2f2; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <h3 style="margin: 0 0 15px 0; color: #dc2626;">${data.goalIcon} ${data.goalTitle}</h3>
          <p style="margin: 8px 0;"><strong>💵 Attempted Amount:</strong> ${formattedAmount}</p>
          <p style="margin: 8px 0;"><strong>❌ Reason:</strong> ${data.reason}</p>
          <p style="margin: 8px 0;"><strong>💳 Wallet Balance:</strong> ₦${Number(data.walletBalance || 0).toLocaleString("en-NG")}</p>
        </div>

        <p style="color: #666;">Please fund your imisiPay wallet to ensure your next auto-save goes through. Your auto-save schedule remains active and will retry at the next scheduled time.</p>
      `;
    }

    const html = `
      <div style="${baseStyles}">
        <div style="background: ${headerBg}; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <div style="font-size: 36px; margin-bottom: 8px;">${headerIcon}</div>
          <h1 style="color: #ffffff; margin: 0; font-size: 22px;">${headerTitle}</h1>
          <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0 0; font-size: 13px;">imisiPay Auto-Save</p>
        </div>
        <div style="${contentStyle}">
          ${bodyHtml}
          <div style="text-align: center; margin-top: 30px;">
            <a href="https://imisihealth.lovable.app/dashboard/wallet" style="background: #0077B6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">View My Wallet</a>
          </div>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="color: #888; font-size: 11px; text-align: center;">
            This email was sent by imisi Health. You're receiving this because you set up auto-save on your imisiPay wallet.
          </p>
        </div>
      </div>
    `;

    await resend.emails.send({
      from: "imisi Health <contact@imisihealth.com>",
      to: [email],
      subject,
      html,
    });

    console.log(`Notification sent to ${email}: ${data.type} for "${data.goalTitle}"`);
  } catch (err) {
    console.error("Failed to send notification email:", err);
  }
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
