import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck, Heart, CheckCircle2, Loader2, Wallet, CreditCard, ArrowDownLeft,
} from "lucide-react";

const PLANS: Record<string, { label: string; period: string }> = {
  monthly: { label: "Monthly", period: "/month" },
  quarterly: { label: "Quarterly", period: "/3 months" },
  biannual: { label: "Biannual", period: "/6 months" },
  annual: { label: "Annual", period: "/year" },
};

interface PaymentRequest {
  id: string;
  patient_user_id: string;
  plan_type: string;
  amount: number;
  share_token: string;
  status: string;
  message: string | null;
  created_at: string;
}

async function invokeWallet(action: string, body?: Record<string, unknown>) {
  const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  const res = await fetch(
    `https://${projectId}.supabase.co/functions/v1/dot-wallet?action=${action}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

const PayConfamHealth = () => {
  const { token } = useParams<{ token: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const [patientName, setPatientName] = useState("");
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [hasWallet, setHasWallet] = useState(false);
  const [payerName, setPayerName] = useState("");
  const [payerEmail, setPayerEmail] = useState("");
  const [showBankDetails, setShowBankDetails] = useState(false);
  const [patientAccountNo, setPatientAccountNo] = useState<string | null>(null);

  useEffect(() => {
    loadRequest();
  }, [token]);

  useEffect(() => {
    if (user) loadWallet();
  }, [user]);

  const loadRequest = async () => {
    if (!token) return;
    // Pass share_token as custom header for RLS policy
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/confam_payment_requests?share_token=eq.${encodeURIComponent(token)}&select=*`,
      {
        headers: {
          "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          "x-share-token": token,
          "Accept": "application/vnd.pgrst.object+json",
        },
      }
    );
    const data = response.ok ? await response.json() : null;
    if (!data) {
      setLoading(false);
      return;
    }
    setRequest(data as PaymentRequest);

    // Get patient name
    const { data: patient } = await supabase
      .from("patients")
      .select("full_name")
      .eq("user_id", (data as PaymentRequest).patient_user_id)
      .maybeSingle();
    if (patient) setPatientName(patient.full_name);

    // Get patient's virtual account for bank transfer option
    const { data: wallet } = await supabase
      .from("wallets")
      .select("dot_account_no")
      .eq("user_id", (data as PaymentRequest).patient_user_id)
      .maybeSingle();
    if (wallet?.dot_account_no) setPatientAccountNo(wallet.dot_account_no);

    setLoading(false);
  };

  const loadWallet = async () => {
    try {
      const data = await invokeWallet("get-wallet");
      if (data.wallet) {
        setWalletBalance(data.wallet.balance ?? 0);
        setHasWallet(true);
      }
    } catch {}
  };

  const handlePayWithWallet = async () => {
    if (!request || !user) return;
    setPaying(true);
    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/confam-payment-settle`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            requestId: request.id,
            payerName: payerName || user.email?.split("@")[0] || "Anonymous",
            payerEmail: payerEmail || user.email || "",
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment failed");
      toast({ title: "Payment Successful! 🎉", description: `You've helped ${patientName} get health coverage!` });
      loadRequest();
    } catch (err: any) {
      toast({ title: "Payment Failed", description: err.message, variant: "destructive" });
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 pt-32 pb-20 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Payment Request Not Found</h1>
          <p className="text-muted-foreground">This link may be invalid or expired.</p>
          <Button className="mt-6" onClick={() => navigate("/")}>Go Home</Button>
        </div>
        <Footer />
      </div>
    );
  }

  const plan = PLANS[request.plan_type] || { label: request.plan_type, period: "" };
  const isPaid = request.status === "paid";
  const canPayWithWallet = hasWallet && walletBalance !== null && walletBalance >= request.amount;
  const isSelf = user?.id === request.patient_user_id;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-28 pb-20">
        <div className="max-w-lg mx-auto space-y-6">
          {/* Request Card */}
          <Card className="border-emerald-200 dark:border-emerald-800 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-center text-white">
              <ShieldCheck className="w-10 h-10 mx-auto mb-2" />
              <h1 className="text-xl font-bold">Help {patientName || "Someone"} Get Covered</h1>
              <p className="text-emerald-100 text-sm mt-1">Confam Health Insurance Payment Request</p>
            </div>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Plan</p>
                  <p className="font-semibold text-foreground">{plan.label} Plan</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Amount</p>
                  <p className="text-2xl font-bold text-emerald-600">₦{request.amount.toLocaleString()}</p>
                </div>
              </div>

              {request.message && (
                <div className="p-3 rounded-lg bg-muted/50 border border-border">
                  <p className="text-sm text-muted-foreground italic">"{request.message}"</p>
                  <p className="text-xs text-muted-foreground mt-1">— {patientName}</p>
                </div>
              )}

              {isPaid ? (
                <div className="flex items-center justify-center gap-2 p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span className="font-medium text-emerald-700 dark:text-emerald-300">This request has been paid!</span>
                </div>
              ) : isSelf ? (
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200">
                  <p className="text-sm text-amber-700 dark:text-amber-300">This is your own payment request. Share the link with someone else to pay.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Payer info */}
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Your Name</Label>
                      <Input
                        placeholder="Enter your name"
                        value={payerName}
                        onChange={(e) => setPayerName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Your Email</Label>
                      <Input
                        type="email"
                        placeholder="Enter your email for receipt"
                        value={payerEmail}
                        onChange={(e) => setPayerEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Pay with imisiPay wallet */}
                  {user && hasWallet && (
                    <div className="space-y-2">
                      <Button
                        onClick={handlePayWithWallet}
                        disabled={paying || !canPayWithWallet || !payerName}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        {paying ? (
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</>
                        ) : (
                          <><Wallet className="w-4 h-4 mr-2" />Pay ₦{request.amount.toLocaleString()} with imisiPay</>
                        )}
                      </Button>
                      {walletBalance !== null && (
                        <p className="text-xs text-center text-muted-foreground">
                          Wallet balance: ₦{walletBalance.toLocaleString()}
                          {!canPayWithWallet && <span className="text-destructive ml-1">(Insufficient)</span>}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Separator */}
                  {user && hasWallet && patientAccountNo && (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-xs text-muted-foreground">or</span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                  )}

                  {/* Bank transfer option */}
                  {patientAccountNo && (
                    <div>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setShowBankDetails(!showBankDetails)}
                      >
                        <ArrowDownLeft className="w-4 h-4 mr-2" />
                        Pay via Bank Transfer
                      </Button>
                      {showBankDetails && (
                        <div className="mt-3 p-4 rounded-lg bg-primary/5 border border-primary/20 text-center space-y-2">
                          <p className="text-xs text-muted-foreground">Transfer to this account</p>
                          <p className="text-2xl font-mono font-bold text-primary tracking-wider">{patientAccountNo}</p>
                          <p className="text-xs text-muted-foreground">DOT Microfinance Bank</p>
                          <p className="text-xs font-medium text-foreground">Amount: ₦{request.amount.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            The insurance will be activated automatically once the transfer is received.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Not logged in */}
                  {!user && (
                    <div className="space-y-3">
                      <Button onClick={() => navigate("/patient-auth")} className="w-full" variant="outline">
                        <Wallet className="w-4 h-4 mr-2" /> Log in to pay with imisiPay
                      </Button>
                      {patientAccountNo && (
                        <>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-px bg-border" />
                            <span className="text-xs text-muted-foreground">or transfer directly</span>
                            <div className="flex-1 h-px bg-border" />
                          </div>
                          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 text-center space-y-2">
                            <p className="text-xs text-muted-foreground">Bank Transfer</p>
                            <p className="text-2xl font-mono font-bold text-primary tracking-wider">{patientAccountNo}</p>
                            <p className="text-xs text-muted-foreground">DOT Microfinance Bank</p>
                            <p className="text-xs font-medium text-foreground">Amount: ₦{request.amount.toLocaleString()}</p>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="text-center">
            <p className="text-xs text-muted-foreground">
              Powered by <span className="font-medium text-foreground">imisi Health</span> · Confam Health Insurance
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PayConfamHealth;
