import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Wallet as WalletIcon, Send, ArrowDownLeft, ArrowUpRight, Plus, Copy, Loader2, RefreshCw } from "lucide-react";

interface WalletData {
  id: string;
  user_id: string;
  dot_external_id: string | null;
  dot_account_no: string | null;
  balance: number;
  status: string;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  description: string | null;
  status: string;
  created_at: string;
}

const NIGERIAN_BANKS = [
  { code: "044", name: "Access Bank" }, { code: "058", name: "GTBank" },
  { code: "011", name: "First Bank" }, { code: "033", name: "UBA" },
  { code: "057", name: "Zenith Bank" }, { code: "032", name: "Union Bank" },
  { code: "070", name: "Fidelity Bank" }, { code: "076", name: "Polaris Bank" },
  { code: "221", name: "Stanbic IBTC" }, { code: "232", name: "Sterling Bank" },
  { code: "035", name: "Wema Bank" }, { code: "050", name: "Ecobank" },
  { code: "214", name: "FCMB" }, { code: "999", name: "DOT Microfinance Bank" },
];

const DashboardWallet = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  const [recipientAccount, setRecipientAccount] = useState("");
  const [recipientBank, setRecipientBank] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [narration, setNarration] = useState("");

  const invokeWallet = async (action: string, body?: any) => {
    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
    const url = `https://${projectId}.supabase.co/functions/v1/dot-wallet?action=${action}`;
    const session = (await supabase.auth.getSession()).data.session;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session?.access_token}`,
        "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
  };

  const fetchWallet = async () => {
    setLoading(true);
    try {
      const walletData = await invokeWallet("get-wallet");
      if (walletData?.wallet) setWallet(walletData.wallet);
      const txData = await invokeWallet("get-transactions");
      if (txData?.transactions) setTransactions(txData.transactions);
    } catch (err) {
      console.error("Error fetching wallet:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchWallet();
  }, [user]);

  const createWallet = async () => {
    if (!user) return;
    setCreating(true);
    try {
      const { data: patient } = await supabase.from("patients").select("full_name").eq("user_id", user.id).maybeSingle();
      const fullName = patient?.full_name || user.email?.split("@")[0] || "User";
      const nameParts = fullName.split(" ");
      const data = await invokeWallet("create-wallet", {
        firstname: nameParts[0],
        lastname: nameParts.slice(1).join(" ") || nameParts[0],
        dateOfBirth: "1990-01-01",
        gender: "MALE",
      });
      if (data?.error) throw new Error(data.error);
      setWallet(data.wallet);
      toast({ title: "Wallet Created!", description: "Your virtual account is ready." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to create wallet", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const handleTransfer = async () => {
    if (!recipientAccount || !recipientBank || !transferAmount) {
      toast({ title: "Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }
    setTransferring(true);
    try {
      const data = await invokeWallet("transfer", {
        amount: Number(transferAmount), recipientAccountNo: recipientAccount,
        recipientBankCode: recipientBank, recipientName, narration,
      });
      if (data?.error) throw new Error(data.error);
      toast({ title: "Transfer Submitted!" });
      setTransferOpen(false);
      setRecipientAccount(""); setRecipientBank(""); setRecipientName(""); setTransferAmount(""); setNarration("");
      fetchWallet();
    } catch (err: any) {
      toast({ title: "Transfer Failed", description: err.message, variant: "destructive" });
    } finally {
      setTransferring(false);
    }
  };

  const copyAccountNo = () => {
    if (wallet?.dot_account_no) {
      navigator.clipboard.writeText(wallet.dot_account_no);
      toast({ title: "Copied!" });
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">imisiPay Wallet</h1>
          <p className="text-muted-foreground mt-1">Manage your healthcare payments</p>
        </div>
        {wallet && (
          <Button variant="outline" size="sm" onClick={fetchWallet}>
            <RefreshCw className="w-4 h-4 mr-2" />Refresh
          </Button>
        )}
      </div>

      {!wallet ? (
        <Card className="border-dashed border-2 border-primary/30">
          <CardContent className="flex flex-col items-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <WalletIcon className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Create Your Wallet</h2>
            <p className="text-muted-foreground mb-6 max-w-md">Get a virtual bank account for healthcare payments.</p>
            <Button onClick={createWallet} disabled={creating}>
              {creating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating...</> : <><Plus className="w-4 h-4 mr-2" />Create Wallet</>}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Balance */}
          <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-primary-foreground/70 text-sm">Available Balance</p>
                  <p className="text-3xl font-bold mt-1">₦{Number(wallet.balance).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="bg-white/20 p-3 rounded-xl"><WalletIcon className="w-6 h-6" /></div>
              </div>
              {wallet.dot_account_no && (
                <div className="mt-4 bg-white/10 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-primary-foreground/60">Virtual Account</p>
                    <p className="font-mono text-lg font-semibold tracking-wider">{wallet.dot_account_no}</p>
                    <p className="text-xs text-primary-foreground/60">DOT Microfinance Bank</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={copyAccountNo} className="text-primary-foreground hover:bg-white/20"><Copy className="w-4 h-4" /></Button>
                </div>
              )}
              <div className="mt-4">
                <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" className="bg-white/20 hover:bg-white/30 text-primary-foreground border-0">
                      <Send className="w-4 h-4 mr-2" />Transfer
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Send Money</DialogTitle>
                      <DialogDescription>Transfer funds from your wallet.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      <div><Label>Recipient Bank</Label><Select value={recipientBank} onValueChange={setRecipientBank}><SelectTrigger><SelectValue placeholder="Select bank" /></SelectTrigger><SelectContent>{NIGERIAN_BANKS.map((b) => (<SelectItem key={b.code} value={b.code}>{b.name}</SelectItem>))}</SelectContent></Select></div>
                      <div><Label>Account Number</Label><Input placeholder="0123456789" value={recipientAccount} onChange={(e) => setRecipientAccount(e.target.value)} maxLength={10} /></div>
                      <div><Label>Recipient Name</Label><Input placeholder="John Doe" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} /></div>
                      <div><Label>Amount (₦)</Label><Input type="number" placeholder="1000" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} min="1" /></div>
                      <div><Label>Narration (optional)</Label><Input placeholder="Payment for..." value={narration} onChange={(e) => setNarration(e.target.value)} /></div>
                      <Button onClick={handleTransfer} disabled={transferring} className="w-full">
                        {transferring ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</> : <><Send className="w-4 h-4 mr-2" />Send ₦{transferAmount ? Number(transferAmount).toLocaleString() : "0"}</>}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          {/* Fund Instructions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Fund Your Wallet</CardTitle>
              <CardDescription>Transfer to your virtual account number from any bank app or USSD.</CardDescription>
            </CardHeader>
          </Card>

          {/* Transactions */}
          <Card>
            <CardHeader><CardTitle className="text-lg">Recent Transactions</CardTitle></CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground"><p>No transactions yet</p></div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.amount > 0 ? "bg-green-100 text-green-600 dark:bg-green-900/30" : "bg-red-100 text-red-600 dark:bg-red-900/30"}`}>
                          {tx.amount > 0 ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{tx.description || (tx.amount > 0 ? "Credit" : "Debit")}</p>
                          <p className="text-xs text-muted-foreground">{new Date(tx.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</p>
                        </div>
                      </div>
                      <p className={`font-semibold text-sm ${tx.amount > 0 ? "text-green-600" : "text-red-600"}`}>
                        {tx.amount > 0 ? "+" : ""}₦{Math.abs(tx.amount).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default DashboardWallet;
