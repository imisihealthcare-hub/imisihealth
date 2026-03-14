import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Trophy, TrendingUp, Banknote, Users, ArrowLeft,
  Medal, Crown, Star, Target, Flame, Award, Zap, Gift, Share2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import confetti from "canvas-confetti";
import { toast } from "@/hooks/use-toast";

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
    // Fire celebratory confetti on page load
    const timer = setTimeout(() => {
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.3 }, colors: ["#000ec3", "#FFD700", "#C0C0C0", "#CD7F32"] });
      setTimeout(() => {
        confetti({ particleCount: 50, spread: 90, origin: { x: 0.2, y: 0.4 }, colors: ["#000ec3", "#FFD700"] });
        confetti({ particleCount: 50, spread: 90, origin: { x: 0.8, y: 0.4 }, colors: ["#000ec3", "#FFD700"] });
      }, 300);
    }, 500);
    return () => clearTimeout(timer);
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

  const getRankIcon = (index: number) => {
    if (index === 0) return <Crown className="h-5 w-5 text-yellow-500" />;
    if (index === 1) return <Medal className="h-5 w-5 text-gray-400" />;
    if (index === 2) return <Medal className="h-5 w-5 text-amber-600" />;
    return <span className="text-xs font-bold text-muted-foreground w-5 text-center">#{index + 1}</span>;
  };

  const getRankStyle = (index: number) => {
    if (index === 0) return "border-yellow-400 bg-gradient-to-r from-yellow-50 to-amber-50/50 dark:from-yellow-950/30 dark:to-amber-950/20 ring-1 ring-yellow-200/50";
    if (index === 1) return "border-gray-300 bg-gradient-to-r from-gray-50 to-slate-50/50 dark:from-gray-950/20 dark:to-slate-950/20";
    if (index === 2) return "border-amber-500 bg-gradient-to-r from-amber-50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20";
    return "border-border";
  };

  const getRankBadge = (index: number) => {
    if (index === 0) return <Badge className="bg-yellow-500 text-white shadow-sm">🥇 1st</Badge>;
    if (index === 1) return <Badge className="bg-gray-400 text-white shadow-sm">🥈 2nd</Badge>;
    if (index === 2) return <Badge className="bg-amber-600 text-white shadow-sm">🥉 3rd</Badge>;
    return <Badge variant="outline">#{index + 1}</Badge>;
  };

  // Top 3 for podium display
  const podiumLeaders = leaders.slice(0, 3);
  const restLeaders = leaders.slice(3);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="relative pt-24 pb-12 overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/3" />
        <div className="absolute top-20 left-10 opacity-5">
          <Trophy className="h-40 w-40 text-primary" />
        </div>
        <div className="absolute bottom-0 right-10 opacity-5">
          <Crown className="h-32 w-32 text-primary" />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 text-center space-y-4">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-semibold">
            <Flame className="h-4 w-4" />
            Confam Health Referral Program
          </div>

          <h1 className="text-3xl md:text-5xl font-bold text-foreground">
            Referral <span className="text-primary">Champions</span>
          </h1>

          <p className="text-muted-foreground max-w-xl mx-auto text-sm md:text-base">
            Earn <span className="font-semibold text-primary">5% commission</span> (₦1,320) for every user who subscribes to a full annual Confam Health plan using your code
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button onClick={() => navigate("/patient-auth?signup=true")} className="bg-primary hover:bg-primary/90">
              <Zap className="h-4 w-4 mr-2" />
              Join the Program
            </Button>
            <Button variant="outline" onClick={() => navigate("/confamhealth")}>
              Learn About Confam Health
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const url = window.location.origin + "/referral-leaderboard";
                if (navigator.share) {
                  navigator.share({ title: "Confam Health Referral Champions", text: "Check out the top referral champions on Imisi Health! Join and start earning.", url });
                } else {
                  navigator.clipboard.writeText(url);
                  toast({ title: "Link copied!", description: "Share this link to attract more participants." });
                }
              }}
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share This Page
            </Button>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 pb-12 space-y-8">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
            <CardContent className="p-4 md:p-6 text-center">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <p className="text-xl md:text-2xl font-bold text-foreground">{totalReferrals}</p>
              <p className="text-xs text-muted-foreground">Total Referrals</p>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
            <CardContent className="p-4 md:p-6 text-center">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <p className="text-xl md:text-2xl font-bold text-foreground">{formatCurrency(totalEarned)}</p>
              <p className="text-xs text-muted-foreground">Total Earned</p>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
            <CardContent className="p-4 md:p-6 text-center">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
                <Banknote className="h-5 w-5 text-primary" />
              </div>
              <p className="text-xl md:text-2xl font-bold text-foreground">{formatCurrency(totalPaidOut)}</p>
              <p className="text-xs text-muted-foreground">Paid Out</p>
            </CardContent>
          </Card>
        </div>

        {/* Podium Section - Top 3 */}
        {podiumLeaders.length > 0 && (
          <Card className="overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground">
              <CardTitle className="text-lg flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Top Champions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {/* Podium Visual */}
              <div className="flex items-end justify-center gap-2 md:gap-4 mb-6">
                {/* 2nd Place */}
                {podiumLeaders[1] && (
                  <div className="flex flex-col items-center flex-1 max-w-[140px]">
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-2 border-2 border-gray-300">
                      <Medal className="h-6 w-6 text-gray-400" />
                    </div>
                    <p className="text-xs md:text-sm font-semibold text-foreground truncate w-full text-center">{podiumLeaders[1].display_name}</p>
                    <p className="text-xs text-primary font-bold">{formatCurrency(podiumLeaders[1].total_earned)}</p>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-t-lg mt-2 flex items-end justify-center" style={{ height: '80px' }}>
                      <span className="text-2xl font-bold text-gray-400 pb-2">2</span>
                    </div>
                  </div>
                )}

                {/* 1st Place */}
                {podiumLeaders[0] && (
                  <div className="flex flex-col items-center flex-1 max-w-[140px]">
                    <div className="relative">
                      <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center mb-2 border-2 border-yellow-400 ring-2 ring-yellow-200/50">
                        <Crown className="h-7 w-7 text-yellow-500" />
                      </div>
                      <Star className="absolute -top-1 -right-1 h-5 w-5 text-yellow-500 fill-yellow-500" />
                    </div>
                    <p className="text-xs md:text-sm font-bold text-foreground truncate w-full text-center">{podiumLeaders[0].display_name}</p>
                    <p className="text-xs text-primary font-bold">{formatCurrency(podiumLeaders[0].total_earned)}</p>
                    <div className="w-full bg-primary rounded-t-lg mt-2 flex items-end justify-center" style={{ height: '110px' }}>
                      <div className="flex flex-col items-center pb-2">
                        <Trophy className="h-5 w-5 text-yellow-300 mb-1" />
                        <span className="text-2xl font-bold text-primary-foreground">1</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3rd Place */}
                {podiumLeaders[2] && (
                  <div className="flex flex-col items-center flex-1 max-w-[140px]">
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-2 border-2 border-amber-500">
                      <Medal className="h-6 w-6 text-amber-600" />
                    </div>
                    <p className="text-xs md:text-sm font-semibold text-foreground truncate w-full text-center">{podiumLeaders[2].display_name}</p>
                    <p className="text-xs text-primary font-bold">{formatCurrency(podiumLeaders[2].total_earned)}</p>
                    <div className="w-full bg-amber-500 rounded-t-lg mt-2 flex items-end justify-center" style={{ height: '60px' }}>
                      <span className="text-2xl font-bold text-white pb-2">3</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Podium base line */}
              <div className="h-1 bg-gradient-to-r from-transparent via-primary/30 to-transparent rounded-full" />
            </CardContent>
          </Card>
        )}

        {/* Full Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Full Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="flex flex-col items-center py-12 gap-3">
                <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                <p className="text-sm text-muted-foreground">Loading champions...</p>
              </div>
            ) : leaders.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Trophy className="h-10 w-10 text-primary/40" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">No champions yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Be the first to refer and earn!</p>
                </div>
                <Button onClick={() => navigate("/patient-auth")} className="bg-primary hover:bg-primary/90">
                  <Target className="h-4 w-4 mr-2" />
                  Join the Program
                </Button>
              </div>
            ) : (
              leaders.map((leader, i) => (
                <div
                  key={leader.user_id}
                  className={`flex items-center justify-between p-3 md:p-4 rounded-xl border transition-all hover:shadow-sm ${getRankStyle(i)}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center gap-2">
                      {getRankIcon(i)}
                      {getRankBadge(i)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{leader.display_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {leader.referral_count} referral{leader.referral_count !== 1 ? "s" : ""} · {leader.full_paid_count} fully paid
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-primary">{formatCurrency(leader.total_earned)}</p>
                    <p className="text-xs text-muted-foreground">earned</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* How it works */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5">
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              How to Become a Champion
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {[
              { step: "1", icon: Gift, text: "Sign up and join the referral program from your dashboard" },
              { step: "2", icon: Zap, text: "Share your unique referral code via WhatsApp or social media" },
              { step: "3", icon: Banknote, text: "When someone subscribes to the Annual Confam Health plan (₦26,400) using your code and pays in full, you earn 5% (₦1,320)" },
              { step: "4", icon: TrendingUp, text: "Track your referrals, earnings, and leaderboard rank in real-time" },
            ].map((item) => (
              <div key={item.step} className="flex gap-4 items-start">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-bold text-primary mb-0.5">Step {item.step}</p>
                  <p className="text-sm text-muted-foreground">{item.text}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* CTA Banner */}
        <Card className="bg-gradient-to-r from-primary to-primary/85 text-primary-foreground overflow-hidden relative">
          <div className="absolute top-2 right-4 opacity-10">
            <Trophy className="h-24 w-24" />
          </div>
          <CardContent className="p-6 md:p-8 relative">
            <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-xl md:text-2xl font-bold mb-2">Ready to Start Earning?</h3>
                <p className="text-primary-foreground/80 text-sm">
                  Join hundreds of champions referring friends and family to quality, affordable healthcare.
                </p>
              </div>
              <Button
                size="lg"
                onClick={() => navigate("/patient-auth?signup=true")}
                className="bg-white text-primary hover:bg-white/90 font-semibold shrink-0"
              >
                <Crown className="h-4 w-4 mr-2" />
                Become a Champion
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Footer />
      <DashboardFAB />
    </div>
  );
};

export default ReferralLeaderboard;
