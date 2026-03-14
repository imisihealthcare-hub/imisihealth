import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Target, Trash2, TrendingUp, Calendar, Sparkles, RefreshCw, Zap } from "lucide-react";

interface SavingsGoal {
  id: string;
  user_id: string;
  title: string;
  target_amount: number;
  saved_amount: number;
  category: string;
  icon: string;
  deadline: string | null;
  status: string;
  created_at: string;
}

interface AutoDeduction {
  id: string;
  goal_id: string;
  amount: number;
  frequency: string;
  is_active: boolean;
  next_run_at: string;
  total_deducted: number;
}

const CATEGORIES = [
  { value: "surgery", label: "Surgery", icon: "🏥" },
  { value: "dental", label: "Dental Care", icon: "🦷" },
  { value: "maternity", label: "Maternity", icon: "🤰" },
  { value: "medication", label: "Medication", icon: "💊" },
  { value: "checkup", label: "Health Checkup", icon: "🩺" },
  { value: "emergency", label: "Emergency Fund", icon: "🚑" },
  { value: "wellness", label: "Wellness", icon: "🧘" },
  { value: "general", label: "General", icon: "💰" },
];

const FREQUENCIES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const WalletSavingsGoals = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [autoDeductions, setAutoDeductions] = useState<Record<string, AutoDeduction>>({});
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [addFundsGoalId, setAddFundsGoalId] = useState<string | null>(null);
  const [autoSaveGoalId, setAutoSaveGoalId] = useState<string | null>(null);
  const [addAmount, setAddAmount] = useState("");
  const [autoSaveAmount, setAutoSaveAmount] = useState("");
  const [autoSaveFrequency, setAutoSaveFrequency] = useState("weekly");
  const [newGoal, setNewGoal] = useState({
    title: "",
    target_amount: "",
    category: "general",
    deadline: "",
  });

  const fetchGoals = async () => {
    if (!user) return;
    const [goalsRes, deductionsRes] = await Promise.all([
      supabase
        .from("savings_goals")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("created_at", { ascending: false }),
      supabase
        .from("savings_auto_deductions")
        .select("*")
        .eq("user_id", user.id),
    ]);

    if (!goalsRes.error && goalsRes.data) setGoals(goalsRes.data as unknown as SavingsGoal[]);
    if (!deductionsRes.error && deductionsRes.data) {
      const map: Record<string, AutoDeduction> = {};
      (deductionsRes.data as unknown as AutoDeduction[]).forEach((d) => {
        map[d.goal_id] = d;
      });
      setAutoDeductions(map);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchGoals();
  }, [user]);

  const handleCreate = async () => {
    if (!user || !newGoal.title || !newGoal.target_amount) return;
    const cat = CATEGORIES.find((c) => c.value === newGoal.category);
    const { error } = await supabase.from("savings_goals").insert({
      user_id: user.id,
      title: newGoal.title,
      target_amount: parseFloat(newGoal.target_amount),
      category: newGoal.category,
      icon: cat?.icon || "🏥",
      deadline: newGoal.deadline || null,
    } as any);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Goal Created! 🎯", description: `"${newGoal.title}" savings goal is now active.` });
    setNewGoal({ title: "", target_amount: "", category: "general", deadline: "" });
    setDialogOpen(false);
    fetchGoals();
  };

  const handleAddFunds = async (goalId: string) => {
    const amount = parseFloat(addAmount);
    if (!amount || amount <= 0) return;
    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;

    const newSaved = Math.min(goal.saved_amount + amount, goal.target_amount);
    const { error } = await supabase
      .from("savings_goals")
      .update({ saved_amount: newSaved } as any)
      .eq("id", goalId);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Funds Added! 💰", description: `₦${amount.toLocaleString()} added to "${goal.title}".` });
    setAddFundsGoalId(null);
    setAddAmount("");
    fetchGoals();
  };

  const handleSetupAutoSave = async (goalId: string) => {
    if (!user) return;
    const amount = parseFloat(autoSaveAmount);
    if (!amount || amount <= 0) return;

    const existing = autoDeductions[goalId];
    if (existing) {
      const { error } = await supabase
        .from("savings_auto_deductions")
        .update({
          amount,
          frequency: autoSaveFrequency,
          is_active: true,
        } as any)
        .eq("id", existing.id);
      if (error) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
        return;
      }
    } else {
      // Calculate next run
      const nextRun = new Date();
      if (autoSaveFrequency === "daily") nextRun.setDate(nextRun.getDate() + 1);
      else if (autoSaveFrequency === "weekly") nextRun.setDate(nextRun.getDate() + 7);
      else nextRun.setMonth(nextRun.getMonth() + 1);

      const { error } = await supabase.from("savings_auto_deductions").insert({
        user_id: user.id,
        goal_id: goalId,
        amount,
        frequency: autoSaveFrequency,
        next_run_at: nextRun.toISOString(),
      } as any);
      if (error) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
        return;
      }
    }

    toast({
      title: "Auto-Save Activated! ⚡",
      description: `₦${amount.toLocaleString()} will be saved ${autoSaveFrequency} from your wallet.`,
    });
    setAutoSaveGoalId(null);
    setAutoSaveAmount("");
    setAutoSaveFrequency("weekly");
    fetchGoals();
  };

  const handleToggleAutoSave = async (goalId: string, active: boolean) => {
    const deduction = autoDeductions[goalId];
    if (!deduction) return;

    const { error } = await supabase
      .from("savings_auto_deductions")
      .update({ is_active: active } as any)
      .eq("id", deduction.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: active ? "Auto-Save Resumed ▶️" : "Auto-Save Paused ⏸️" });
    fetchGoals();
  };

  const handleDelete = async (goalId: string) => {
    const { error } = await supabase
      .from("savings_goals")
      .update({ status: "archived" } as any)
      .eq("id", goalId);
    if (!error) {
      toast({ title: "Goal removed" });
      fetchGoals();
    }
  };

  const totalSaved = goals.reduce((sum, g) => sum + g.saved_amount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.target_amount, 0);

  if (loading) return null;

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Savings Goals</h2>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              New Goal
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Create Savings Goal
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Goal Name</Label>
                <Input
                  placeholder="e.g. Eye Surgery Fund"
                  value={newGoal.title}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Target Amount (₦)</Label>
                <Input
                  type="number"
                  placeholder="500,000"
                  value={newGoal.target_amount}
                  onChange={(e) => setNewGoal({ ...newGoal, target_amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={newGoal.category}
                  onValueChange={(v) => setNewGoal({ ...newGoal, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.icon} {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Deadline (optional)</Label>
                <Input
                  type="date"
                  value={newGoal.deadline}
                  onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                />
              </div>
              <Button onClick={handleCreate} className="w-full" disabled={!newGoal.title || !newGoal.target_amount}>
                Create Goal
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Card */}
      {goals.length > 0 && (
        <Card className="border-border/50 bg-muted/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Total Progress
              </span>
              <span className="text-sm font-semibold text-foreground">
                ₦{totalSaved.toLocaleString()} / ₦{totalTarget.toLocaleString()}
              </span>
            </div>
            <Progress value={totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0} className="h-2" />
          </CardContent>
        </Card>
      )}

      {/* Goals List */}
      {goals.length === 0 ? (
        <Card className="border-dashed border-2 border-border/50">
          <CardContent className="p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Target className="w-7 h-7 text-primary" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">No savings goals yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Start saving towards your healthcare needs
            </p>
            <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Create First Goal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {goals.map((goal) => {
            const progress = goal.target_amount > 0 ? (goal.saved_amount / goal.target_amount) * 100 : 0;
            const isComplete = progress >= 100;
            const daysLeft = goal.deadline
              ? Math.max(0, Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / 86400000))
              : null;
            const autoDeduction = autoDeductions[goal.id];

            return (
              <Card key={goal.id} className={`border-border/50 transition-all ${isComplete ? "ring-2 ring-primary/20 bg-primary/5" : ""}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-lg">
                        {goal.icon}
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground text-sm">{goal.title}</h4>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-xs text-muted-foreground capitalize">{goal.category}</span>
                          {daysLeft !== null && (
                            <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                              <Calendar className="w-3 h-3" />
                              {daysLeft}d left
                            </span>
                          )}
                          {autoDeduction?.is_active && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 gap-0.5">
                              <Zap className="w-2.5 h-2.5" />
                              Auto
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(goal.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <div className="mb-2">
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-muted-foreground">
                        ₦{goal.saved_amount.toLocaleString()}
                      </span>
                      <span className="font-medium text-foreground">
                        ₦{goal.target_amount.toLocaleString()}
                      </span>
                    </div>
                    <Progress value={progress} className="h-2.5" />
                    <p className="text-xs text-muted-foreground mt-1">
                      {isComplete ? "🎉 Goal reached!" : `${Math.round(progress)}% complete`}
                    </p>
                  </div>

                  {/* Auto-Save Status */}
                  {autoDeduction && (
                    <div className="mt-3 p-2.5 rounded-lg bg-muted/50 border border-border/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap className="w-3.5 h-3.5 text-primary" />
                          <span className="text-xs font-medium text-foreground">
                            ₦{autoDeduction.amount.toLocaleString()} / {autoDeduction.frequency}
                          </span>
                        </div>
                        <Switch
                          checked={autoDeduction.is_active}
                          onCheckedChange={(checked) => handleToggleAutoSave(goal.id, checked)}
                          className="scale-75"
                        />
                      </div>
                      {autoDeduction.is_active && (
                        <p className="text-[10px] text-muted-foreground mt-1 ml-5.5">
                          Next: {new Date(autoDeduction.next_run_at).toLocaleDateString("en-NG", { 
                            day: "numeric", month: "short", year: "numeric" 
                          })}
                          {autoDeduction.total_deducted > 0 && (
                            <> · Total saved: ₦{autoDeduction.total_deducted.toLocaleString()}</>
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Auto-Save Setup Form */}
                  {autoSaveGoalId === goal.id && (
                    <div className="mt-3 p-3 rounded-lg bg-muted/50 border border-border/30 space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Zap className="w-4 h-4 text-primary" />
                        <span className="text-sm font-medium text-foreground">Setup Auto-Save</span>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Amount (₦)</Label>
                        <Input
                          type="number"
                          placeholder="e.g. 5000"
                          value={autoSaveAmount}
                          onChange={(e) => setAutoSaveAmount(e.target.value)}
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Frequency</Label>
                        <Select value={autoSaveFrequency} onValueChange={setAutoSaveFrequency}>
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {FREQUENCIES.map((f) => (
                              <SelectItem key={f.value} value={f.value}>
                                {f.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1 h-9 gap-1"
                          onClick={() => handleSetupAutoSave(goal.id)}
                          disabled={!autoSaveAmount}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          Activate
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-9"
                          onClick={() => { setAutoSaveGoalId(null); setAutoSaveAmount(""); }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {!isComplete && autoSaveGoalId !== goal.id && (
                    <>
                      {addFundsGoalId === goal.id ? (
                        <div className="flex gap-2 mt-3">
                          <Input
                            type="number"
                            placeholder="Amount"
                            value={addAmount}
                            onChange={(e) => setAddAmount(e.target.value)}
                            className="h-9"
                          />
                          <Button size="sm" className="h-9 px-4" onClick={() => handleAddFunds(goal.id)}>
                            Add
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-9"
                            onClick={() => { setAddFundsGoalId(null); setAddAmount(""); }}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-2 mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 gap-1.5"
                            onClick={() => setAddFundsGoalId(goal.id)}
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Funds
                          </Button>
                          {!autoDeduction && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 gap-1.5"
                              onClick={() => {
                                setAutoSaveGoalId(goal.id);
                                setAutoSaveAmount("");
                                setAutoSaveFrequency("weekly");
                              }}
                            >
                              <Zap className="w-3.5 h-3.5" /> Auto-Save
                            </Button>
                          )}
                        </div>
                      )}
                    </>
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

export default WalletSavingsGoals;
