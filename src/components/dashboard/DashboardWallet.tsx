import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import WalletBalanceCard from "./wallet/WalletBalanceCard";
import WalletQuickActions from "./wallet/WalletQuickActions";
import WalletTransactions from "./wallet/WalletTransactions";
import WalletOnboarding from "./wallet/WalletOnboarding";
import WalletServiceStatus from "./wallet/WalletServiceStatus";
import WalletSavingsGoals from "./wallet/WalletSavingsGoals";
import WalletFixedSavings from "./wallet/WalletFixedSavings";
import { Loader2 } from "lucide-react";

export interface WalletData {
  id: string;
  user_id: string;
  dot_external_id: string | null;
  dot_account_no: string | null;
  balance: number;
  status: string;
}

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  description: string | null;
  status: string;
  created_at: string;
}

const DashboardWallet = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [serviceError, setServiceError] = useState<string | null>(null);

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
    const data = await res.json();
    if (data.errorCode === "CONFIG_ERROR" || data.errorCode === "AUTH_ERROR") {
      setServiceError(data.error);
      return null;
    }
    return data;
  };

  const fetchWallet = async () => {
    setLoading(true);
    setServiceError(null);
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
      if (!data) return;
      if (data?.error) throw new Error(data.error);
      setWallet(data.wallet);
      toast({ title: "Wallet Created! 🎉", description: "Your virtual account is ready to use." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to create wallet", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm">Loading your wallet...</p>
      </div>
    );
  }

  if (serviceError) {
    return <WalletServiceStatus message={serviceError} onRetry={fetchWallet} />;
  }

  if (!wallet) {
    return <WalletOnboarding onCreateWallet={createWallet} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">imisiPay</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Your healthcare wallet</p>
      </div>

      <WalletBalanceCard wallet={wallet} onRefresh={fetchWallet} />
      <WalletQuickActions wallet={wallet} invokeWallet={invokeWallet} onSuccess={fetchWallet} />
      <WalletSavingsGoals />
      <WalletFixedSavings wallet={wallet} onWalletUpdate={fetchWallet} />
      <WalletTransactions transactions={transactions} />
    </div>
  );
};

export default DashboardWallet;
