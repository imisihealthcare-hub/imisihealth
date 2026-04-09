import { useState, useEffect } from "react";
import { format, isToday } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Users, Clock, CheckCircle, Play, User, Phone,
  Calendar, AlertTriangle, Shield, Stethoscope,
} from "lucide-react";
import XPAConsultation from "./XPAConsultation";

interface PatientData {
  id: string;
  full_name: string;
  phone_number: string;
  address: string | null;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  genotype: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  height_cm: number | null;
  weight_kg: number | null;
}

interface QueueAppointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  service_type: string | null;
  patient_notes: string | null;
  provider_notes: string | null;
  patient: PatientData;
}

interface XPAQueueDashboardProps {
  providerId: string;
  providerName: string;
  providerType: string;
}

const XPAQueueDashboard = ({ providerId, providerName, providerType }: XPAQueueDashboardProps) => {
  const { toast } = useToast();
  const [queue, setQueue] = useState<QueueAppointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeConsultation, setActiveConsultation] = useState<QueueAppointment | null>(null);

  const fetchQueue = async () => {
    setIsLoading(true);
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("appointments")
      .select(`
        id, appointment_date, appointment_time, status, service_type,
        patient_notes, provider_notes,
        patient:patients(id, full_name, phone_number, address, date_of_birth,
          gender, blood_group, genotype, allergies, chronic_conditions,
          height_cm, weight_kg)
      `)
      .eq("provider_id", providerId)
      .eq("appointment_date", today)
      .in("status", ["confirmed", "pending"])
      .order("appointment_time", { ascending: true });

    if (error) {
      console.error("Error fetching queue:", error);
      toast({ title: "Error loading queue", variant: "destructive" });
    } else {
      // Normalize patient join — Supabase may return array or object depending on FK
      const normalized = (data || []).map((row: any) => ({
        ...row,
        patient: Array.isArray(row.patient) ? row.patient[0] : row.patient,
      }));
      setQueue(normalized as QueueAppointment[]);
    }
    setIsLoading(false);
  };

  useEffect(() => { fetchQueue(); }, [providerId]);

  const startConsultation = (apt: QueueAppointment) => {
    setActiveConsultation(apt);
  };

  const completeConsultation = async (appointmentId: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: "completed" })
      .eq("id", appointmentId);

    if (error) {
      toast({ title: "Error completing consultation", variant: "destructive" });
    } else {
      toast({ title: "Consultation completed ✓" });
      setActiveConsultation(null);
      fetchQueue();
    }
  };

  if (activeConsultation) {
    return (
      <XPAConsultation
        appointment={activeConsultation}
        providerName={providerName}
        providerType={providerType}
        providerId={providerId}
        onComplete={() => completeConsultation(activeConsultation.id)}
        onBack={() => setActiveConsultation(null)}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const confirmedQueue = queue.filter(a => a.status === "confirmed");
  const pendingQueue = queue.filter(a => a.status === "pending");

  const getAge = (dob: string | null) => {
    if (!dob) return null;
    const age = Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000);
    return age;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-primary" />
            imisi xPA
          </h1>
          <p className="text-muted-foreground mt-1">
            AI-powered consultation assistant · Today's Queue
          </p>
        </div>
        <div className="flex gap-3">
          <Badge variant="outline" className="text-sm py-1 px-3">
            <Users className="w-3.5 h-3.5 mr-1.5" />
            {confirmedQueue.length} in queue
          </Badge>
          <Badge variant="outline" className="text-sm py-1 px-3">
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            {pendingQueue.length} pending
          </Badge>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-primary">{confirmedQueue.length}</p>
            <p className="text-xs text-muted-foreground">Ready for Consultation</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-600">{pendingQueue.length}</p>
            <p className="text-xs text-muted-foreground">Awaiting Confirmation</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{format(new Date(), "EEE, MMM d")}</p>
            <p className="text-xs text-muted-foreground">Today's Date</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">
              {format(new Date(), "h:mm a")}
            </p>
            <p className="text-xs text-muted-foreground">Current Time</p>
          </CardContent>
        </Card>
      </div>

      {/* Queue */}
      {queue.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <Calendar className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Patients in Today's Queue</h3>
            <p className="text-muted-foreground max-w-md">
              Confirmed appointments for today will automatically appear here.
              Patients can book via the imisi Health marketplace.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <h2 className="font-semibold text-lg">Patient Queue</h2>
          {[...confirmedQueue, ...pendingQueue].map((apt, index) => {
            const p = apt.patient;
            const age = getAge(p?.date_of_birth);
            const isConfirmed = apt.status === "confirmed";

            return (
              <Card key={apt.id} className={`transition-all ${isConfirmed ? "border-primary/30 hover:border-primary/60" : "opacity-75"}`}>
                <CardContent className="p-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Patient Info */}
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-sm ${isConfirmed ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                        {index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold">{p?.full_name || "Patient"}</h3>
                          {age && <span className="text-xs text-muted-foreground">{age}yrs</span>}
                          {p?.gender && <span className="text-xs text-muted-foreground capitalize">· {p.gender}</span>}
                          <Badge variant={isConfirmed ? "default" : "secondary"} className="text-[10px]">
                            {isConfirmed ? "Ready" : "Pending"}
                          </Badge>
                        </div>

                        {/* Clinical Summary Row */}
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          {p?.blood_group && (
                            <Badge variant="outline" className="text-[10px] py-0">
                              Blood: {p.blood_group}
                            </Badge>
                          )}
                          {p?.genotype && (
                            <Badge variant="outline" className="text-[10px] py-0">
                              {p.genotype}
                            </Badge>
                          )}
                          {p?.allergies && (
                            <Badge variant="outline" className="text-[10px] py-0 border-red-300 text-red-600">
                              <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />
                              Allergies
                            </Badge>
                          )}
                          {p?.chronic_conditions && (
                            <Badge variant="outline" className="text-[10px] py-0 border-orange-300 text-orange-600">
                              Chronic: {p.chronic_conditions.substring(0, 30)}{p.chronic_conditions.length > 30 ? "..." : ""}
                            </Badge>
                          )}
                        </div>

                        {/* Appointment Info */}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1.5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />{apt.appointment_time}
                          </span>
                          {apt.service_type && (
                            <span className="font-medium text-primary">{apt.service_type}</span>
                          )}
                        </div>

                        {/* Chief Complaint */}
                        {apt.patient_notes && (
                          <p className="text-xs mt-2 p-2 bg-muted rounded-md">
                            <span className="font-medium">Chief Complaint:</span> {apt.patient_notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 shrink-0">
                      {isConfirmed && (
                        <Button onClick={() => startConsultation(apt)} className="gap-1.5">
                          <Play className="w-3.5 h-3.5" />
                          Start Consultation
                        </Button>
                      )}
                      <Button variant="outline" size="icon" asChild>
                        <a href={`tel:${p?.phone_number}`}>
                          <Phone className="w-4 h-4" />
                        </a>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default XPAQueueDashboard;
