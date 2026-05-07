import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BookAppointmentModal from "@/components/BookAppointmentModal";
import {
  Loader2,
  Calendar,
  Clock,
  User,
  MapPin,
  Phone,
  X,
  CheckCircle,
  AlertCircle,
  Plus,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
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

const Appointments = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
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
    if (!authLoading && !user) {
      navigate(`/patient-auth?redirect=${encodeURIComponent("/appointments")}`, { replace: true });
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      setIsLoading(true);

      // Get patient ID
      const { data: patientData } = await supabase
        .from("patients")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!patientData) {
        toast({
          title: "Profile Required",
          description: "Please complete your patient profile to view appointments.",
          variant: "destructive",
        });
        navigate("/profile");
        return;
      }

      setPatientId(patientData.id);

      // Fetch appointments with provider info
      const { data: appointmentsData, error } = await supabase
        .from("appointments")
        .select(`
          id,
          appointment_date,
          appointment_time,
          status,
          service_type,
          patient_notes,
          provider_notes,
          created_at,
          provider:providers(id, full_name, provider_type, address, phone_number)
        `)
        .eq("patient_id", patientData.id)
        .order("appointment_date", { ascending: false });

      if (error) {
        console.error("Error fetching appointments:", error);
      } else {
        setAppointments(appointmentsData as unknown as Appointment[]);
      }

      // Fetch verified providers for new bookings
      const { data: providersData } = await supabase
        .from("providers")
        .select("id, full_name, provider_type, address, phone_number")
        .eq("verification_status", "approved")
        .order("full_name");

      if (providersData) {
        setProviders(providersData);
      }

      setIsLoading(false);
    };

    fetchData();
  }, [user, navigate, toast]);

  const handleCancelAppointment = async () => {
    if (!cancellingId) return;

    try {
      const { error } = await supabase
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", cancellingId);

      if (error) throw error;

      setAppointments((prev) =>
        prev.map((apt) =>
          apt.id === cancellingId ? { ...apt, status: "cancelled" as AppointmentStatus } : apt
        )
      );

      toast({
        title: "Appointment Cancelled",
        description: "Your appointment has been cancelled successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel appointment",
        variant: "destructive",
      });
    } finally {
      setCancellingId(null);
      setShowCancelDialog(false);
    }
  };

  const upcomingAppointments = appointments.filter(
    (apt) => ["pending", "confirmed", "rescheduled"].includes(apt.status) &&
    new Date(apt.appointment_date) >= new Date(new Date().toDateString())
  );

  const pastAppointments = appointments.filter(
    (apt) => !upcomingAppointments.includes(apt)
  );

  const formatProviderType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Appointments</h1>
            <p className="text-muted-foreground mt-1">
              Manage your healthcare appointments
            </p>
          </div>
          <Button onClick={() => setShowBookingModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Book Appointment
          </Button>
        </div>

        <Tabs defaultValue="upcoming" className="space-y-6">
          <TabsList>
            <TabsTrigger value="upcoming">
              Upcoming ({upcomingAppointments.length})
            </TabsTrigger>
            <TabsTrigger value="past">
              Past ({pastAppointments.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {upcomingAppointments.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="font-semibold text-lg mb-2">No Upcoming Appointments</h3>
                  <p className="text-muted-foreground max-w-md mb-4">
                    You don't have any scheduled appointments. Book one with a healthcare provider.
                  </p>
                  <Button onClick={() => setShowBookingModal(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Book Appointment
                  </Button>
                </CardContent>
              </Card>
            ) : (
              upcomingAppointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  formatProviderType={formatProviderType}
                  onCancel={() => {
                    setCancellingId(appointment.id);
                    setShowCancelDialog(true);
                  }}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-4">
            {pastAppointments.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Clock className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="font-semibold text-lg mb-2">No Past Appointments</h3>
                  <p className="text-muted-foreground">
                    Your appointment history will appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              pastAppointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  formatProviderType={formatProviderType}
                  isPast
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>
      <Footer />

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Appointment?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this appointment? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Appointment</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelAppointment}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Cancel Appointment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Booking Modal */}
      <BookAppointmentModal
        isOpen={showBookingModal}
        onClose={() => {
          setShowBookingModal(false);
          setSelectedProvider(undefined);
        }}
        provider={selectedProvider}
        onSuccess={() => {
          // Refresh appointments
          window.location.reload();
        }}
      />

      {/* Provider Selection Modal if no provider selected */}
      {showBookingModal && !selectedProvider && (
        <ProviderSelectionOverlay
          providers={providers}
          onSelect={(provider) => setSelectedProvider(provider)}
          onClose={() => setShowBookingModal(false)}
        />
      )}
    </div>
  );
};

// Appointment Card Component
const AppointmentCard = ({
  appointment,
  formatProviderType,
  onCancel,
  isPast,
}: {
  appointment: Appointment;
  formatProviderType: (type: string) => string;
  onCancel?: () => void;
  isPast?: boolean;
}) => {
  const status = statusConfig[appointment.status];
  const StatusIcon = status.icon;

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <User className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold">{appointment.provider?.full_name}</h3>
                <Badge className={status.className}>
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {status.label}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-2">
                {formatProviderType(appointment.provider?.provider_type || "")}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(appointment.appointment_date), "PPP")}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {appointment.appointment_time}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {appointment.provider?.address}
                </span>
              </div>
              {appointment.service_type && (
                <p className="text-sm mt-2">
                  <span className="text-muted-foreground">Service:</span>{" "}
                  {appointment.service_type.replace("_", " ").charAt(0).toUpperCase() +
                    appointment.service_type.slice(1).replace("_", " ")}
                </p>
              )}
              {appointment.provider_notes && (
                <p className="text-sm mt-2 p-2 bg-muted rounded">
                  <span className="font-medium">Provider Note:</span>{" "}
                  {appointment.provider_notes}
                </p>
              )}
            </div>
          </div>
          {!isPast && appointment.status !== "cancelled" && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <a href={`tel:${appointment.provider?.phone_number}`}>
                  <Phone className="w-4 h-4 mr-2" />
                  Call
                </a>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onCancel}
                className="text-destructive hover:text-destructive"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Provider Selection Overlay
const ProviderSelectionOverlay = ({
  providers,
  onSelect,
  onClose,
}: {
  providers: Provider[];
  onSelect: (provider: Provider) => void;
  onClose: () => void;
}) => {
  const formatProviderType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg max-h-[80vh] overflow-hidden">
        <CardHeader>
          <CardTitle>Select a Provider</CardTitle>
          <CardDescription>
            Choose a healthcare provider to book an appointment
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-y-auto max-h-[60vh]">
          {providers.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No verified providers available at the moment.
            </p>
          ) : (
            <div className="space-y-2">
              {providers.map((provider) => (
                <button
                  key={provider.id}
                  onClick={() => onSelect(provider)}
                  className="w-full p-4 text-left border rounded-lg hover:bg-muted transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                      <User className="w-5 h-5 text-secondary" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{provider.full_name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {formatProviderType(provider.provider_type)}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" />
                        {provider.address}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
        <div className="p-4 border-t">
          <Button variant="outline" onClick={onClose} className="w-full">
            Cancel
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Appointments;