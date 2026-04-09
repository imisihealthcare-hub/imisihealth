import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Wallet, Send, CheckCircle } from "lucide-react";

interface XPAPrescriptionWalletProps {
  patientId: string;
  patientName: string;
  prescriptionContent: string;
  appointmentId: string;
}

const XPAPrescriptionWallet = ({
  patientId,
  patientName,
  prescriptionContent,
  appointmentId,
}: XPAPrescriptionWalletProps) => {
  const { toast } = useToast();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("Prescription payment");
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const sendToWallet = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast({ title: "Enter a valid amount", variant: "destructive" });
      return;
    }

    setIsSending(true);
    try {
      // Look up the patient's user_id to find their wallet
      const { data: patient } = await supabase
        .from("patients")
        .select("user_id")
        .eq("id", patientId)
        .single();

      if (!patient) throw new Error("Patient not found");

      // Check if patient has a wallet and get current balance
      const { data: wallet } = await supabase
        .from("wallets")
        .select("id, balance")
        .eq("user_id", patient.user_id)
        .single();

      if (!wallet) {
        toast({
          title: "Patient has no wallet",
          description: "The patient needs to set up their imisiPay wallet first.",
          variant: "destructive",
        });
        setIsSending(false);
        return;
      }

      const chargeAmount = parseFloat(amount);
      const balanceAfter = wallet.balance - chargeAmount;

      // Create a wallet transaction (debit request) for the prescription
      const { error } = await supabase.from("wallet_transactions").insert({
        wallet_id: wallet.id,
        type: "prescription_charge",
        amount: chargeAmount,
        balance_after: balanceAfter,
        description: description,
        status: "pending",
        metadata: {
          appointment_id: appointmentId,
          prescription_summary: prescriptionContent.substring(0, 500),
          patient_id: patientId,
        },
      });

      if (error) throw error;

      setIsSent(true);
      toast({ title: "Payment request sent to patient's wallet ✓" });
    } catch (err: any) {
      toast({
        title: "Failed to send payment",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  if (isSent) {
    return (
      <Card className="border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20">
        <CardContent className="p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <div>
            <p className="text-sm font-medium text-green-700 dark:text-green-400">
              ₦{parseFloat(amount).toLocaleString()} payment request sent
            </p>
            <p className="text-xs text-green-600 dark:text-green-500">
              {patientName} will see this in their imisiPay wallet
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Wallet className="w-4 h-4 text-primary" />
          Send to Patient Wallet
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label className="text-xs">Amount (₦)</Label>
          <Input
            type="number"
            placeholder="e.g. 5000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="text-sm"
          />
        </div>
        <div>
          <Label className="text-xs">Description</Label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="text-sm"
          />
        </div>
        <Button
          onClick={sendToWallet}
          disabled={isSending || !amount}
          className="w-full gap-1.5"
          size="sm"
        >
          {isSending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Send ₦{amount ? parseFloat(amount).toLocaleString() : "0"} to {patientName}
        </Button>
        <p className="text-[10px] text-muted-foreground text-center">
          This creates a pending charge in the patient's imisiPay wallet
        </p>
      </CardContent>
    </Card>
  );
};

export default XPAPrescriptionWallet;
