import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

import {
  Stethoscope,
  FlaskConical,
  HeartPulse,
  Pill,
  Zap,
  Clock,
  MapPin,
  Phone,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Pencil,
  Sparkles,
  Siren,
  CalendarClock,
  CalendarDays,
  MessageSquareText,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type Category = "consultation" | "diagnostics" | "treatment" | "pharmacy";
type Urgency = "emergency" | "urgent" | "soon" | "routine";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCategory?: Category;
}

const categories: {
  key: Category;
  label: string;
  desc: string;
  icon: typeof Stethoscope;
  accent: string;
}[] = [
  { key: "consultation", label: "Consultation", desc: "Talk to a doctor now", icon: Stethoscope, accent: "from-blue-500/20 to-indigo-500/10" },
  { key: "diagnostics", label: "Diagnostics", desc: "Tests, scans, labs", icon: FlaskConical, accent: "from-emerald-500/20 to-teal-500/10" },
  { key: "treatment", label: "Treatment", desc: "Hospital or clinic visit", icon: HeartPulse, accent: "from-rose-500/20 to-pink-500/10" },
  { key: "pharmacy", label: "Pharmacy", desc: "Medications & delivery", icon: Pill, accent: "from-amber-500/20 to-orange-500/10" },
];

const urgencies: { key: Urgency; label: string; desc: string; icon: typeof Siren; tone: string }[] = [
  { key: "emergency", label: "Emergency", desc: "Right now, life-threatening", icon: Siren, tone: "text-red-500 bg-red-500/10" },
  { key: "urgent", label: "Urgent", desc: "Within the hour", icon: Zap, tone: "text-amber-500 bg-amber-500/10" },
  { key: "soon", label: "Soon", desc: "Today", icon: CalendarClock, tone: "text-blue-500 bg-blue-500/10" },
  { key: "routine", label: "Routine", desc: "This week", icon: CalendarDays, tone: "text-emerald-500 bg-emerald-500/10" },
];

const stepTitles = [
  "What kind of care do you need?",
  "How urgent is this?",
  "Tell us what's going on",
  "Where are you?",
  "How can we reach you?",
  "Review & submit",
];

const STEP_COUNT = 6;
const REVIEW_STEP = 5;

export default function EmergencyIntakeWizard({ open, onOpenChange, initialCategory }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(600);

  const [category, setCategory] = useState<Category | null>(initialCategory ?? null);
  const [urgency, setUrgency] = useState<Urgency | null>(null);
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [duration, setDuration] = useState("");
  const [locationText, setLocationText] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(600);
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [open]);

  useEffect(() => {
    if (open && initialCategory) setCategory(initialCategory);
  }, [open, initialCategory]);

  const reset = () => {
    setStep(0);
    setCategory(initialCategory ?? null);
    setUrgency(null);
    setChiefComplaint("");
    setSymptoms("");
    setDuration("");
    setLocationText("");
    setCoords(null);
    setPhone("");
    setSubmittedId(null);
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location not supported on this device");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        toast.success("Location detected");
      },
      () => toast.error("Could not detect location"),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const canNext = () => {
    if (step === 0) return !!category;
    if (step === 1) return !!urgency;
    if (step === 2) return chiefComplaint.trim().length >= 3;
    if (step === 3) return locationText.trim().length > 0 || !!coords;
    if (step === 4) return phone.trim().length >= 7;
    if (step === REVIEW_STEP) return !!category && !!urgency && chiefComplaint.trim().length >= 3 && (locationText.trim().length > 0 || !!coords) && phone.trim().length >= 7;
    return false;
  };

  const nextStepLabel = (cat: Category): string => {
    switch (cat) {
      case "consultation":
        return "We're matching you with a doctor for a video or phone consult.";
      case "diagnostics":
        return "We're locating the nearest accredited lab or imaging center.";
      case "treatment":
        return "We're connecting you with the closest hospital or clinic with capacity.";
      case "pharmacy":
        return "We're finding a pharmacy that can dispense and deliver to you.";
    }
  };

  const submit = async () => {
    if (!user) {
      toast.error("Please sign in to submit a care request");
      navigate(`/patient-auth?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    if (!category || !urgency) return;
    setSubmitting(true);
    const { data, error } = await supabase
      .from("care_requests")
      .insert({
        user_id: user.id,
        category,
        urgency,
        chief_complaint: chiefComplaint.trim(),
        symptoms: symptoms.trim() || null,
        duration: duration.trim() || null,
        location_text: locationText.trim() || null,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        contact_phone: phone.trim(),
        status: "matching",
        next_step: nextStepLabel(category),
      })
      .select("id")
      .single();
    setSubmitting(false);
    if (error || !data) {
      toast.error(error?.message ?? "Could not submit request");
      return;
    }
    setSubmittedId(data.id);
    toast.success("Care request submitted");
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0 max-h-[92vh] flex flex-col">
        {/* Hero header */}
        <div className="relative px-5 sm:px-6 pt-5 pb-4 bg-gradient-to-br from-primary via-primary to-secondary text-white overflow-hidden shrink-0">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-20 -left-10 w-40 h-40 rounded-full bg-white/5 blur-2xl" />
          <DialogHeader className="relative space-y-1.5 text-left">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur flex items-center justify-center ring-1 ring-white/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium uppercase tracking-wider text-white/80">
                imisi Health care intake
              </span>
            </div>
            <DialogTitle className="text-xl sm:text-2xl font-bold text-white">
              {submittedId ? "You're connected." : "Care in under 10 minutes"}
            </DialogTitle>
            <DialogDescription className="text-white/80 text-sm flex items-center gap-3 flex-wrap">
              {!submittedId && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur text-xs font-medium">
                  <Clock className="w-3 h-3" />
                  <span className="font-mono">{mins}:{secs}</span> target
                </span>
              )}
              {!submittedId && (
                <span className="text-xs">
                  Step {Math.min(step + 1, STEP_COUNT)} of {STEP_COUNT}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          {/* Step pills */}
          {!submittedId && (
            <div className="relative mt-4 flex items-center gap-1">
              {Array.from({ length: STEP_COUNT }).map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                    i < step
                      ? "bg-white"
                      : i === step
                      ? "bg-white animate-pulse"
                      : "bg-white/25"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {submittedId ? (
          <div className="px-6 py-8 text-center space-y-4 animate-fade-in">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
              <div className="relative w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center ring-4 ring-primary/20">
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-foreground">Care request submitted</h3>
            <p className="text-muted-foreground max-w-sm mx-auto">
              {category && nextStepLabel(category)}
            </p>
            <p className="text-xs text-muted-foreground">
              Track progress and connected providers in your dashboard.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
              <Button onClick={() => { onOpenChange(false); navigate("/dashboard/care-requests"); }}>
                View My Requests
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button variant="outline" onClick={reset}>
                New Request
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
              <div key={step} className="animate-fade-in space-y-4">
                <h3 className="text-base sm:text-lg font-semibold text-foreground">
                  {stepTitles[step]}
                </h3>

                {step === 0 && (
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    {categories.map((c) => {
                      const Icon = c.icon;
                      const active = category === c.key;
                      return (
                        <button
                          key={c.key}
                          onClick={() => setCategory(c.key)}
                          className={`group relative text-left p-3.5 sm:p-4 rounded-2xl border bg-gradient-to-br transition-all duration-200 active:scale-[0.98] ${
                            active
                              ? `border-primary ${c.accent} ring-2 ring-primary/30 shadow-md`
                              : `border-border ${c.accent} hover:border-primary/40 hover:shadow-sm hover:-translate-y-0.5`
                          }`}
                        >
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 transition-colors ${
                            active ? "bg-primary text-white" : "bg-background/80 text-foreground"
                          }`}>
                            <Icon className="w-4.5 h-4.5" strokeWidth={2.2} />
                          </div>
                          <div className="font-semibold text-foreground text-sm">{c.label}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{c.desc}</div>
                          {active && (
                            <CheckCircle2 className="absolute top-2.5 right-2.5 w-4 h-4 text-primary" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-2">
                    {urgencies.map((u) => {
                      const UIcon = u.icon;
                      const active = urgency === u.key;
                      return (
                        <button
                          key={u.key}
                          onClick={() => setUrgency(u.key)}
                          className={`w-full text-left p-3 rounded-xl border transition-all duration-200 flex items-center gap-3 active:scale-[0.99] ${
                            active
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-border hover:border-primary/40 hover:bg-muted/30"
                          }`}
                        >
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${u.tone}`}>
                            <UIcon className="w-4.5 h-4.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-foreground">{u.label}</div>
                            <div className="text-xs text-muted-foreground">{u.desc}</div>
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                            active ? "border-primary bg-primary" : "border-muted-foreground/30"
                          }`}>
                            {active && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="cc" className="text-sm">Main concern *</Label>
                      <div className="relative">
                        <MessageSquareText className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                        <Input
                          id="cc"
                          className="pl-9 h-11 rounded-xl"
                          placeholder="e.g. severe chest pain, fever, prescription refill"
                          value={chiefComplaint}
                          onChange={(e) => setChiefComplaint(e.target.value.slice(0, 200))}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sym" className="text-sm">Other symptoms <span className="text-muted-foreground font-normal">(optional)</span></Label>
                      <Textarea
                        id="sym"
                        rows={3}
                        className="rounded-xl resize-none"
                        placeholder="Briefly describe what you're feeling"
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value.slice(0, 800))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="dur" className="text-sm">How long? <span className="text-muted-foreground font-normal">(optional)</span></Label>
                      <Input
                        id="dur"
                        className="h-11 rounded-xl"
                        placeholder="e.g. 2 hours, 3 days"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value.slice(0, 80))}
                      />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="loc" className="text-sm">Where are you? *</Label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="loc"
                          className="pl-9 h-11 rounded-xl"
                          placeholder="Street, area, city"
                          value={locationText}
                          onChange={(e) => setLocationText(e.target.value.slice(0, 200))}
                        />
                      </div>
                    </div>
                    <Button type="button" variant="outline" onClick={detectLocation} className="w-full h-11 rounded-xl">
                      <MapPin className="w-4 h-4 mr-2" />
                      {coords ? "Location detected" : "Use my current location"}
                    </Button>
                    {coords && (
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        GPS locked: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                      </div>
                    )}
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-sm">Best phone number to reach you *</Label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        className="pl-9 h-11 rounded-xl"
                        placeholder="+234..."
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.slice(0, 20))}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground pt-1">
                      We'll call or text only about this care request.
                    </p>
                  </div>
                )}

                {step === REVIEW_STEP && (
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-gradient-to-br from-primary/10 to-secondary/5 border border-primary/20 p-3.5 text-sm">
                      <p className="font-semibold text-foreground mb-0.5 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-primary" /> Almost there
                      </p>
                      <p className="text-muted-foreground text-xs">
                        Review your answers — tap Edit to change anything before we route you.
                      </p>
                    </div>
                    <ReviewRow label="Care type" value={category ?? "—"} onEdit={() => setStep(0)} capitalize />
                    <ReviewRow label="Urgency" value={urgency ?? "—"} onEdit={() => setStep(1)} capitalize />
                    <ReviewRow label="Main concern" value={chiefComplaint || "—"} onEdit={() => setStep(2)} />
                    {symptoms && <ReviewRow label="Other symptoms" value={symptoms} onEdit={() => setStep(2)} />}
                    {duration && <ReviewRow label="Duration" value={duration} onEdit={() => setStep(2)} />}
                    <ReviewRow
                      label="Location"
                      value={locationText || (coords ? `GPS ${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}` : "—")}
                      onEdit={() => setStep(3)}
                    />
                    <ReviewRow label="Phone" value={phone || "—"} onEdit={() => setStep(4)} />
                  </div>
                )}
              </div>
            </div>

            {/* Sticky footer */}
            <div className="border-t border-border bg-background/80 backdrop-blur px-5 sm:px-6 py-3 flex justify-between items-center gap-3 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                className="rounded-full"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
              </Button>
              {step < STEP_COUNT - 1 ? (
                <Button
                  onClick={() => setStep((s) => s + 1)}
                  disabled={!canNext()}
                  className="rounded-full px-5 shadow-sm"
                >
                  Continue <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              ) : (
                <Button
                  onClick={submit}
                  disabled={!canNext() || submitting}
                  className="rounded-full px-5 shadow-md bg-gradient-to-r from-primary to-secondary hover:opacity-95"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting…
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-1.5" /> Submit Request
                    </>
                  )}
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ReviewRow({
  label,
  value,
  onEdit,
  capitalize,
}: {
  label: string;
  value: string;
  onEdit: () => void;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={`text-sm font-medium text-foreground break-words ${capitalize ? "capitalize" : ""}`}>
          {value}
        </div>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="text-xs text-primary hover:underline flex items-center gap-1 shrink-0"
      >
        <Pencil className="w-3 h-3" /> Edit
      </button>
    </div>
  );
}
