import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Target, Trash2, TrendingUp, Calendar, Sparkles } from "lucide-react";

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

const WalletSavingsGoals = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [addFundsGoalId, setAddFundsGoalId] = useState<string | null>(null);
  const [addAmount, setAddAmount] = useState("");
  const [newGoal, setNewGoal] = useState({
    title: "",
    target_amount: "",
    category: "general",
    deadline: "",
  });

  const fetchGoals = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("savings_goals")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false });
    if (!error && data) setGoals(data as unknown as SavingsGoal[]);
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
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-muted-foreground capitalize">{goal.category}</span>
                          {daysLeft !== null && (
                            <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                              <Calendar className="w-3 h-3" />
                              {daysLeft}d left
                            </span>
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

                  {!isComplete && (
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
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full mt-2 gap-1.5"
                          onClick={() => setAddFundsGoalId(goal.id)}
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Funds
                        </Button>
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
