import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  ArrowLeft, CheckCircle, XCircle, Clock, FileText, User, Phone, MapPin,
  CreditCard, ExternalLink, Eye, EyeOff, ScrollText, Loader2, ShieldAlert, Key, Banknote, HeartPulse,
} from "lucide-react";
import { AdminUserManagement } from "@/components/admin/AdminUserManagement";
import AdminApiPartners from "@/components/admin/AdminApiPartners";
import AdminPayouts from "@/components/admin/AdminPayouts";
import AdminConfamEnrollments from "@/components/admin/AdminConfamEnrollments";


interface Provider {
  id: string;
  user_id: string;
  full_name: string;
  address: string;
  phone_number: string;
  nin: string;
  provider_type: string;
  verification_status: string;
  verification_notes: string | null;
  license_url: string | null;
  created_at: string;
  updated_at: string;
}

interface AuditLogEntry {
  id: string;
  patient_id: string;
  provider_id: string;
  provider_name: string;
  changes: Record<string, { old: unknown; new: unknown }>;
  created_at: string;
}

interface ProviderStatusResponse {
  ok: boolean;
  message?: string;
  error?: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(true);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [isLoadingProviders, setIsLoadingProviders] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [revealedNins, setRevealedNins] = useState<Set<string>>(new Set());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [isLoadingAudit, setIsLoadingAudit] = useState(false);
  const [activeTab, setActiveTab] = useState("pending");
  const maskNin = (nin: string) => {
    if (nin.length <= 4) return nin;
    return '*'.repeat(nin.length - 4) + nin.slice(-4);
  };

  const toggleNinReveal = (providerId: string) => {
    setRevealedNins(prev => {
      const newSet = new Set(prev);
      if (newSet.has(providerId)) {
        newSet.delete(providerId);
      } else {
        newSet.add(providerId);
      }
      return newSet;
    });
  };

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!user) {
        setIsCheckingAdmin(false);
        return;
      }

      const [adminRes, superRes] = await Promise.all([
        supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' as any }),
        supabase.rpc('has_role', { _user_id: user.id, _role: 'super_admin' as any }),
      ]);

      const hasAdmin = adminRes.data === true;
      const hasSuperAdmin = superRes.data === true;
      setIsAdmin(hasAdmin || hasSuperAdmin);
      setIsSuperAdmin(hasSuperAdmin);
      setIsCheckingAdmin(false);
    };

    if (!authLoading) {
      checkAdminStatus();
    }
  }, [user, authLoading]);

  useEffect(() => {
    const fetchProviders = async () => {
      if (!isAdmin) return;

      setIsLoadingProviders(true);
      const { data, error } = await supabase
        .from('providers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Error fetching providers:", error);
        toast({
          title: "Error",
          description: "Failed to load provider applications",
          variant: "destructive",
        });
      } else {
        setProviders(data || []);
      }
      setIsLoadingProviders(false);
    };

    if (isAdmin) {
      fetchProviders();
    }
  }, [isAdmin]);

  useEffect(() => {
    const fetchAuditLogs = async () => {
      if (!isAdmin || activeTab !== "audit") return;
      setIsLoadingAudit(true);
      const { data, error } = await supabase
        .from("health_data_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) {
        console.error("Error fetching audit logs:", error);
      } else {
        setAuditLogs((data as AuditLogEntry[]) || []);
      }
      setIsLoadingAudit(false);
    };
    fetchAuditLogs();
  }, [isAdmin, activeTab]);

  const handleStatusChange = async () => {
    if (!selectedProvider || !actionType) return;

    setIsSubmitting(true);
    const newStatus = actionType === "approve" ? "approved" : "rejected";

    try {
      // Call edge function to update status and send email
      const { data, error } = await supabase.functions.invoke<ProviderStatusResponse>('update-provider-status', {
        body: {
          providerId: selectedProvider.id,
          newStatus,
          notes: notes.trim() || null
        }
      });

      if (error) throw error;
      if (!data?.ok) {
        throw new Error(data?.error || "Failed to update provider status");
      }

      // Update local state
      setProviders(prev => prev.map(p => 
        p.id === selectedProvider.id 
          ? { ...p, verification_status: newStatus, verification_notes: notes.trim() || null }
          : p
      ));

      toast({
        title: "Status Updated",
        description: data.message || `Provider has been ${newStatus}. Email notification sent.`,
      });

      setSelectedProvider(null);
      setActionType(null);
      setNotes("");
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update provider status",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  const filterProviders = (status: string) => {
    if (status === "all") return providers;
    return providers.filter(p => p.verification_status === status);
  };

  if (authLoading || isCheckingAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Please sign in to access this page.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/provider-auth")} className="w-full">
              Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>You don't have permission to access this page.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/")} className="w-full">
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="outline" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground">Review and manage provider applications</p>
          </div>
        </div>

        <Tabs defaultValue="pending" className="w-full" onValueChange={setActiveTab}>
          <TabsList className={`grid w-full mb-6 ${isSuperAdmin ? 'grid-cols-9' : 'grid-cols-7'}`}>
            <TabsTrigger value="all">All ({providers.length})</TabsTrigger>
            <TabsTrigger value="pending">Pending ({filterProviders("pending").length})</TabsTrigger>
            <TabsTrigger value="approved">Approved ({filterProviders("approved").length})</TabsTrigger>
            <TabsTrigger value="rejected">Rejected ({filterProviders("rejected").length})</TabsTrigger>
            <TabsTrigger value="payouts" className="gap-1"><Banknote className="w-3 h-3" /> Payouts</TabsTrigger>
            <TabsTrigger value="audit" className="gap-1"><ScrollText className="w-3 h-3" /> Audit</TabsTrigger>
            <TabsTrigger value="api" className="gap-1"><Key className="w-3 h-3" /> API</TabsTrigger>
            {isSuperAdmin && (
              <TabsTrigger value="confam" className="gap-1"><HeartPulse className="w-3 h-3" /> Confam</TabsTrigger>
            )}
            {isSuperAdmin && (
              <TabsTrigger value="admins" className="gap-1"><ShieldAlert className="w-3 h-3" /> Admins</TabsTrigger>
            )}

          </TabsList>

          {["all", "pending", "approved", "rejected"].map((tab) => (
            <TabsContent key={tab} value={tab}>
              {isLoadingProviders ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : filterProviders(tab).length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No provider applications found.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {filterProviders(tab).map((provider) => (
                    <Card key={provider.id}>
                      <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                          <div className="space-y-3">
                            <div className="flex items-center gap-3">
                              <h3 className="text-lg font-semibold">{provider.full_name}</h3>
                              {getStatusBadge(provider.verification_status)}
                              <Badge variant="outline" className="capitalize">{provider.provider_type}</Badge>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
                              <div className="flex items-center gap-2">
                                <Phone className="h-4 w-4" />
                                {provider.phone_number}
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                {provider.address}
                              </div>
                              <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4" />
                                NIN: {revealedNins.has(provider.id) ? provider.nin : maskNin(provider.nin)}
                                <button
                                  onClick={() => toggleNinReveal(provider.id)}
                                  className="ml-1 p-1 hover:bg-muted rounded transition-colors"
                                  title={revealedNins.has(provider.id) ? "Hide NIN" : "Reveal NIN"}
                                >
                                  {revealedNins.has(provider.id) ? (
                                    <EyeOff className="h-3 w-3" />
                                  ) : (
                                    <Eye className="h-3 w-3" />
                                  )}
                                </button>
                              </div>
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                Applied: {new Date(provider.created_at).toLocaleDateString()}
                              </div>
                            </div>

                            {provider.verification_notes && (
                              <p className="text-sm text-muted-foreground bg-muted p-2 rounded">
                                <strong>Notes:</strong> {provider.verification_notes}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            {provider.license_url && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.open(provider.license_url!, '_blank')}
                              >
                                <FileText className="h-4 w-4 mr-2" />
                                View License
                                <ExternalLink className="h-3 w-3 ml-1" />
                              </Button>
                            )}
                            
                            {provider.verification_status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedProvider(provider);
                                    setActionType("approve");
                                  }}
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Approve
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedProvider(provider);
                                    setActionType("reject");
                                  }}
                                >
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Reject
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          ))}

          {/* Audit Log Tab */}
          <TabsContent value="audit">
            {isLoadingAudit ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : auditLogs.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <ScrollText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No health data changes have been recorded yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {auditLogs.map((log) => (
                  <Card key={log.id}>
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-xs font-mono">{log.provider_name}</Badge>
                            <span className="text-xs text-muted-foreground">updated patient health record</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Patient ID: <span className="font-mono">{log.patient_id.slice(0, 8)}…</span>
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString("en-NG", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>

                      {/* Changes detail */}
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {Object.entries(log.changes).map(([field, change]) => (
                          <div key={field} className="flex items-start gap-2 p-2 rounded bg-muted/50 text-xs">
                            <span className="font-medium text-foreground capitalize whitespace-nowrap">
                              {field.replace(/_/g, " ")}:
                            </span>
                            <span className="text-muted-foreground">
                              <span className="line-through">{String(change.old ?? "—")}</span>
                              {" → "}
                              <span className="text-foreground font-medium">{String(change.new ?? "—")}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          {/* Payouts Tab */}
          <TabsContent value="payouts">
            <AdminPayouts />
          </TabsContent>
          {/* API Partners Tab */}
          <TabsContent value="api">
            <AdminApiPartners />
          </TabsContent>
          {/* Confam Health enrollments (super_admin only) */}
          {isSuperAdmin && (
            <TabsContent value="confam">
              <AdminConfamEnrollments />
            </TabsContent>
          )}
          {/* Admin Management Tab (super_admin only) */}

          {isSuperAdmin && (
            <TabsContent value="admins">
              <AdminUserManagement />
            </TabsContent>
          )}
        </Tabs>
      </div>

      <Dialog open={!!selectedProvider && !!actionType} onOpenChange={() => {
        setSelectedProvider(null);
        setActionType(null);
        setNotes("");
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "approve" ? "Approve" : "Reject"} Provider Application
            </DialogTitle>
            <DialogDescription>
              {actionType === "approve" 
                ? `Approve ${selectedProvider?.full_name}'s application. They will be notified via email.`
                : `Reject ${selectedProvider?.full_name}'s application. They will be notified via email.`
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <label className="text-sm font-medium mb-2 block">
              Notes (optional)
            </label>
            <Textarea
              placeholder={actionType === "reject" ? "Please provide a reason for rejection..." : "Add any notes..."}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedProvider(null);
                setActionType(null);
                setNotes("");
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant={actionType === "reject" ? "destructive" : "default"}
              onClick={handleStatusChange}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Processing..." : actionType === "approve" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
