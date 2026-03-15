import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Plus, Edit2, Trash2, Clock, DollarSign, CheckCircle,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Service {
  id: string;
  service_name: string;
  description: string | null;
  price: number;
  currency: string;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
}

interface ProviderServicesProps {
  providerId: string;
}

const ProviderServices = ({ providerId }: ProviderServicesProps) => {
  const { toast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formDuration, setFormDuration] = useState("30");

  const fetchServices = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("provider_services" as any)
      .select("*")
      .eq("provider_id", providerId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching services:", error);
    } else {
      setServices((data as any[]) || []);
    }
    setIsLoading(false);
  };

  useEffect(() => { fetchServices(); }, [providerId]);

  const resetForm = () => {
    setFormName("");
    setFormDescription("");
    setFormPrice("");
    setFormDuration("30");
    setEditingService(null);
    setShowForm(false);
  };

  const openEdit = (service: Service) => {
    setEditingService(service);
    setFormName(service.service_name);
    setFormDescription(service.description || "");
    setFormPrice(service.price.toString());
    setFormDuration(service.duration_minutes.toString());
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!formName.trim()) {
      toast({ title: "Service name is required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const serviceData = {
        provider_id: providerId,
        service_name: formName.trim(),
        description: formDescription.trim() || null,
        price: parseFloat(formPrice) || 0,
        duration_minutes: parseInt(formDuration) || 30,
        updated_at: new Date().toISOString(),
      };

      if (editingService) {
        const { error } = await supabase
          .from("provider_services" as any)
          .update(serviceData)
          .eq("id", editingService.id);
        if (error) throw error;
        toast({ title: "Service updated" });
      } else {
        const { error } = await supabase
          .from("provider_services" as any)
          .insert(serviceData);
        if (error) throw error;
        toast({ title: "Service added" });
      }
      resetForm();
      fetchServices();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (service: Service) => {
    const { error } = await supabase
      .from("provider_services" as any)
      .update({ is_active: !service.is_active, updated_at: new Date().toISOString() })
      .eq("id", service.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setServices((prev) =>
        prev.map((s) => s.id === service.id ? { ...s, is_active: !s.is_active } : s)
      );
      toast({ title: service.is_active ? "Service deactivated" : "Service activated" });
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      const { error } = await supabase
        .from("provider_services" as any)
        .delete()
        .eq("id", deletingId);
      if (error) throw error;
      setServices((prev) => prev.filter((s) => s.id !== deletingId));
      toast({ title: "Service deleted" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setDeletingId(null);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(price);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Your Services</h1>
          <p className="text-muted-foreground mt-1">Manage the healthcare services you offer to patients</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }} size="sm">
          <Plus className="w-4 h-4 mr-2" />Add Service
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{services.length}</p>
            <p className="text-xs text-muted-foreground">Total Services</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{services.filter(s => s.is_active).length}</p>
            <p className="text-xs text-muted-foreground">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-muted-foreground">{services.filter(s => !s.is_active).length}</p>
            <p className="text-xs text-muted-foreground">Inactive</p>
          </CardContent>
        </Card>
      </div>

      {/* Services List */}
      {services.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Plus className="w-12 h-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Services Yet</h3>
            <p className="text-muted-foreground mb-4">Add the healthcare services you offer so patients can find and book them.</p>
            <Button onClick={() => { resetForm(); setShowForm(true); }}>
              <Plus className="w-4 h-4 mr-2" />Add Your First Service
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((service) => (
            <Card key={service.id} className={!service.is_active ? "opacity-60" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm truncate">{service.service_name}</h3>
                      {service.is_active ? (
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-[10px]">Active</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">Inactive</Badge>
                      )}
                    </div>
                    {service.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{service.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <Switch checked={service.is_active} onCheckedChange={() => toggleActive(service)} />
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-3 h-3" />{formatPrice(service.price)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />{service.duration_minutes} min
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(service)}>
                    <Edit2 className="w-3 h-3 mr-1" />Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDeletingId(service.id)} className="text-destructive hover:text-destructive">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => !open && resetForm()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingService ? "Edit Service" : "Add Service"}</DialogTitle>
            <DialogDescription>
              {editingService ? "Update your service details" : "Add a new service to your offering"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Service Name *</label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., General Consultation"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Description</label>
              <Textarea
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Brief description of the service..."
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Price (₦)</label>
                <Input
                  type="number"
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  placeholder="0"
                  min="0"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Duration (min)</label>
                <Input
                  type="number"
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  placeholder="30"
                  min="5"
                />
              </div>
            </div>
            <Button onClick={handleSubmit} disabled={saving} className="w-full">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editingService ? "Update Service" : "Add Service"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Service?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this service from your offerings.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProviderServices;
