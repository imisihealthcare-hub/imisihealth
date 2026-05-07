import IconBadge from "@/components/ui/IconBadge";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Share2, Copy, CheckCircle2, XCircle, Trophy, TrendingUp,
  Banknote, Users, ExternalLink,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const COMMISSION_RATE = 0.05;
const MIN_PLAN_PRICE = 80640; // DOT Coral individual
const MIN_COMMISSION = MIN_PLAN_PRICE * COMMISSION_RATE;

const DashboardReferrals = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [referralCode, setReferralCode] = useState<any>(null);
  const [signups, setSignups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const { data: code } = await supabase
        .from("referral_codes")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();

      setReferralCode(code);

      if (code) {
        const { data: sups } = await supabase
          .from("referral_signups")
          .select("*")
          .eq("referral_code_id", code.id)
          .order("created_at", { ascending: false });
        setSignups(sups || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const generateCode = async () => {
    if (!user) return;
    setJoining(true);
    try {
      // Get patient name for code prefix
      const { data: patient } = await supabase
        .from("patients")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();

      const prefix = patient?.full_name
        ? patient.full_name.split(" ")[0].toUpperCase().slice(0, 4)
        : "REF";
      const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
      const code = `${prefix}-${suffix}`;

      const { data, error } = await supabase
        .from("referral_codes")
        .insert({ user_id: user.id, code })
        .select()
        .single();

      if (error) throw error;
      setReferralCode(data);
      toast({ title: "Welcome to the referral program!", description: `Your code is ${code}` });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setJoining(false);
    }
  };

  const copyCode = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(referralCode.code);
    toast({ title: "Copied!", description: "Referral code copied to clipboard" });
  };

  const shareViaWhatsApp = () => {
    if (!referralCode) return;
    const text = `Join imisi Health using my referral code: ${referralCode.code}. Sign up here: ${window.location.origin}/patient-auth?ref=${referralCode.code}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const shareViaSocial = async () => {
    if (!referralCode) return;
    const text = `Join imisi Health using my referral code: ${referralCode.code}.`;
    const url = `${window.location.origin}/patient-auth?ref=${referralCode.code}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "imisi Health Referral", text, url });
      } catch {}
    } else {
      navigator.clipboard.writeText(`${text} ${url}`);
      toast({ title: "Link copied!", description: "Share it on your favorite platform" });
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount);

  if (loading) return <p className="text-sm text-muted-foreground py-8 text-center">Loading...</p>;

  const fullyPaid = signups.filter((s) => s.is_fully_paid);
  const partiallyPaid = signups.filter((s) => !s.is_fully_paid);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">DOT HMO Referral Program</h1>
          <p className="text-muted-foreground mt-1">Earn 5% on every DOT HMO plan subscription</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate("/referral-leaderboard")}>
          <Trophy className="h-4 w-4 mr-1" /> Leaderboard <ExternalLink className="h-3 w-3 ml-1" />
        </Button>
      </div>

      {!referralCode ? (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <Share2 className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-lg">Refer DOT HMO Plans</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Earn <span className="font-semibold text-foreground">5% commission</span> on every DOT HMO plan
                (Coral, Emerald, Beryl, Diamond) someone subscribes to with your code — from
                ₦{MIN_COMMISSION.toLocaleString()} per Coral signup up to ₦84,000+ on Diamond family plans.
              </p>
            </div>
            <Button onClick={generateCode} disabled={joining} className="bg-primary">
              {joining ? "Generating..." : "Get My Referral Code"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Code & Share */}
          <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-800">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">Your Referral Code</p>
                <Badge className="bg-emerald-600 text-white">Active</Badge>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-background border border-border rounded-lg px-4 py-3 font-mono text-lg font-bold text-foreground tracking-wider text-center">
                  {referralCode.code}
                </div>
                <Button variant="outline" size="icon" onClick={copyCode}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex gap-2">
                <Button onClick={shareViaWhatsApp} className="flex-1 bg-[#25D366] hover:bg-[#1da851] text-white" size="sm">
                  <img src="/src/assets/whatsapp-logo.jpeg" alt="" className="h-4 w-4 rounded-sm mr-1" />
                  WhatsApp
                </Button>
                <Button onClick={shareViaSocial} variant="outline" className="flex-1" size="sm">
                  <Share2 className="h-4 w-4 mr-1" /> Share
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Earnings Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-3 text-center">
                <Users className="h-4 w-4 mx-auto text-primary mb-1" />
                <p className="text-lg font-bold text-foreground">{signups.length}</p>
                <p className="text-xs text-muted-foreground">Referrals</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <CheckCircle2 className="h-4 w-4 mx-auto text-emerald-600 mb-1" />
                <p className="text-lg font-bold text-foreground">{fullyPaid.length}</p>
                <p className="text-xs text-muted-foreground">Fully Paid</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <TrendingUp className="h-4 w-4 mx-auto text-emerald-600 mb-1" />
                <p className="text-lg font-bold text-foreground">{formatCurrency(Number(referralCode.total_earned))}</p>
                <p className="text-xs text-muted-foreground">Earned</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <Banknote className="h-4 w-4 mx-auto text-primary mb-1" />
                <p className="text-lg font-bold text-foreground">{formatCurrency(Number(referralCode.total_paid_out))}</p>
                <p className="text-xs text-muted-foreground">Paid Out</p>
              </CardContent>
            </Card>
          </div>

          {/* Fully Paid Referrals */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Paid DOT HMO Subscriptions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {fullyPaid.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No fully paid referrals yet. Share your code to start earning!
                </p>
              ) : (
                <div className="space-y-2">
                  {fullyPaid.map((s) => (
                    <div key={s.id} className="flex items-center justify-between p-3 rounded-lg border border-emerald-200 bg-emerald-50/30 dark:bg-emerald-950/10">
                      <div>
                        <p className="text-sm font-medium text-foreground">{s.referred_name || "User"}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(s.created_at).toLocaleDateString()} · {s.plan_type}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-emerald-600">{formatCurrency(Number(s.commission_amount))}</p>
                        <Badge variant={s.commission_paid ? "default" : "outline"} className="text-xs">
                          {s.commission_paid ? "Paid" : "Pending"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Partially Paid Referrals */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <XCircle className="h-5 w-5 text-muted-foreground" />
                Partial Subscriptions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {partiallyPaid.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No partial subscriptions yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {partiallyPaid.map((s) => (
                    <div key={s.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="text-sm font-medium text-foreground">{s.referred_name || "User"}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(s.created_at).toLocaleDateString()} · {s.plan_type}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">{formatCurrency(Number(s.amount_paid))}</p>
                        <Badge variant="outline" className="text-xs">
                          Not eligible
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {partiallyPaid.length > 0 && (
                <p className="text-xs text-muted-foreground mt-3 text-center">
                  Commission is only earned when a DOT HMO plan is paid in full.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default DashboardReferrals;
