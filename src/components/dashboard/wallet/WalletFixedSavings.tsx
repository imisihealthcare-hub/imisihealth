import IconBadge from "@/components/ui/IconBadge";
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Lock, Unlock, Clock, Vault, CalendarCheck } from "lucide-react";

interface FixedSaving {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  duration: string;
  interest_rate: number;
  start_date: string;
  maturity_date: string;
  status: string;
  created_at: string;
}

const DURATIONS = [
  { value: "monthly", label: "1 Month", months: 1, rate: 2 },
  { value: "quarterly", label: "3 Months", months: 3, rate: 5 },
  { value: "biannually", label: "6 Months", months: 6, rate: 8 },
  { value: "annually", label: "12 Months", months: 12, rate: 12 },
];

interface WalletFixedSavingsProps {
  wallet: { id: string; balance: number } | null;
  onWalletUpdate: () => void;
}

const WalletFixedSavings = ({ wallet, onWalletUpdate }: WalletFixedSavingsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [savings, setSavings] = useState<FixedSaving[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newSaving, setNewSaving] = useState({
    title: "",
    amount: "",
    duration: "monthly",
  });

  const fetchSavings = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("fixed_savings")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setSavings(data as unknown as FixedSaving[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSavings();
  }, [user]);

  const handleCreate = async () => {
    if (!user || !newSaving.title || !newSaving.amount) return;
    const amount = parseFloat(newSaving.amount);
    if (amount <= 0) return;

    const dur = DURATIONS.find((d) => d.value === newSaving.duration);
    if (!dur) return;

    const startDate = new Date();
    const maturityDate = new Date();
    maturityDate.setMonth(maturityDate.getMonth() + dur.months);

    const { error } = await supabase.from("fixed_savings").insert({
      user_id: user.id,
      title: newSaving.title,
      amount,
      duration: newSaving.duration,
      interest_rate: dur.rate,
      start_date: startDate.toISOString(),
      maturity_date: maturityDate.toISOString(),
    } as any);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    toast({
      title: "Fixed Savings Created! 🔒",
      description: `₦${amount.toLocaleString()} locked for ${dur.label} at ${dur.rate}% interest.`,
    });
    setNewSaving({ title: "", amount: "", duration: "monthly" });
    setDialogOpen(false);
    fetchSavings();
  };

  const handleWithdraw = async (saving: FixedSaving) => {
    const now = new Date();
    const maturity = new Date(saving.maturity_date);

    if (now < maturity) {
      toast({
        title: "Funds Locked 🔒",
        description: `This deposit matures on ${maturity.toLocaleDateString()}. You cannot withdraw until then.`,
        variant: "destructive",
      });
      return;
    }

    if (!wallet) {
      toast({ title: "Error", description: "Wallet not found", variant: "destructive" });
      return;
    }

    const interest = saving.amount * (saving.interest_rate / 100);
    const totalPayout = saving.amount + interest;
    const newBalance = wallet.balance + totalPayout;

    // Update wallet balance
    const { error: walletError } = await supabase
      .from("wallets")
      .update({ balance: newBalance } as any)
      .eq("id", wallet.id);

    if (walletError) {
      toast({ title: "Error", description: walletError.message, variant: "destructive" });
      return;
    }

    // Record transaction
    await supabase.from("wallet_transactions").insert({
      wallet_id: wallet.id,
      type: "fixed_savings_withdrawal",
      amount: totalPayout,
      balance_after: newBalance,
      description: `Fixed deposit matured: "${saving.title}" (₦${saving.amount.toLocaleString()} + ₦${interest.toLocaleString()} interest)`,
      status: "completed",
    } as any);

    // Mark deposit as withdrawn
    const { error } = await supabase
      .from("fixed_savings")
      .update({ status: "withdrawn" } as any)
      .eq("id", saving.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    toast({
      title: "Withdrawal Successful! 🎉",
      description: `₦${totalPayout.toLocaleString()} (including ₦${interest.toLocaleString()} interest) has been added to your wallet.`,
    });
    fetchSavings();
    onWalletUpdate();
  };

  const getTimeProgress = (saving: FixedSaving) => {
    const start = new Date(saving.start_date).getTime();
    const end = new Date(saving.maturity_date).getTime();
    const now = Date.now();
    const progress = Math.min(((now - start) / (end - start)) * 100, 100);
    return Math.max(0, progress);
  };

  const getTimeRemaining = (maturityDate: string) => {
    const now = new Date();
    const maturity = new Date(maturityDate);
    const diff = maturity.getTime() - now.getTime();
    if (diff <= 0) return "Matured";
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days > 30) return `${Math.ceil(days / 30)} months`;
    return `${days} days`;
  };

  const selectedDuration = DURATIONS.find((d) => d.value === newSaving.duration);
  const estimatedInterest = newSaving.amount
    ? (parseFloat(newSaving.amount) * (selectedDuration?.rate || 0)) / 100
    : 0;

  const totalLocked = savings
    .filter((s) => s.status === "active")
    .reduce((sum, s) => sum + s.amount, 0);

  if (loading) return null;

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Vault className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Fixed Savings</h2>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              New Fixed Deposit
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                Create Fixed Deposit
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Deposit Name</Label>
                <Input
                  placeholder="e.g. Surgery Fund Lock"
                  value={newSaving.title}
                  onChange={(e) =>
                    setNewSaving({ ...newSaving, title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Amount to Lock (₦)</Label>
                <Input
                  type="number"
                  placeholder="100,000"
                  value={newSaving.amount}
                  onChange={(e) =>
                    setNewSaving({ ...newSaving, amount: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Lock Duration</Label>
                <Select
                  value={newSaving.duration}
                  onValueChange={(v) =>
                    setNewSaving({ ...newSaving, duration: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DURATIONS.map((d) => (
                      <SelectItem key={d.value} value={d.value}>
                        {d.label} — {d.rate}% interest
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Interest Preview */}
              {newSaving.amount && parseFloat(newSaving.amount) > 0 && (
                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="p-3 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Principal</span>
                      <span className="font-medium text-foreground">
                        ₦{parseFloat(newSaving.amount).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Interest ({selectedDuration?.rate}%)
                      </span>
                      <span className="font-medium text-primary">
                        +₦{estimatedInterest.toLocaleString()}
                      </span>
                    </div>
                    <div className="border-t border-primary/10 pt-1 flex justify-between text-sm font-bold">
                      <span className="text-foreground">At Maturity</span>
                      <span className="text-primary">
                        ₦{(parseFloat(newSaving.amount) + estimatedInterest).toLocaleString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Button
                onClick={handleCreate}
                className="w-full"
                disabled={!newSaving.title || !newSaving.amount}
              >
                <Lock className="w-4 h-4 mr-2" />
                Lock Funds
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Total Locked Summary */}
      {savings.length > 0 && (
        <Card className="border-primary/10 bg-primary/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Locked</p>
              <p className="text-xl font-bold text-foreground">
                ₦{totalLocked.toLocaleString()}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Lock className="w-5 h-5 text-primary" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Fixed Savings List */}
      {savings.length === 0 ? (
        <Card className="border-dashed border-2 border-muted">
          <CardContent className="p-8 text-center space-y-2">
            <Vault className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="text-sm text-muted-foreground">
              No fixed deposits yet. Lock funds to earn interest on your healthcare savings.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {savings.map((saving) => {
            const progress = getTimeProgress(saving);
            const isMatured = progress >= 100 || saving.status === "matured" || saving.status === "withdrawn";
            const interest = saving.amount * (saving.interest_rate / 100);

            return (
              <Card
                key={saving.id}
                className={`overflow-hidden transition-all ${
                  isMatured && saving.status === "active"
                    ? "border-primary/30 shadow-md"
                    : ""
                } ${saving.status === "withdrawn" ? "opacity-60" : ""}`}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground text-sm">
                          {saving.title}
                        </h3>
                        {saving.status === "withdrawn" ? (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            ✅ Withdrawn
                          </Badge>
                        ) : saving.status === "matured" ? (
                          <Badge className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20">
                            <Unlock className="w-2.5 h-2.5 mr-0.5" />
                            Matured
                          </Badge>
                        ) : isMatured && saving.status === "active" ? (
                          <Badge className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20">
                            <Unlock className="w-2.5 h-2.5 mr-0.5" />
                            Ready to Withdraw
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            <Lock className="w-2.5 h-2.5 mr-0.5" />
                            Locked
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {getTimeRemaining(saving.maturity_date)} remaining
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-foreground text-sm">
                        ₦{saving.amount.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-primary font-medium">
                        +₦{interest.toLocaleString()} ({saving.interest_rate}%)
                      </p>
                    </div>
                  </div>

                  {/* Time Progress */}
                  {saving.status === "active" && (
                    <div className="space-y-1">
                      <Progress value={progress} className="h-1.5" />
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>
                          {new Date(saving.start_date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <CalendarCheck className="w-2.5 h-2.5" />
                          {new Date(saving.maturity_date).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Withdraw Button */}
                  {saving.status === "active" && isMatured && (
                    <Button
                      size="sm"
                      className="w-full gap-1.5"
                      onClick={() => handleWithdraw(saving)}
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      Withdraw ₦{(saving.amount + interest).toLocaleString()}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default WalletFixedSavings;
