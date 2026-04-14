import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import {
  Plus, Copy, Check, Eye, EyeOff, Loader2, ToggleLeft, ToggleRight,
  BarChart3, Key, Building2, Mail, Clock, Webhook, Save,
} from "lucide-react";

interface ApiPartner {
  id: string;
  company_name: string;
  contact_email: string;
  api_key: string;
  is_active: boolean;
  rate_limit_per_minute: number;
  allowed_endpoints: string[];
  webhook_url: string | null;
  webhook_secret: string;
  created_at: string;
}

interface UsageStats {
  total_requests: number;
  success_count: number;
  error_count: number;
  avg_response_ms: number;
  last_request_at: string | null;
}

const AdminApiPartners = () => {
  const [partners, setPartners] = useState<ApiPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRateLimit, setNewRateLimit] = useState("60");
  const [creating, setCreating] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [usageMap, setUsageMap] = useState<Record<string, UsageStats>>({});
  const [loadingUsage, setLoadingUsage] = useState<string | null>(null);
  const [editingWebhook, setEditingWebhook] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("api_partners" as any)
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "Error", description: "Failed to load API partners", variant: "destructive" });
    } else {
      setPartners((data as any[]) || []);
    }
    setLoading(false);
  };

  const createPartner = async () => {
    if (!newName.trim() || !newEmail.trim()) return;
    setCreating(true);
    const { data, error } = await supabase
      .from("api_partners" as any)
      .insert({ company_name: newName.trim(), contact_email: newEmail.trim(), rate_limit_per_minute: parseInt(newRateLimit) || 60 })
      .select()
      .single();
    if (error) {
      toast({ title: "Error", description: "Failed to create partner", variant: "destructive" });
    } else {
      setPartners((prev) => [(data as any), ...prev]);
      toast({ title: "Partner Created", description: `API key generated for ${newName}` });
      setShowCreate(false);
      setNewName("");
      setNewEmail("");
      setNewRateLimit("60");
    }
    setCreating(false);
  };

  const toggleActive = async (partner: ApiPartner) => {
    const { error } = await supabase
      .from("api_partners" as any)
      .update({ is_active: !partner.is_active })
      .eq("id", partner.id);
    if (error) {
      toast({ title: "Error", description: "Failed to update partner", variant: "destructive" });
    } else {
      setPartners((prev) => prev.map((p) => p.id === partner.id ? { ...p, is_active: !p.is_active } : p));
      toast({ title: partner.is_active ? "Partner Deactivated" : "Partner Activated" });
    }
  };

  const saveWebhookUrl = async (partner: ApiPartner) => {
    const url = webhookUrl.trim() || null;
    const { error } = await supabase
      .from("api_partners" as any)
      .update({ webhook_url: url })
      .eq("id", partner.id);
    if (error) {
      toast({ title: "Error", description: "Failed to save webhook URL", variant: "destructive" });
    } else {
      setPartners((prev) => prev.map((p) => p.id === partner.id ? { ...p, webhook_url: url } : p));
      toast({ title: "Webhook Updated", description: url ? "Webhook URL saved" : "Webhook disabled" });
      setEditingWebhook(null);
    }
  };

  const copyKey = (id: string, key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const fetchUsage = async (partnerId: string) => {
    if (usageMap[partnerId]) return;
    setLoadingUsage(partnerId);
    const { data, error } = await supabase
      .from("api_usage_logs" as any)
      .select("response_status, response_time_ms, created_at")
      .eq("partner_id", partnerId)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (!error && data) {
      const logs = data as any[];
      const stats: UsageStats = {
        total_requests: logs.length,
        success_count: logs.filter((l) => l.response_status >= 200 && l.response_status < 300).length,
        error_count: logs.filter((l) => l.response_status >= 400).length,
        avg_response_ms: logs.length ? Math.round(logs.reduce((s, l) => s + (l.response_time_ms || 0), 0) / logs.length) : 0,
        last_request_at: logs.length ? logs[0].created_at : null,
      };
      setUsageMap((prev) => ({ ...prev, [partnerId]: stats }));
    }
    setLoadingUsage(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{partners.length} API partner{partners.length !== 1 ? "s" : ""}</p>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add Partner
        </Button>
      </div>

      {partners.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Key className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No API partners yet. Add one to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {partners.map((partner) => (
            <Card key={partner.id} className={!partner.is_active ? "opacity-60" : ""}>
              <CardContent className="p-5">
                <div className="flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <h3 className="font-semibold text-foreground">{partner.company_name}</h3>
                        <Badge className={partner.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                          {partner.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="h-3 w-3" /> {partner.contact_email}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" /> Created {new Date(partner.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleActive(partner)}
                      className="gap-1"
                    >
                      {partner.is_active ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                      {partner.is_active ? "Deactivate" : "Activate"}
                    </Button>
                  </div>

                  {/* API Key */}
                  <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3">
                    <Key className="h-4 w-4 text-muted-foreground shrink-0" />
                    <code className="text-xs font-mono flex-1 overflow-hidden text-ellipsis">
                      {revealedKeys.has(partner.id) ? partner.api_key : "••••••••••••••••••••••••••••••••"}
                    </code>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setRevealedKeys((prev) => {
                      const s = new Set(prev);
                      s.has(partner.id) ? s.delete(partner.id) : s.add(partner.id);
                      return s;
                    })}>
                      {revealedKeys.has(partner.id) ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyKey(partner.id, partner.api_key)}>
                      {copiedId === partner.id ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>

                  {/* Meta */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="outline">Rate: {partner.rate_limit_per_minute}/min</Badge>
                    {partner.allowed_endpoints.map((ep) => (
                      <Badge key={ep} variant="outline" className="capitalize">{ep}</Badge>
                    ))}
                  </div>

                  {/* Webhook URL */}
                  <div className="bg-muted/30 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                      <Webhook className="h-3.5 w-3.5" /> Webhook
                      {partner.webhook_url ? (
                        <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">Configured</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">Not set</Badge>
                      )}
                    </div>
                    {editingWebhook === partner.id ? (
                      <div className="flex gap-2">
                        <Input
                          value={webhookUrl}
                          onChange={(e) => setWebhookUrl(e.target.value)}
                          placeholder="https://your-app.com/webhook"
                          className="text-xs h-8"
                        />
                        <Button size="sm" className="h-8 gap-1" onClick={() => saveWebhookUrl(partner)}>
                          <Save className="h-3 w-3" /> Save
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-muted-foreground flex-1 truncate font-mono">
                          {partner.webhook_url || "No webhook URL configured"}
                        </p>
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => {
                          setEditingWebhook(partner.id);
                          setWebhookUrl(partner.webhook_url || "");
                        }}>
                          Edit
                        </Button>
                      </div>
                    )}
                    {partner.webhook_secret && (
                      <div className="flex items-center gap-2">
                        <p className="text-[10px] text-muted-foreground">Secret:</p>
                        <code className="text-[10px] font-mono text-muted-foreground">
                          {revealedKeys.has(`wh-${partner.id}`) ? partner.webhook_secret : "••••••••••••••••"}
                        </code>
                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setRevealedKeys((prev) => {
                          const s = new Set(prev);
                          const key = `wh-${partner.id}`;
                          s.has(key) ? s.delete(key) : s.add(key);
                          return s;
                        })}>
                          {revealedKeys.has(`wh-${partner.id}`) ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => copyKey(`wh-${partner.id}`, partner.webhook_secret)}>
                          {copiedId === `wh-${partner.id}` ? <Check className="h-2.5 w-2.5 text-green-500" /> : <Copy className="h-2.5 w-2.5" />}
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Usage Stats */}
                  {usageMap[partner.id] ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-1">
                      {[
                        { label: "Total Requests", value: usageMap[partner.id].total_requests },
                        { label: "Successful", value: usageMap[partner.id].success_count },
                        { label: "Errors", value: usageMap[partner.id].error_count },
                        { label: "Avg Response", value: `${usageMap[partner.id].avg_response_ms}ms` },
                      ].map((s) => (
                        <div key={s.label} className="bg-muted/30 rounded-lg p-2.5 text-center">
                          <p className="text-lg font-semibold text-foreground">{s.value}</p>
                          <p className="text-[10px] text-muted-foreground">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Button variant="outline" size="sm" className="w-fit gap-1" onClick={() => fetchUsage(partner.id)} disabled={loadingUsage === partner.id}>
                      {loadingUsage === partner.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <BarChart3 className="h-3 w-3" />}
                      View Usage
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add API Partner</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Company Name</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. MedConnect Nigeria" />
            </div>
            <div>
              <Label>Contact Email</Label>
              <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="partner@company.com" />
            </div>
            <div>
              <Label>Rate Limit (requests/minute)</Label>
              <Input type="number" value={newRateLimit} onChange={(e) => setNewRateLimit(e.target.value)} min="1" max="1000" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={createPartner} disabled={creating || !newName.trim() || !newEmail.trim()}>
              {creating ? "Creating..." : "Create & Generate Key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminApiPartners;
