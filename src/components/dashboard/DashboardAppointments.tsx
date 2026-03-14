import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import BookAppointmentModal from "@/components/BookAppointmentModal";
import {
  Loader2, Calendar, Clock, User, MapPin, Phone, X,
  CheckCircle, AlertCircle, Plus,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "rescheduled" | "no_show";

interface Appointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  service_type: string | null;
  patient_notes: string | null;
  provider_notes: string | null;
  created_at: string;
  provider: {
    id: string;
    full_name: string;
    provider_type: string;
    address: string;
    phone_number: string;
  };
}

interface Provider {
  id: string;
  full_name: string;
  provider_type: string;
  address: string;
  phone_number: string;
}

const statusConfig: Record<AppointmentStatus, { label: string; className: string; icon: any }> = {
  pending: { label: "Pending", className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", icon: Clock },
  confirmed: { label: "Confirmed", className: "bg-green-500/10 text-green-600 border-green-500/20", icon: CheckCircle },
  completed: { label: "Completed", className: "bg-blue-500/10 text-blue-600 border-blue-500/20", icon: CheckCircle },
  cancelled: { label: "Cancelled", className: "bg-red-500/10 text-red-600 border-red-500/20", icon: X },
  rescheduled: { label: "Rescheduled", className: "bg-orange-500/10 text-orange-600 border-orange-500/20", icon: Calendar },
  no_show: { label: "No Show", className: "bg-gray-500/10 text-gray-600 border-gray-500/20", icon: AlertCircle },
};

const DashboardAppointments = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider | undefined>();

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setIsLoading(true);

      const { data: patientData } = await supabase
        .from("patients")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!patientData) {
        setIsLoading(false);
        return;
      }

      setPatientId(patientData.id);

      const { data: appointmentsData } = await supabase
        .from("appointments")
        .select(`id, appointment_date, appointment_time, status, service_type, patient_notes, provider_notes, created_at, provider:providers(id, full_name, provider_type, address, phone_number)`)
        .eq("patient_id", patientData.id)
        .order("appointment_date", { ascending: false });

      if (appointmentsData) {
        setAppointments(appointmentsData as unknown as Appointment[]);
      }

      const { data: providersData } = await supabase
        .from("providers")
        .select("id, full_name, provider_type, address, phone_number")
        .eq("verification_status", "approved")
        .order("full_name");

      if (providersData) setProviders(providersData);
      setIsLoading(false);
    };
    fetchData();
  }, [user]);

  const handleCancel = async () => {
    if (!cancellingId) return;
    try {
      const { error } = await supabase.from("appointments").update({ status: "cancelled" }).eq("id", cancellingId);
      if (error) throw error;
      setAppointments((prev) => prev.map((a) => a.id === cancellingId ? { ...a, status: "cancelled" as AppointmentStatus } : a));
      toast({ title: "Appointment Cancelled" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setCancellingId(null);
      setShowCancelDialog(false);
    }
  };

  const upcoming = appointments.filter(
    (a) => ["pending", "confirmed", "rescheduled"].includes(a.status) && new Date(a.appointment_date) >= new Date(new Date().toDateString())
  );
  const past = appointments.filter((a) => !upcoming.includes(a));

  if (isLoading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Appointments</h1>
          <p className="text-muted-foreground mt-1">Manage your healthcare appointments</p>
        </div>
        <Button onClick={() => setShowBookingModal(true)} size="sm">
          <Plus className="w-4 h-4 mr-2" />
          Book
        </Button>
      </div>

      <Tabs defaultValue="upcoming" className="space-y-4">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-3">
          {upcoming.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center py-12 text-center">
                <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="font-semibold text-lg mb-2">No Upcoming Appointments</h3>
                <p className="text-muted-foreground mb-4">Book one with a healthcare provider.</p>
                <Button onClick={() => setShowBookingModal(true)}>
                  <Plus className="w-4 h-4 mr-2" />Book Appointment
                </Button>
              </CardContent>
            </Card>
          ) : (
            upcoming.map((apt) => {
              const s = statusConfig[apt.status];
              const Icon = s.icon;
              return (
                <Card key={apt.id}>
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-sm">{apt.provider?.full_name}</h3>
                            <Badge className={s.className}><Icon className="w-3 h-3 mr-1" />{s.label}</Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1">
                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{format(new Date(apt.appointment_date), "PPP")}</span>
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{apt.appointment_time}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button variant="outline" size="sm" asChild>
                          <a href={`tel:${apt.provider?.phone_number}`}><Phone className="w-3 h-3 mr-1" />Call</a>
                        </Button>
                        {apt.status !== "cancelled" && (
                          <Button variant="outline" size="sm" onClick={() => { setCancellingId(apt.id); setShowCancelDialog(true); }} className="text-destructive hover:text-destructive">
                            <X className="w-3 h-3 mr-1" />Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-3">
          {past.length === 0 ? (
            <Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">No past appointments yet.</p></CardContent></Card>
          ) : (
            past.map((apt) => {
              const s = statusConfig[apt.status];
              const Icon = s.icon;
              return (
                <Card key={apt.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <User className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-sm">{apt.provider?.full_name}</h3>
                          <Badge className={s.className}><Icon className="w-3 h-3 mr-1" />{s.label}</Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{format(new Date(apt.appointment_date), "PPP")}</span>
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{apt.appointment_time}</span>
                        </div>
                        {apt.provider_notes && (
                          <p className="text-xs mt-2 p-2 bg-muted rounded"><span className="font-medium">Provider Note:</span> {apt.provider_notes}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Appointment?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Cancel Appointment</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BookAppointmentModal
        isOpen={showBookingModal}
        onClose={() => { setShowBookingModal(false); setSelectedProvider(undefined); }}
        provider={selectedProvider}
        onSuccess={() => window.location.reload()}
      />

      {showBookingModal && !selectedProvider && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-lg max-h-[80vh] overflow-hidden">
            <CardContent className="p-4">
              <h3 className="font-semibold text-lg mb-3">Select a Provider</h3>
              <div className="overflow-y-auto max-h-[60vh] space-y-2">
                {providers.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No verified providers available.</p>
                ) : (
                  providers.map((p) => (
                    <button key={p.id} onClick={() => setSelectedProvider(p)} className="w-full p-3 text-left border rounded-lg hover:bg-muted transition-colors">
                      <h4 className="font-semibold text-sm">{p.full_name}</h4>
                      <p className="text-xs text-muted-foreground">{p.provider_type.charAt(0).toUpperCase() + p.provider_type.slice(1)} · {p.address}</p>
                    </button>
                  ))
                )}
              </div>
              <Button variant="outline" onClick={() => setShowBookingModal(false)} className="w-full mt-3">Cancel</Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DashboardAppointments;
