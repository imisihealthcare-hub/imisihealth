import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Loader2, BanknoteArrowUp, RefreshCw } from "lucide-react";

interface PayoutRow {
  id: string;
  provider_id: string;
  payment_id: string;
  gross_amount: number;
  platform_fee: number;
  net_amount: number;
  status: "queued" | "processing" | "paid" | "failed" | "cancelled";
  payout_method: string | null;
  payout_reference: string | null;
  notes: string | null;
  paid_at: string | null;
  created_at: string;
  provider?: { full_name: string; phone_number: string; provider_type: string } | null;
  payment?: { reference: string; method: string; amount: number; purpose: string; status: string } | null;
}

const STATUS_TABS: Array<{ value: PayoutRow["status"] | "all"; label: string }> = [
  { value: "queued", label: "Queued" },
  { value: "processing", label: "Processing" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "all", label: "All" },
];

const statusBadgeVariant = (s: string) =>
  s === "paid" ? "default"
  : s === "queued" ? "secondary"
  : s === "processing" ? "outline"
  : "destructive";

const ngn = (n: number) => `₦${Number(n).toLocaleString()}`;

export const AdminPayouts = () => {
  const [rows, setRows] = useState<PayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<string>("queued");
  const [feePercent, setFeePercent] = useState<number>(10);
  const [editingFee, setEditingFee] = useState(false);
  const [feeDraft, setFeeDraft] = useState("10");
  const [acting, setActing] = useState<string | null>(null);

  const [settleRow, setSettleRow] = useState<PayoutRow | null>(null);
  const [settleMethod, setSettleMethod] = useState("bank_transfer");
  const [settleRef, setSettleRef] = useState("");
  const [settleNotes, setSettleNotes] = useState("");

  const load = async () => {
    setLoading(true);
    const [{ data: payouts }, { data: settings }] = await Promise.all([
      supabase
        .from("provider_payouts")
        .select(`
          id, provider_id, payment_id, gross_amount, platform_fee, net_amount,
          status, payout_method, payout_reference, notes, paid_at, created_at,
          provider:providers!provider_payouts_provider_id_fkey(full_name, phone_number, provider_type),
          payment:payments!provider_payouts_payment_id_fkey(reference, method, amount, purpose, status)
        `)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("platform_settings").select("platform_fee_percent").maybeSingle(),
    ]);
    // Fallback queries if FK alias fails (no FKs declared in schema)
    let final = payouts as unknown as PayoutRow[] | null;
    if (!final) {
      const { data: simple } = await supabase
        .from("provider_payouts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      final = (simple || []) as unknown as PayoutRow[];
      if (final.length) {
        const providerIds = [...new Set(final.map((r) => r.provider_id))];
        const paymentIds = [...new Set(final.map((r) => r.payment_id))];
        const { data: provs } = await supabase
          .from("providers")
          .select("id, full_name, phone_number, provider_type")
          .in("id", providerIds);
        const { data: pays } = await supabase
          .from("payments")
          .select("id, reference, method, amount, purpose, status")
          .in("id", paymentIds);
        const provMap = new Map((provs || []).map((p: any) => [p.id, p]));
        const payMap = new Map((pays || []).map((p: any) => [p.id, p]));
        final = final.map((r) => ({
          ...r,
          provider: provMap.get(r.provider_id) ?? null,
          payment: payMap.get(r.payment_id) ?? null,
        }));
      }
    }
    setRows(final ?? []);
    if (settings?.platform_fee_percent != null) {
      setFeePercent(Number(settings.platform_fee_percent));
      setFeeDraft(String(settings.platform_fee_percent));
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = tab === "all" ? rows : rows.filter((r) => r.status === tab);

  const totals = rows.reduce(
    (acc, r) => {
      if (r.status === "queued" || r.status === "processing") {
        acc.pending += Number(r.net_amount);
        acc.fees += Number(r.platform_fee);
        acc.count += 1;
      }
      if (r.status === "paid") acc.paid += Number(r.net_amount);
      return acc;
    },
    { pending: 0, fees: 0, paid: 0, count: 0 },
  );

  const saveFee = async () => {
    const val = Number(feeDraft);
    if (Number.isNaN(val) || val < 0 || val > 50) {
      toast({ title: "Invalid fee", description: "Enter a value between 0 and 50.", variant: "destructive" });
      return;
    }
    const { error } = await supabase
      .from("platform_settings")
      .update({ platform_fee_percent: val })
      .eq("id", 1);
    if (error) {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
      return;
    }
    setFeePercent(val);
    setEditingFee(false);
    toast({ title: "Platform fee updated", description: `New fee: ${val}%` });
  };

  const recalcFee = async (row: PayoutRow) => {
    setActing(row.id);
    const fee = +(Number(row.gross_amount) * feePercent / 100).toFixed(2);
    const net = +(Number(row.gross_amount) - fee).toFixed(2);
    const { error } = await supabase
      .from("provider_payouts")
      .update({ platform_fee: fee, net_amount: net })
      .eq("id", row.id);
    setActing(null);
    if (error) {
      toast({ title: "Recalculation failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Fee recalculated", description: `Net to provider: ${ngn(net)}` });
    load();
  };

  const setStatus = async (row: PayoutRow, status: PayoutRow["status"]) => {
    setActing(row.id);
    const patch: Record<string, unknown> = { status };
    if (status === "paid") patch.paid_at = new Date().toISOString();
    const { error } = await supabase.from("provider_payouts").update(patch).eq("id", row.id);
    setActing(null);
    if (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Status updated", description: `Payout marked ${status}.` });
    load();
  };

  const settle = async () => {
    if (!settleRow) return;
    setActing(settleRow.id);
    const { error } = await supabase
      .from("provider_payouts")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        payout_method: settleMethod,
        payout_reference: settleRef || null,
        notes: settleNotes || null,
      })
      .eq("id", settleRow.id);
    setActing(null);
    if (error) {
      toast({ title: "Settlement failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Settlement recorded", description: `${settleRow.provider?.full_name ?? "Provider"} paid ${ngn(Number(settleRow.net_amount))}.` });
    setSettleRow(null);
    setSettleRef("");
    setSettleNotes("");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Pending payouts</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{ngn(totals.pending)}</p>
            <p className="text-xs text-muted-foreground mt-1">{totals.count} settlements awaiting</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Platform fees (pending)</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{ngn(totals.fees)}</p>
            <p className="text-xs text-muted-foreground mt-1">Held in imisi Health</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total paid out</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{ngn(totals.paid)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Platform fee %</CardTitle></CardHeader>
          <CardContent>
            {editingFee ? (
              <div className="flex gap-2">
                <Input type="number" value={feeDraft} onChange={(e) => setFeeDraft(e.target.value)} className="h-9" />
                <Button size="sm" onClick={saveFee}>Save</Button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold">{feePercent}%</p>
                <Button variant="ghost" size="sm" onClick={() => setEditingFee(true)}>Edit</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Provider payouts</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Card and bank transfers held by imisi Health are settled here. Wallet payments settle directly.</p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-1 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid grid-cols-5 w-full mb-4">
              {STATUS_TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label} ({t.value === "all" ? rows.length : rows.filter((r) => r.status === t.value).length})
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={tab} className="space-y-3">
              {loading ? (
                <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : filtered.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No payouts in this state.</p>
              ) : (
                filtered.map((r) => (
                  <div key={r.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{r.provider?.full_name ?? "Unknown provider"}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {r.provider?.provider_type?.replace(/_/g, " ")} · {r.provider?.phone_number ?? "—"}
                        </p>
                      </div>
                      <Badge variant={statusBadgeVariant(r.status)} className="capitalize">{r.status}</Badge>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Gross</p>
                        <p className="font-medium">{ngn(Number(r.gross_amount))}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Platform fee</p>
                        <p className="font-medium">{ngn(Number(r.platform_fee))}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Net to provider</p>
                        <p className="font-semibold text-primary">{ngn(Number(r.net_amount))}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Source</p>
                        <p className="font-medium capitalize">
                          {r.payment?.method ?? "—"}
                          {r.payment?.reference && (
                            <span className="block font-mono text-[10px] text-muted-foreground">{r.payment.reference}</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {(r.payout_reference || r.notes || r.paid_at) && (
                      <div className="text-xs text-muted-foreground border-t pt-2 space-y-0.5">
                        {r.paid_at && <p>Paid {new Date(r.paid_at).toLocaleString()}</p>}
                        {r.payout_method && <p>Method: <span className="capitalize">{r.payout_method.replace(/_/g, " ")}</span></p>}
                        {r.payout_reference && <p>Ref: <span className="font-mono">{r.payout_reference}</span></p>}
                        {r.notes && <p>Notes: {r.notes}</p>}
                      </div>
                    )}

                    {r.status !== "paid" && r.status !== "cancelled" && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setSettleRow(r);
                            setSettleMethod("bank_transfer");
                            setSettleRef("");
                            setSettleNotes("");
                          }}
                          disabled={acting === r.id}
                        >
                          <BanknoteArrowUp className="w-4 h-4 mr-1" />
                          Mark settled
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => recalcFee(r)} disabled={acting === r.id}>
                          Recalculate fee ({feePercent}%)
                        </Button>
                        {r.status === "queued" && (
                          <Button size="sm" variant="ghost" onClick={() => setStatus(r, "processing")} disabled={acting === r.id}>
                            Mark processing
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setStatus(r, "failed")} disabled={acting === r.id}>
                          Mark failed
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={!!settleRow} onOpenChange={(o) => !o && setSettleRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Settle payout</DialogTitle>
          </DialogHeader>
          {settleRow && (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg bg-muted/40 p-3 space-y-1">
                <p><span className="text-muted-foreground">Provider:</span> {settleRow.provider?.full_name}</p>
                <p><span className="text-muted-foreground">Net to pay:</span> <span className="font-semibold">{ngn(Number(settleRow.net_amount))}</span></p>
                <p className="text-xs text-muted-foreground">Pay this amount to the provider then record the details below.</p>
              </div>
              <div className="space-y-1.5">
                <Label>Payout method</Label>
                <select
                  value={settleMethod}
                  onChange={(e) => setSettleMethod(e.target.value)}
                  className="w-full h-10 rounded-md border bg-background px-3"
                >
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="imisipay_wallet">imisiPay wallet</option>
                  <option value="cash">Cash</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Reference / transaction ID</Label>
                <Input value={settleRef} onChange={(e) => setSettleRef(e.target.value)} placeholder="e.g. NIP/240507/1234" />
              </div>
              <div className="space-y-1.5">
                <Label>Notes (optional)</Label>
                <Input value={settleNotes} onChange={(e) => setSettleNotes(e.target.value)} placeholder="Internal note" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettleRow(null)}>Cancel</Button>
            <Button onClick={settle} disabled={acting === settleRow?.id}>
              {acting === settleRow?.id ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <BanknoteArrowUp className="w-4 h-4 mr-1" />}
              Confirm settlement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPayouts;
