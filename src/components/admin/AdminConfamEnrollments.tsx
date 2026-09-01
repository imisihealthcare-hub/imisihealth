import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ShieldCheck, Clock, Wallet, Users, AlertTriangle, Search } from "lucide-react";

const BRAND = "#19006C";

interface Enrollment {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  city: string | null;
  state: string | null;
  billing_cycle: string;
  amount_naira: number;
  referral_code: string | null;
  payment_reference: string | null;
  status: string;
  activated_at: string | null;
  expires_at: string | null;
  created_at: string;
}

const CYCLE_LABEL: Record<string, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  bi_annual: "Bi-Annual",
  annual: "Annual",
};

const naira = (n: number) => `₦${(n ?? 0).toLocaleString("en-NG")}`;
const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "—";

const isExpired = (e: Enrollment) => !!e.expires_at && new Date(e.expires_at) < new Date();
const expiringSoon = (e: Enrollment) => {
  if (!e.expires_at || e.status !== "active" || isExpired(e)) return false;
  const days = (new Date(e.expires_at).getTime() - Date.now()) / 86400000;
  return days <= 30;
};

const StatusBadge = ({ e }: { e: Enrollment }) => {
  if (e.status === "active" && isExpired(e)) return <Badge variant="secondary">Lapsed</Badge>;
  if (e.status === "active")
    return <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">Active cover</Badge>;
  if (e.status === "pending_payment") return <Badge variant="outline">Pending payment</Badge>;
  if (e.status === "cancelled") return <Badge variant="destructive">Cancelled</Badge>;
  return <Badge variant="secondary">{e.status}</Badge>;
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  hint?: string;
}) => (
  <Card>
    <CardContent className="pt-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl p-2.5" style={{ backgroundColor: `${BRAND}1A`, color: BRAND }}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold leading-tight">{value}</p>
          {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
        </div>
      </div>
    </CardContent>
  </Card>
);

const EnrollmentTable = ({ rows }: { rows: Enrollment[] }) => {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground py-8 text-center">No enrollments in this view.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-4 font-medium">Member</th>
            <th className="py-2 pr-4 font-medium">Plan</th>
            <th className="py-2 pr-4 font-medium">Amount</th>
            <th className="py-2 pr-4 font-medium">Status</th>
            <th className="py-2 pr-4 font-medium">Cover start</th>
            <th className="py-2 pr-4 font-medium">Renews / expires</th>
            <th className="py-2 pr-4 font-medium">Reference</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id} className="border-b last:border-0 align-top">
              <td className="py-3 pr-4">
                <p className="font-medium">{e.full_name}</p>
                <p className="text-xs text-muted-foreground">{e.email}</p>
                <p className="text-xs text-muted-foreground">{e.phone_number}</p>
                {(e.city || e.state) && (
                  <p className="text-xs text-muted-foreground">{[e.city, e.state].filter(Boolean).join(", ")}</p>
                )}
                {e.referral_code && (
                  <p className="text-xs text-muted-foreground">Referral: {e.referral_code}</p>
                )}
              </td>
              <td className="py-3 pr-4">{CYCLE_LABEL[e.billing_cycle] ?? e.billing_cycle}</td>
              <td className="py-3 pr-4 font-medium">{naira(e.amount_naira)}</td>
              <td className="py-3 pr-4">
                <StatusBadge e={e} />
                {expiringSoon(e) && (
                  <p className="text-xs text-amber-600 mt-1">Expiring within 30 days</p>
                )}
              </td>
              <td className="py-3 pr-4">{fmt(e.activated_at)}</td>
              <td className="py-3 pr-4">{fmt(e.expires_at)}</td>
              <td className="py-3 pr-4">
                <span className="text-xs font-mono break-all">{e.payment_reference ?? "—"}</span>
                <p className="text-xs text-muted-foreground mt-1">Created {fmt(e.created_at)}</p>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const AdminConfamEnrollments = () => {
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("confam_enrollments" as any)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) console.error("Error loading Confam enrollments:", error);
      setRows(((data as unknown as Enrollment[]) ?? []));
      setLoading(false);
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((e) =>
      [e.full_name, e.email, e.phone_number, e.payment_reference, e.referral_code]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, query]);

  const active = filtered.filter((e) => e.status === "active" && !isExpired(e));
  const pending = filtered.filter((e) => e.status === "pending_payment");
  const lapsed = filtered.filter((e) => isExpired(e) || e.status === "expired" || e.status === "cancelled");
  const collected = active.reduce((s, e) => s + (e.amount_naira ?? 0), 0);
  const pendingValue = pending.reduce((s, e) => s + (e.amount_naira ?? 0), 0);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total enrollments" value={String(filtered.length)} />
        <StatCard
          icon={ShieldCheck}
          label="Active covers"
          value={String(active.length)}
          hint={`${naira(collected)} collected`}
        />
        <StatCard
          icon={Clock}
          label="Pending payments"
          value={String(pending.length)}
          hint={`${naira(pendingValue)} awaiting`}
        />
        <StatCard
          icon={AlertTriangle}
          label="Expiring in 30 days"
          value={String(filtered.filter(expiringSoon).length)}
          hint={`${lapsed.length} lapsed / cancelled`}
        />
      </div>

      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="w-5 h-5" style={{ color: BRAND }} />
                Confam Health coverage tracker
              </CardTitle>
              <CardDescription>Every enrollment, payment status and cover window.</CardDescription>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email, phone, reference"
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="active">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="active">Active ({active.length})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
              <TabsTrigger value="lapsed">Lapsed ({lapsed.length})</TabsTrigger>
              <TabsTrigger value="all">All ({filtered.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="active"><EnrollmentTable rows={active} /></TabsContent>
            <TabsContent value="pending"><EnrollmentTable rows={pending} /></TabsContent>
            <TabsContent value="lapsed"><EnrollmentTable rows={lapsed} /></TabsContent>
            <TabsContent value="all"><EnrollmentTable rows={filtered} /></TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminConfamEnrollments;
