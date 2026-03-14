import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

  try {
    // Fetch all active auto-deductions that are due
    const { data: dueDeductions, error: fetchError } = await supabase
      .from("savings_auto_deductions")
      .select("*, savings_goals!inner(id, title, target_amount, saved_amount, status)")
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

      if (!wallet || wallet.balance < deduction.amount) {
        results.push({
          deduction_id: deduction.id,
          status: "skipped",
          reason: !wallet ? "no_wallet" : "insufficient_balance",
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

      // Update deduction record
      await supabase
        .from("savings_auto_deductions")
        .update({
          next_run_at: nextRun.toISOString(),
          last_run_at: new Date().toISOString(),
          total_deducted: (deduction.total_deducted || 0) + actualAmount,
          // Auto-disable if goal is now complete
          is_active: newSaved < goal.target_amount,
        })
        .eq("id", deduction.id);

      processed++;
      results.push({
        deduction_id: deduction.id,
        goal: goal.title,
        amount: actualAmount,
        status: "processed",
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

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
