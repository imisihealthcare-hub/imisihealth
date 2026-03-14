import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trophy, TrendingUp, Banknote, Users, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface LeaderboardEntry {
  user_id: string;
  code: string;
  total_earned: number;
  total_paid_out: number;
  referral_count: number;
  full_paid_count: number;
  display_name: string;
}

const ReferralLeaderboard = () => {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const { data: codes } = await supabase
        .from("referral_codes")
        .select("*")
        .eq("is_active", true)
        .order("total_earned", { ascending: false });

      if (!codes || codes.length === 0) {
        setLeaders([]);
        setLoading(false);
        return;
      }

      const codeIds = codes.map((c) => c.id);
      const userIds = codes.map((c) => c.user_id);

      const [signupsRes, profilesRes] = await Promise.all([
        supabase.from("referral_signups").select("*").in("referral_code_id", codeIds),
        supabase.from("profiles").select("user_id, full_name").in("user_id", userIds),
      ]);

      const signups = signupsRes.data || [];
      const profiles = profilesRes.data || [];

      const profileMap = new Map(profiles.map((p) => [p.user_id, p.full_name]));

      const entries: LeaderboardEntry[] = codes.map((c) => {
        const mySignups = signups.filter((s) => s.referral_code_id === c.id);
        return {
          user_id: c.user_id,
          code: c.code,
          total_earned: Number(c.total_earned),
          total_paid_out: Number(c.total_paid_out),
          referral_count: mySignups.length,
          full_paid_count: mySignups.filter((s) => s.is_fully_paid).length,
          display_name: profileMap.get(c.user_id) || "Anonymous",
        };
      });

      setLeaders(entries.filter((e) => e.referral_count > 0));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount);

  const totalEarned = leaders.reduce((s, l) => s + l.total_earned, 0);
  const totalPaidOut = leaders.reduce((s, l) => s + l.total_paid_out, 0);
  const totalReferrals = leaders.reduce((s, l) => s + l.referral_count, 0);

  const getRankStyle = (index: number) => {
    if (index === 0) return "border-yellow-400 bg-yellow-50/50 dark:bg-yellow-950/20";
    if (index === 1) return "border-gray-300 bg-gray-50/50 dark:bg-gray-950/20";
    if (index === 2) return "border-amber-600 bg-amber-50/50 dark:bg-amber-950/20";
    return "";
  };

  const getRankBadge = (index: number) => {
    if (index === 0) return <Badge className="bg-yellow-500 text-white">🥇 1st</Badge>;
    if (index === 1) return <Badge className="bg-gray-400 text-white">🥈 2nd</Badge>;
    if (index === 2) return <Badge className="bg-amber-600 text-white">🥉 3rd</Badge>;
    return <Badge variant="outline">#{index + 1}</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Trophy className="h-6 w-6 text-yellow-500" /> Referral Champions
            </h1>
            <p className="text-sm text-muted-foreground">
              Top referrers earning 5% commission on annual Confam Health subscriptions
            </p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="h-5 w-5 mx-auto text-primary mb-1" />
              <p className="text-lg font-bold text-foreground">{totalReferrals}</p>
              <p className="text-xs text-muted-foreground">Total Referrals</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <TrendingUp className="h-5 w-5 mx-auto text-emerald-600 mb-1" />
              <p className="text-lg font-bold text-foreground">{formatCurrency(totalEarned)}</p>
              <p className="text-xs text-muted-foreground">Total Earned</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Banknote className="h-5 w-5 mx-auto text-primary mb-1" />
              <p className="text-lg font-bold text-foreground">{formatCurrency(totalPaidOut)}</p>
              <p className="text-xs text-muted-foreground">Total Paid Out</p>
            </CardContent>
          </Card>
        </div>

        {/* Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Leaderboard</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
            ) : leaders.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <Trophy className="h-10 w-10 mx-auto text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">No referrers yet. Be the first!</p>
                <Button onClick={() => navigate("/patient-auth")} size="sm">
                  Join the Program
                </Button>
              </div>
            ) : (
              leaders.map((leader, i) => (
                <div
                  key={leader.user_id}
                  className={`flex items-center justify-between p-3 rounded-lg border ${getRankStyle(i)}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {getRankBadge(i)}
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{leader.display_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {leader.referral_count} referral{leader.referral_count !== 1 ? "s" : ""} · {leader.full_paid_count} fully paid
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-emerald-600">{formatCurrency(leader.total_earned)}</p>
                    <p className="text-xs text-muted-foreground">earned</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* How it works */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">How It Works</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { step: "1", text: "Join the referral program from your dashboard" },
              { step: "2", text: "Share your unique referral code via WhatsApp or social media" },
              { step: "3", text: "When someone subscribes to the Annual Confam Health plan (₦26,400) using your code and pays in full, you earn 5% (₦1,320)" },
              { step: "4", text: "Track your referrals and earnings in real-time" },
            ].map((item) => (
              <div key={item.step} className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-primary">{item.step}</span>
                </div>
                <p className="text-sm text-muted-foreground">{item.text}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReferralLeaderboard;
