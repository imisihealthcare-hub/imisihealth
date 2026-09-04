import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { CreditCard, Wallet, Building2, Loader2, Copy, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export interface PaymentSelectorProps {
  amount: number;
  purpose: "appointment" | "marketplace_service" | "hmo_enrollment" | "confam_plan" | "wallet_topup" | "other";
  email: string;
  relatedEntityId?: string;
  providerId?: string;
  metadata?: Record<string, unknown>;
  onSuccess?: (reference: string, method: "card" | "wallet" | "bank") => void;
  onCancel?: () => void;
  callbackUrl?: string;
}

const COMPANY_BANK = {
  name: "imisi HealthCARE LTD",
  number: "1006790022",
  bank: "DOT Microfinance Bank",
};

export const PaymentMethodSelector = ({
  amount, purpose, email, relatedEntityId, providerId, metadata, onSuccess, callbackUrl,
}: PaymentSelectorProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<"card" | "wallet" | "bank">("card");
  const [busy, setBusy] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [bankRef, setBankRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("wallets").select("balance").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setWalletBalance(data?.balance ?? null));
  }, [user]);

  const startPaystack = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("paystack-pay", {
        body: {},
      });
      // Use direct fetch for query param
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const session = (await supabase.auth.getSession()).data.session;
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/paystack-pay?action=initialize`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ email, amount, purpose, related_entity_id: relatedEntityId, provider_id: providerId, metadata, callback_url: callbackUrl ?? window.location.href }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not start card payment");
      window.location.href = json.authorization_url;
    } catch (e: any) {
      toast({ title: "Card payment unavailable", description: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const payWithWallet = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const session = (await supabase.auth.getSession()).data.session;
      const reference = `IMS-WLT-${crypto.randomUUID().slice(0, 8)}`;

      // Insert payment row
      await supabase.from("payments").insert([{
        user_id: user.id, reference, purpose, amount, currency: "NGN",
        method: "wallet", provider: "imisipay", status: "pending",
        related_entity_type: purpose, related_entity_id: relatedEntityId ?? null,
        provider_id: providerId ?? null, metadata: (metadata ?? {}) as any,
      }]);

      // Debit wallet
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/dot-wallet?action=debit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ amount, description: `imisi · ${purpose} · ${reference}`, reference }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error ?? "Wallet debit failed");

      // Fulfill
      await fetch(`https://${projectId}.supabase.co/functions/v1/fulfill-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ reference }),
      });
      toast({ title: "Payment successful", description: "Service is being delivered." });
      onSuccess?.(reference, "wallet");
    } catch (e: any) {
      toast({ title: "Wallet payment failed", description: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const generateBankRef = async () => {
    if (bankRef) return;
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to get bank transfer details.", variant: "destructive" });
      return;
    }
    const reference = `IMS-${purpose.toUpperCase().slice(0, 6)}-${crypto.randomUUID().slice(0, 8)}${Date.now().toString(36).slice(-4)}`;
    const { error } = await supabase.from("payments").insert([{
      user_id: user.id, reference, purpose, amount, currency: "NGN",
      method: "bank", provider: "dot_bank", status: "pending",
      related_entity_type: purpose, related_entity_id: relatedEntityId ?? null,
      provider_id: providerId ?? null, metadata: (metadata ?? {}) as any,
    }]);
    if (error) {
      toast({ title: "Could not create reference", description: error.message, variant: "destructive" });
      return;
    }
    setBankRef(reference);
  };

  const copyText = async (txt: string) => {
    await navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-primary/5 border border-primary/10 p-4 text-center">
        <p className="text-xs text-muted-foreground">Total to pay</p>
        <p className="text-3xl font-bold text-primary">₦{Number(amount).toLocaleString()}</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList className="grid grid-cols-3 w-full">
          <TabsTrigger value="card"><CreditCard className="w-4 h-4 mr-1" />Card</TabsTrigger>
          <TabsTrigger value="wallet"><Wallet className="w-4 h-4 mr-1" />Wallet</TabsTrigger>
          <TabsTrigger value="bank"><Building2 className="w-4 h-4 mr-1" />Bank</TabsTrigger>
        </TabsList>

        <TabsContent value="card" className="space-y-3 pt-3">
          <p className="text-sm text-muted-foreground">Pay securely with your debit/credit card via Paystack.</p>
          <Button onClick={startPaystack} disabled={busy} className="w-full">
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CreditCard className="w-4 h-4 mr-2" />}
            Pay ₦{amount.toLocaleString()} with card
          </Button>
        </TabsContent>

        <TabsContent value="wallet" className="space-y-3 pt-3">
          {!user ? (
            <p className="text-sm text-muted-foreground">Sign in to pay from your imisiPay wallet.</p>
          ) : walletBalance === null ? (
            <p className="text-sm text-muted-foreground">Set up your imisiPay wallet first.</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Wallet balance: <span className="font-medium text-foreground">₦{walletBalance.toLocaleString()}</span>
              </p>
              <Button onClick={payWithWallet} disabled={busy || walletBalance < amount} className="w-full">
                {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wallet className="w-4 h-4 mr-2" />}
                Pay ₦{amount.toLocaleString()} with imisiPay
              </Button>
              {walletBalance < amount && (
                <p className="text-xs text-destructive text-center">Insufficient balance</p>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="bank" className="space-y-3 pt-3">
          {!bankRef ? (
            <Button onClick={generateBankRef} className="w-full" variant="outline">
              Get bank transfer details
            </Button>
          ) : (
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Account name</p>
                <p className="font-semibold">{COMPANY_BANK.name}</p>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Account number</p>
                  <p className="font-mono text-lg font-bold tracking-wider">{COMPANY_BANK.number}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => copyText(COMPANY_BANK.number)}>
                  {copied ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Bank</p>
                <p className="font-semibold">{COMPANY_BANK.bank}</p>
              </div>
              <div className="rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3">
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  <strong>Important:</strong> Use this reference in the transfer narration so we can match your payment automatically:
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-bold text-amber-900 dark:text-amber-200 break-all">{bankRef}</code>
                  <Button size="sm" variant="ghost" onClick={() => copyText(bankRef)}>
                    {copied ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Service activates automatically once your transfer is received (typically within minutes).
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PaymentMethodSelector;
