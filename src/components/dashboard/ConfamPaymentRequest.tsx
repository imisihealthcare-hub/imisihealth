import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Gift, Copy, Share2, CheckCircle2, Clock, Loader2, ExternalLink, Users,
} from "lucide-react";

type PlanId = "monthly" | "quarterly" | "biannual" | "annual";

const PLANS: { id: PlanId; label: string; price: number; period: string }[] = [
  { id: "monthly", label: "Monthly", price: 2400, period: "/month" },
  { id: "quarterly", label: "Quarterly", price: 6800, period: "/3 months" },
  { id: "biannual", label: "Biannual", price: 13400, period: "/6 months" },
  { id: "annual", label: "Annual", price: 26400, period: "/year" },
];

interface PaymentRequest {
  id: string;
  plan_type: string;
  amount: number;
  share_token: string;
  status: string;
  payer_name: string | null;
  payer_email: string | null;
  message: string | null;
  created_at: string;
  settled_at: string | null;
}

const ConfamPaymentRequest = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState<PlanId>("monthly");
  const [message, setMessage] = useState("");

  const fetchRequests = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("confam_payment_requests")
      .select("*")
      .eq("patient_user_id", user.id)
      .order("created_at", { ascending: false });
    setRequests((data as PaymentRequest[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
  }, [user]);

  const handleCreate = async () => {
    if (!user) return;
    setCreating(true);
    try {
      const plan = PLANS.find((p) => p.id === selectedPlan)!;
      const { error } = await supabase.from("confam_payment_requests").insert({
        patient_user_id: user.id,
        plan_type: selectedPlan,
        amount: plan.price,
        message: message || null,
      });
      if (error) throw error;
      toast({ title: "Request Created! 🎉", description: "Share the link with someone to pay for your plan." });
      setShowCreate(false);
      setMessage("");
      fetchRequests();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const getShareLink = (token: string) => {
    return `${window.location.origin}/pay/${token}`;
  };

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(getShareLink(token));
    toast({ title: "Link Copied! 📋", description: "Share it with your friends or family." });
  };

  const shareLink = async (token: string, planLabel: string, amount: number) => {
    const url = getShareLink(token);
    const text = `Help me get covered! I need ₦${amount.toLocaleString()} for my Confam Health ${planLabel} plan on imisi Health. Pay here: ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Help me get covered — Confam Health", text, url });
      } catch {}
    } else {
      navigator.clipboard.writeText(text);
      toast({ title: "Link Copied!", description: "Share it via WhatsApp, SMS, or email." });
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"><CheckCircle2 className="w-3 h-3 mr-1" />Paid</Badge>;
      case "pending":
        return <Badge variant="outline" className="text-amber-600 border-amber-300"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Gift className="w-5 h-5 text-emerald-600" />
            Payment Requests
          </CardTitle>
          <Button size="sm" onClick={() => setShowCreate(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <Users className="w-4 h-4 mr-1" /> Request Payment
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-8">
              <Gift className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No payment requests yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Ask a friend or family member to pay for your health insurance!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => {
                const plan = PLANS.find((p) => p.id === req.plan_type);
                return (
                  <div
                    key={req.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border border-border bg-card"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-foreground">
                          {plan?.label || req.plan_type} Plan
                        </span>
                        {statusBadge(req.status)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        ₦{req.amount.toLocaleString()} · {new Date(req.created_at).toLocaleDateString()}
                      </p>
                      {req.payer_name && (
                        <p className="text-xs text-emerald-600">Paid by {req.payer_name}</p>
                      )}
                    </div>
                    {req.status === "pending" && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => copyLink(req.share_token)}>
                          <Copy className="w-3.5 h-3.5 mr-1" /> Copy
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => shareLink(req.share_token, plan?.label || "", req.amount)}>
                          <Share2 className="w-3.5 h-3.5 mr-1" /> Share
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Request Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Health Insurance Payment</DialogTitle>
            <DialogDescription>
              Choose a plan and share the link with someone who wants to help pay for your Confam Health coverage.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Plan</Label>
              <Select value={selectedPlan} onValueChange={(v) => setSelectedPlan(v as PlanId)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PLANS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.label} — ₦{p.price.toLocaleString()}{p.period}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Personal Message (optional)</Label>
              <Textarea
                placeholder="Hi! Please help me pay for my health insurance..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
              />
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                Amount: ₦{PLANS.find((p) => p.id === selectedPlan)!.price.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Once paid, your Confam Health plan will be activated automatically.
              </p>
            </div>
            <Button onClick={handleCreate} disabled={creating} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              {creating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating...</> : "Create Payment Request"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConfamPaymentRequest;
