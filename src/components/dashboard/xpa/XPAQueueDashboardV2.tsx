import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Users, Clock, Play, Phone,
  Calendar, AlertTriangle, Stethoscope, X, Activity,
  Shield, Heart, User, MessageSquare,
} from "lucide-react";
import XPAConsultationV2 from "./XPAConsultationV2";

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
  user_id: string;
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

interface ProviderSettings {
  specialty: string;
  custom_prompt: string | null;
  default_language: string;
  facility_name: string | null;
  facility_address: string | null;
}

interface XPAQueueDashboardV2Props {
  providerId: string;
  providerName: string;
  providerType: string;
}

const MAX_ACTIVE_TABS = 3;

const XPAQueueDashboardV2 = ({ providerId, providerName, providerType }: XPAQueueDashboardV2Props) => {
  const { toast } = useToast();
  const [queue, setQueue] = useState<QueueAppointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeConsultations, setActiveConsultations] = useState<QueueAppointment[]>([]);
  const [activeTabId, setActiveTabId] = useState<string>("queue");
  const [providerSettings, setProviderSettings] = useState<ProviderSettings | null>(null);
  const [lastConsultationMap, setLastConsultationMap] = useState<Record<string, string>>({});
  const [triageMap, setTriageMap] = useState<Record<string, string>>({});

  const fetchQueue = useCallback(async () => {
    setIsLoading(true);
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("appointments")
      .select(`
        id, appointment_date, appointment_time, status, service_type,
        patient_notes, provider_notes,
        patient:patients(id, full_name, phone_number, address, date_of_birth,
          gender, blood_group, genotype, allergies, chronic_conditions,
          height_cm, weight_kg, user_id)
      `)
      .eq("provider_id", providerId)
      .eq("appointment_date", today)
      .in("status", ["confirmed", "pending"])
      .order("appointment_time", { ascending: true });

    if (error) {
      toast({ title: "Error loading queue", variant: "destructive" });
    } else {
      const normalized = (data || []).map((row: any) => ({
        ...row,
        patient: Array.isArray(row.patient) ? row.patient[0] : row.patient,
      }));
      setQueue(normalized as QueueAppointment[]);

      // Fetch last consultation summary for each patient
      const patientIds = [...new Set(normalized.map((a: any) => a.patient?.id).filter(Boolean))];
      if (patientIds.length > 0) {
        const { data: notes } = await supabase
          .from("consultation_notes")
          .select("patient_id, content, created_at, note_type")
          .in("patient_id", patientIds)
          .eq("note_type", "soap_note")
          .order("created_at", { ascending: false })
          .limit(patientIds.length);
        
        if (notes) {
          const map: Record<string, string> = {};
          for (const note of notes as any[]) {
            if (!map[note.patient_id]) {
              // Extract just the Assessment line for a brief summary
              const lines = note.content.split("\n");
              const assessmentIdx = lines.findIndex((l: string) => /assessment/i.test(l));
              if (assessmentIdx >= 0 && lines[assessmentIdx + 1]) {
                map[note.patient_id] = lines[assessmentIdx + 1].replace(/^[-*#\s]+/, "").substring(0, 100);
              } else {
                map[note.patient_id] = note.content.substring(0, 80) + "...";
              }
            }
          }
          setLastConsultationMap(map);
        }
      }

      // Fetch last imisi triage message for each patient (from their health assistant chat)
      const userIds = [...new Set(normalized.map((a: any) => a.patient?.user_id).filter(Boolean))];
      if (userIds.length > 0) {
        const patientUserIdMap: Record<string, string> = {};
        for (const a of normalized) {
          if (a.patient?.user_id && a.patient?.id) {
            patientUserIdMap[a.patient.user_id] = a.patient.id;
          }
        }
        
        const { data: chatMsgs } = await supabase
          .from("chat_messages")
          .select("user_id, content, role, created_at")
          .in("user_id", userIds)
          .eq("role", "user")
          .order("created_at", { ascending: false })
          .limit(userIds.length * 2);
        
        if (chatMsgs) {
          const tMap: Record<string, string> = {};
          for (const msg of chatMsgs as any[]) {
            const pId = patientUserIdMap[msg.user_id];
            if (pId && !tMap[pId]) {
              tMap[pId] = msg.content.substring(0, 120) + (msg.content.length > 120 ? "..." : "");
            }
          }
          setTriageMap(tMap);
        }
      }
    }
    setIsLoading(false);
  }, [providerId, toast]);

  useEffect(() => { fetchQueue(); }, [fetchQueue]);

  // Fetch provider settings
  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from("provider_settings" as any)
        .select("*")
        .eq("provider_id", providerId)
        .maybeSingle();
      if (data) {
        const d = data as any;
        setProviderSettings({
          specialty: d.specialty || "general_practice",
          custom_prompt: d.custom_prompt,
          default_language: d.default_language || "english",
          facility_name: d.facility_name,
          facility_address: d.facility_address,
        });
      }
    };
    fetch();
  }, [providerId]);

  const startConsultation = (apt: QueueAppointment) => {
    if (activeConsultations.find(a => a.id === apt.id)) {
      setActiveTabId(apt.id);
      return;
    }
    if (activeConsultations.length >= MAX_ACTIVE_TABS) {
      toast({ title: "Maximum 3 active consultations", description: "Complete or close one first.", variant: "destructive" });
      return;
    }
    setActiveConsultations(prev => [...prev, apt]);
    setActiveTabId(apt.id);
  };

  const closeConsultation = (aptId: string) => {
    setActiveConsultations(prev => prev.filter(a => a.id !== aptId));
    setActiveTabId("queue");
  };

  const completeConsultation = async (aptId: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: "completed" })
      .eq("id", aptId);

    if (error) {
      toast({ title: "Error completing consultation", variant: "destructive" });
    } else {
      toast({ title: "Consultation completed ✓" });
      closeConsultation(aptId);
      fetchQueue();
    }
  };

  const getAge = (dob: string | null) => {
    if (!dob) return null;
    return Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const confirmedQueue = queue.filter(a => a.status === "confirmed");
  const pendingQueue = queue.filter(a => a.status === "pending");

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-primary" />
            imisi xPA
          </h1>
          <p className="text-sm text-muted-foreground">
            AI-powered clinical workflow · {format(new Date(), "EEE, MMM d · h:mm a")}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="py-1 px-3">
            <Users className="w-3.5 h-3.5 mr-1.5" />
            {confirmedQueue.length} ready
          </Badge>
          <Badge variant="outline" className="py-1 px-3">
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            {pendingQueue.length} pending
          </Badge>
          {activeConsultations.length > 0 && (
            <Badge className="py-1 px-3 bg-primary">
              <Activity className="w-3.5 h-3.5 mr-1.5" />
              {activeConsultations.length} active
            </Badge>
          )}
        </div>
      </div>

      {/* Tabbed Interface */}
      <Tabs value={activeTabId} onValueChange={setActiveTabId}>
        <TabsList className="w-full justify-start overflow-x-auto flex-nowrap">
          <TabsTrigger value="queue" className="gap-1.5 shrink-0">
            <Users className="w-3.5 h-3.5" />
            Queue ({confirmedQueue.length + pendingQueue.length})
          </TabsTrigger>
          {activeConsultations.map(apt => (
            <TabsTrigger key={apt.id} value={apt.id} className="gap-1.5 shrink-0 max-w-[180px]">
              <span className="w-2 h-2 rounded-full bg-green-500 shrink-0 animate-pulse" />
              <span className="truncate">{apt.patient?.full_name?.split(" ")[0]}</span>
              <button
                onClick={(e) => { e.stopPropagation(); closeConsultation(apt.id); }}
                className="ml-1 hover:bg-muted rounded-full p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Queue Tab */}
        <TabsContent value="queue" className="mt-4">
          {queue.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center py-16 text-center">
                <Calendar className="w-16 h-16 text-muted-foreground/30 mb-4" />
                <h3 className="font-semibold text-lg mb-2">No Patients in Today's Queue</h3>
                <p className="text-muted-foreground max-w-md">
                  Confirmed appointments for today will automatically appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {[...confirmedQueue, ...pendingQueue].map((apt, index) => {
                const p = apt.patient;
                const age = getAge(p?.date_of_birth);
                const isConfirmed = apt.status === "confirmed";
                const isActive = activeConsultations.some(a => a.id === apt.id);
                const lastSummary = p?.id ? lastConsultationMap[p.id] : null;
                const triageSummary = p?.id ? triageMap[p.id] : null;

                return (
                  <Card
                    key={apt.id}
                    className={`transition-all ${isActive ? "border-green-500/50 bg-green-50/30 dark:bg-green-900/10" : isConfirmed ? "border-primary/30 hover:border-primary/60" : "opacity-75"}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-sm ${isActive ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" : isConfirmed ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                            {isActive ? <Activity className="w-4 h-4" /> : index + 1}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold">{p?.full_name || "Patient"}</h3>
                              {age && <span className="text-xs text-muted-foreground">{age}yrs</span>}
                              {p?.gender && <span className="text-xs text-muted-foreground capitalize">· {p.gender}</span>}
                              <Badge variant={isActive ? "default" : isConfirmed ? "secondary" : "outline"} className="text-[10px]">
                                {isActive ? "In Session" : isConfirmed ? "Ready" : "Pending"}
                              </Badge>
                            </div>

                            {/* Clinical badges */}
                            <div className="flex flex-wrap gap-1.5">
                              {p?.blood_group && (
                                <Badge variant="outline" className="text-[10px] py-0">
                                  {p.blood_group}
                                </Badge>
                              )}
                              {p?.genotype && (
                                <Badge variant="outline" className="text-[10px] py-0">
                                  {p.genotype}
                                </Badge>
                              )}
                              {p?.allergies && (
                                <Badge variant="outline" className="text-[10px] py-0 border-red-300 text-red-600 dark:border-red-700 dark:text-red-400">
                                  <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />
                                  Allergies
                                </Badge>
                              )}
                              {p?.chronic_conditions && (
                                <Badge variant="outline" className="text-[10px] py-0 border-orange-300 text-orange-600 dark:border-orange-700 dark:text-orange-400">
                                  <Heart className="w-2.5 h-2.5 mr-0.5" />
                                  Chronic
                                </Badge>
                              )}
                            </div>

                            {/* Appointment info */}
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />{apt.appointment_time}
                              </span>
                              {apt.service_type && (
                                <span className="font-medium text-primary">{apt.service_type}</span>
                              )}
                            </div>

                            {/* Chief Complaint */}
                            {apt.patient_notes && (
                              <p className="text-xs p-2 bg-muted rounded-md">
                                <span className="font-medium">CC:</span> {apt.patient_notes}
                              </p>
                            )}

                            {/* imisi triage summary */}
                            {triageSummary && (
                              <p className="text-xs p-2 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-200 dark:border-blue-800">
                                <span className="font-medium text-blue-700 dark:text-blue-400 flex items-center gap-1">
                                  <MessageSquare className="w-3 h-3" /> imisi triage:
                                </span>
                                <span className="text-muted-foreground"> {triageSummary}</span>
                              </p>
                            )}

                            {/* Last consultation summary */}
                            {lastSummary && (
                              <p className="text-xs text-muted-foreground italic">
                                <span className="font-medium">Last visit:</span> {lastSummary}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 shrink-0">
                          {isConfirmed && !isActive && (
                            <Button onClick={() => startConsultation(apt)} className="gap-1.5" size="sm">
                              <Play className="w-3.5 h-3.5" />
                              Start
                            </Button>
                          )}
                          {isActive && (
                            <Button onClick={() => setActiveTabId(apt.id)} variant="outline" size="sm" className="gap-1.5">
                              <Stethoscope className="w-3.5 h-3.5" />
                              Resume
                            </Button>
                          )}
                          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                            <a href={`tel:${p?.phone_number}`}>
                              <Phone className="w-3.5 h-3.5" />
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
        </TabsContent>

        {/* Active Consultation Tabs */}
        {activeConsultations.map(apt => (
          <TabsContent key={apt.id} value={apt.id} className="mt-4">
            <XPAConsultationV2
              appointment={apt}
              providerName={providerName}
              providerType={providerType}
              providerId={providerId}
              providerSettings={providerSettings}
              onComplete={() => completeConsultation(apt.id)}
              onBack={() => setActiveTabId("queue")}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default XPAQueueDashboardV2;
