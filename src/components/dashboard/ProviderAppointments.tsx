import { useState, useEffect } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Calendar, Clock, User, Phone, CheckCircle, XCircle,
  AlertCircle, MessageSquare, X, Eye,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";

type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "rescheduled" | "no_show";

interface ProviderAppointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  service_type: string | null;
  patient_notes: string | null;
  provider_notes: string | null;
  created_at: string;
  patient: {
    id: string;
    full_name: string;
    phone_number: string;
    address: string | null;
  };
}

const statusConfig: Record<AppointmentStatus, { label: string; className: string; icon: any }> = {
  pending: { label: "Pending", className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", icon: Clock },
  confirmed: { label: "Confirmed", className: "bg-green-500/10 text-green-600 border-green-500/20", icon: CheckCircle },
  completed: { label: "Completed", className: "bg-blue-500/10 text-blue-600 border-blue-500/20", icon: CheckCircle },
  cancelled: { label: "Cancelled", className: "bg-red-500/10 text-red-600 border-red-500/20", icon: X },
  rescheduled: { label: "Rescheduled", className: "bg-orange-500/10 text-orange-600 border-orange-500/20", icon: Calendar },
  no_show: { label: "No Show", className: "bg-gray-500/10 text-gray-600 border-gray-500/20", icon: AlertCircle },
};

interface ProviderAppointmentsProps {
  providerId: string;
}

const ProviderAppointments = ({ providerId }: ProviderAppointmentsProps) => {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<ProviderAppointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<ProviderAppointment | null>(null);
  const [providerNote, setProviderNote] = useState("");
  const [updating, setUpdating] = useState(false);

  const fetchAppointments = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("appointments")
      .select(`id, appointment_date, appointment_time, status, service_type, patient_notes, provider_notes, created_at, patient:patients(id, full_name, phone_number, address)`)
      .eq("provider_id", providerId)
      .order("appointment_date", { ascending: false });

    if (error) {
      console.error("Error fetching appointments:", error);
    } else {
      setAppointments((data as unknown as ProviderAppointment[]) || []);
    }
    setIsLoading(false);
  };

  useEffect(() => { fetchAppointments(); }, [providerId]);

  const updateStatus = async (appointmentId: string, newStatus: AppointmentStatus, note?: string) => {
    setUpdating(true);
    try {
      const updateData: any = { status: newStatus };
      if (note) updateData.provider_notes = note;

      const { error } = await supabase
        .from("appointments")
        .update(updateData)
        .eq("id", appointmentId);

      if (error) throw error;

      setAppointments((prev) =>
        prev.map((a) => a.id === appointmentId ? { ...a, status: newStatus, provider_notes: note || a.provider_notes } : a)
      );
      toast({ title: `Appointment ${newStatus}` });
      setSelectedAppointment(null);
      setProviderNote("");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setUpdating(false);
    }
  };

  const today = new Date(new Date().toDateString());
  const pending = appointments.filter((a) => a.status === "pending");
  const upcoming = appointments.filter(
    (a) => ["confirmed", "rescheduled"].includes(a.status) && new Date(a.appointment_date) >= today
  );
  const past = appointments.filter(
    (a) => ["completed", "cancelled", "no_show"].includes(a.status) ||
           (["confirmed", "rescheduled"].includes(a.status) && new Date(a.appointment_date) < today)
  );

  if (isLoading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const AppointmentCard = ({ apt, showActions = false }: { apt: ProviderAppointment; showActions?: boolean }) => {
    const s = statusConfig[apt.status];
    const Icon = s.icon;
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm">{apt.patient?.full_name || "Patient"}</h3>
                  <Badge className={s.className}><Icon className="w-3 h-3 mr-1" />{s.label}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{format(new Date(apt.appointment_date), "PPP")}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{apt.appointment_time}</span>
                  {apt.service_type && <span className="text-primary font-medium">{apt.service_type}</span>}
                </div>
                {apt.patient_notes && (
                  <p className="text-xs mt-2 p-2 bg-muted rounded"><span className="font-medium">Patient Note:</span> {apt.patient_notes}</p>
                )}
                {apt.provider_notes && (
                  <p className="text-xs mt-1 p-2 bg-primary/5 rounded"><span className="font-medium">Your Note:</span> {apt.provider_notes}</p>
                )}
              </div>
            </div>
            <div className="flex gap-2 shrink-0 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => { setSelectedAppointment(apt); setProviderNote(apt.provider_notes || ""); }}>
                <Eye className="w-3 h-3 mr-1" />Details
              </Button>
              {showActions && apt.status === "pending" && (
                <>
                  <Button size="sm" onClick={() => updateStatus(apt.id, "confirmed")} disabled={updating}>
                    <CheckCircle className="w-3 h-3 mr-1" />Confirm
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => updateStatus(apt.id, "cancelled")} disabled={updating}>
                    <XCircle className="w-3 h-3 mr-1" />Decline
                  </Button>
                </>
              )}
              {showActions && apt.status === "confirmed" && (
                <>
                  <Button size="sm" onClick={() => updateStatus(apt.id, "completed")} disabled={updating}>
                    <CheckCircle className="w-3 h-3 mr-1" />Complete
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => updateStatus(apt.id, "no_show")} disabled={updating}>
                    <AlertCircle className="w-3 h-3 mr-1" />No Show
                  </Button>
                </>
              )}
              <Button variant="outline" size="sm" asChild>
                <a href={`tel:${apt.patient?.phone_number}`}><Phone className="w-3 h-3 mr-1" />Call</a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Patient Appointments</h1>
        <p className="text-muted-foreground mt-1">Manage incoming requests and scheduled appointments</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-600">{pending.length}</p>
            <p className="text-xs text-muted-foreground">Pending Requests</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{upcoming.length}</p>
            <p className="text-xs text-muted-foreground">Upcoming</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{appointments.filter(a => a.status === "completed").length}</p>
            <p className="text-xs text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{appointments.length}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Requests {pending.length > 0 && <Badge className="ml-1.5 bg-yellow-500 text-white text-[10px] px-1.5 py-0">{pending.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">History ({past.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-3">
          {pending.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center py-12 text-center">
                <CheckCircle className="w-12 h-12 text-green-500/40 mb-4" />
                <h3 className="font-semibold text-lg mb-2">All Caught Up!</h3>
                <p className="text-muted-foreground">No pending appointment requests.</p>
              </CardContent>
            </Card>
          ) : (
            pending.map((apt) => <AppointmentCard key={apt.id} apt={apt} showActions />)
          )}
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-3">
          {upcoming.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center py-12 text-center">
                <Calendar className="w-12 h-12 text-muted-foreground/40 mb-4" />
                <h3 className="font-semibold text-lg mb-2">No Upcoming Appointments</h3>
                <p className="text-muted-foreground">Confirmed appointments will appear here.</p>
              </CardContent>
            </Card>
          ) : (
            upcoming.map((apt) => <AppointmentCard key={apt.id} apt={apt} showActions />)
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-3">
          {past.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No past appointments yet.</p>
              </CardContent>
            </Card>
          ) : (
            past.map((apt) => <AppointmentCard key={apt.id} apt={apt} />)
          )}
        </TabsContent>
      </Tabs>

      {/* Appointment Detail Dialog */}
      <Dialog open={!!selectedAppointment} onOpenChange={(open) => !open && setSelectedAppointment(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
            <DialogDescription>Review and manage this appointment</DialogDescription>
          </DialogHeader>
          {selectedAppointment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Patient</p>
                  <p className="font-medium">{selectedAppointment.patient?.full_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedAppointment.patient?.phone_number}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">{format(new Date(selectedAppointment.appointment_date), "PPP")}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Time</p>
                  <p className="font-medium">{selectedAppointment.appointment_time}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge className={statusConfig[selectedAppointment.status].className}>
                    {statusConfig[selectedAppointment.status].label}
                  </Badge>
                </div>
                {selectedAppointment.service_type && (
                  <div>
                    <p className="text-muted-foreground">Service</p>
                    <p className="font-medium">{selectedAppointment.service_type}</p>
                  </div>
                )}
              </div>

              {selectedAppointment.patient_notes && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Patient Notes</p>
                  <p className="text-sm">{selectedAppointment.patient_notes}</p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  <MessageSquare className="w-3.5 h-3.5 inline mr-1" />
                  Provider Notes
                </label>
                <Textarea
                  value={providerNote}
                  onChange={(e) => setProviderNote(e.target.value)}
                  placeholder="Add notes about this appointment..."
                  rows={3}
                />
              </div>

              <div className="flex gap-2 flex-wrap">
                {selectedAppointment.status === "pending" && (
                  <>
                    <Button onClick={() => updateStatus(selectedAppointment.id, "confirmed", providerNote)} disabled={updating} className="flex-1">
                      <CheckCircle className="w-4 h-4 mr-1" />Confirm
                    </Button>
                    <Button variant="destructive" onClick={() => updateStatus(selectedAppointment.id, "cancelled", providerNote)} disabled={updating} className="flex-1">
                      <XCircle className="w-4 h-4 mr-1" />Decline
                    </Button>
                  </>
                )}
                {selectedAppointment.status === "confirmed" && (
                  <>
                    <Button onClick={() => updateStatus(selectedAppointment.id, "completed", providerNote)} disabled={updating} className="flex-1">
                      <CheckCircle className="w-4 h-4 mr-1" />Mark Complete
                    </Button>
                    <Button variant="outline" onClick={() => updateStatus(selectedAppointment.id, "no_show", providerNote)} disabled={updating}>
                      <AlertCircle className="w-4 h-4 mr-1" />No Show
                    </Button>
                  </>
                )}
                {providerNote && providerNote !== selectedAppointment.provider_notes && (
                  <Button variant="outline" onClick={() => updateStatus(selectedAppointment.id, selectedAppointment.status, providerNote)} disabled={updating}>
                    Save Note
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProviderAppointments;
