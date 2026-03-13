import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Wallet as WalletIcon, Send, ArrowDownLeft, ArrowUpRight, Plus, Copy, Loader2, RefreshCw } from "lucide-react";

interface WalletData {
  id: string;
  user_id: string;
  dot_external_id: string | null;
  dot_account_no: string | null;
  balance: number;
  status: string;
  created_at: string;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  description: string | null;
  reference: string | null;
  recipient_name: string | null;
  status: string;
  created_at: string;
}

const NIGERIAN_BANKS = [
  { code: "044", name: "Access Bank" },
  { code: "023", name: "Citibank" },
  { code: "063", name: "Diamond Bank" },
  { code: "050", name: "Ecobank" },
  { code: "084", name: "Enterprise Bank" },
  { code: "070", name: "Fidelity Bank" },
  { code: "011", name: "First Bank" },
  { code: "214", name: "First City Monument Bank" },
  { code: "058", name: "GTBank" },
  { code: "030", name: "Heritage Bank" },
  { code: "301", name: "Jaiz Bank" },
  { code: "082", name: "Keystone Bank" },
  { code: "526", name: "Parallex Bank" },
  { code: "076", name: "Polaris Bank" },
  { code: "101", name: "Providus Bank" },
  { code: "221", name: "Stanbic IBTC" },
  { code: "068", name: "Standard Chartered" },
  { code: "232", name: "Sterling Bank" },
  { code: "100", name: "Suntrust Bank" },
  { code: "032", name: "Union Bank" },
  { code: "033", name: "United Bank for Africa" },
  { code: "215", name: "Unity Bank" },
  { code: "035", name: "Wema Bank" },
  { code: "057", name: "Zenith Bank" },
  { code: "999", name: "DOT Microfinance Bank" },
];

const Wallet = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  // Transfer form
  const [recipientAccount, setRecipientAccount] = useState("");
  const [recipientBank, setRecipientBank] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [narration, setNarration] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/patient-auth");
      return;
    }
    fetchWallet();
  }, [user]);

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
      if (walletData?.wallet) {
        setWallet(walletData.wallet);
      }

      const txData = await invokeWallet("get-transactions");
      if (txData?.transactions) {
        setTransactions(txData.transactions);
      }
    } catch (err) {
      console.error("Error fetching wallet:", err);
    } finally {
      setLoading(false);
    }
  };

  const createWallet = async () => {
    if (!user) return;
    setCreating(true);

    try {
      // Get patient info for name
      const { data: patient } = await supabase
        .from("patients")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();

      const fullName = patient?.full_name || user.email?.split("@")[0] || "User";
      const nameParts = fullName.split(" ");

      const response = await supabase.functions.invoke("dot-wallet?action=create-wallet", {
        body: {
          firstname: nameParts[0],
          lastname: nameParts.slice(1).join(" ") || nameParts[0],
          dateOfBirth: "1990-01-01",
          gender: "MALE",
        },
      });

      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);

      setWallet(response.data.wallet);
      toast({ title: "Wallet Created!", description: "Your virtual account is ready." });
    } catch (err: any) {
      console.error("Create wallet error:", err);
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
      const response = await supabase.functions.invoke("dot-wallet?action=transfer", {
        body: {
          amount: Number(transferAmount),
          recipientAccountNo: recipientAccount,
          recipientBankCode: recipientBank,
          recipientName,
          narration,
        },
      });

      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);

      toast({ title: "Transfer Submitted!", description: "Your transfer is being processed." });
      setTransferOpen(false);
      setRecipientAccount("");
      setRecipientBank("");
      setRecipientName("");
      setTransferAmount("");
      setNarration("");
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
      toast({ title: "Copied!", description: "Account number copied to clipboard" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-24 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-24 pb-16 container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">imisiPay Wallet</h1>
            <p className="text-muted-foreground mt-1">Manage your healthcare payments</p>
          </div>
          {wallet && (
            <Button variant="outline" size="sm" onClick={fetchWallet}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          )}
        </div>

        {!wallet ? (
          <Card className="border-dashed border-2 border-primary/30">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <WalletIcon className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold mb-2 text-foreground">Create Your Wallet</h2>
              <p className="text-muted-foreground mb-6 max-w-md">
                Get a virtual bank account to receive and make payments across the imisi Health platform.
              </p>
              <Button onClick={createWallet} disabled={creating} size="lg">
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Wallet
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Balance Card */}
            <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
              <CardContent className="pt-6 pb-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-primary-foreground/70 text-sm font-medium">Available Balance</p>
                    <p className="text-3xl md:text-4xl font-bold mt-1">
                      ₦{Number(wallet.balance).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-white/20 p-3 rounded-xl">
                    <WalletIcon className="w-6 h-6" />
                  </div>
                </div>

                {wallet.dot_account_no && (
                  <div className="mt-6 bg-white/10 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-primary-foreground/60">Virtual Account Number</p>
                      <p className="font-mono text-lg font-semibold tracking-wider">{wallet.dot_account_no}</p>
                      <p className="text-xs text-primary-foreground/60 mt-0.5">DOT Microfinance Bank</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={copyAccountNo}
                      className="text-primary-foreground hover:bg-white/20"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                )}

                <div className="flex gap-3 mt-6">
                  <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
                    <DialogTrigger asChild>
                      <Button variant="secondary" className="flex-1 bg-white/20 hover:bg-white/30 text-primary-foreground border-0">
                        <Send className="w-4 h-4 mr-2" />
                        Transfer
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Send Money</DialogTitle>
                        <DialogDescription>Transfer funds from your wallet to any bank account.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 mt-4">
                        <div>
                          <Label>Recipient Bank</Label>
                          <Select value={recipientBank} onValueChange={setRecipientBank}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select bank" />
                            </SelectTrigger>
                            <SelectContent>
                              {NIGERIAN_BANKS.map((bank) => (
                                <SelectItem key={bank.code} value={bank.code}>
                                  {bank.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Account Number</Label>
                          <Input
                            placeholder="0123456789"
                            value={recipientAccount}
                            onChange={(e) => setRecipientAccount(e.target.value)}
                            maxLength={10}
                          />
                        </div>
                        <div>
                          <Label>Recipient Name</Label>
                          <Input
                            placeholder="John Doe"
                            value={recipientName}
                            onChange={(e) => setRecipientName(e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Amount (₦)</Label>
                          <Input
                            type="number"
                            placeholder="1000"
                            value={transferAmount}
                            onChange={(e) => setTransferAmount(e.target.value)}
                            min="1"
                          />
                        </div>
                        <div>
                          <Label>Narration (optional)</Label>
                          <Input
                            placeholder="Payment for..."
                            value={narration}
                            onChange={(e) => setNarration(e.target.value)}
                          />
                        </div>
                        <Button
                          onClick={handleTransfer}
                          disabled={transferring}
                          className="w-full"
                        >
                          {transferring ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4 mr-2" />
                              Send ₦{transferAmount ? Number(transferAmount).toLocaleString() : "0"}
                            </>
                          )}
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
                <CardDescription>
                  Transfer money to your virtual account number above from any bank app or USSD to fund your wallet.
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Transactions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                {transactions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No transactions yet</p>
                    <p className="text-sm mt-1">Fund your wallet to get started</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between py-3 border-b border-border last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              tx.amount > 0
                                ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                            }`}
                          >
                            {tx.amount > 0 ? (
                              <ArrowDownLeft className="w-5 h-5" />
                            ) : (
                              <ArrowUpRight className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-sm">
                              {tx.description || (tx.amount > 0 ? "Credit" : "Debit")}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(tx.created_at).toLocaleDateString("en-NG", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-semibold text-sm ${
                              tx.amount > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                            }`}
                          >
                            {tx.amount > 0 ? "+" : ""}₦{Math.abs(tx.amount).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize">{tx.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Wallet;
