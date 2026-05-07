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
import { Progress } from "@/components/ui/progress";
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
      navigate("/patient-auth");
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-primary" />
            Get Care in Under 10 Minutes
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4" />
            <span className="font-mono">{mins}:{secs}</span> remaining target
          </DialogDescription>
        </DialogHeader>

        {!submittedId && (
          <Progress value={((step + 1) / STEP_COUNT) * 100} className="h-1.5" />
        )}

        {submittedId ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-14 h-14 text-primary mx-auto" />
            <h3 className="text-xl font-semibold">Care request submitted</h3>
            <p className="text-muted-foreground">
              {category && nextStepLabel(category)}
            </p>
            <p className="text-sm text-muted-foreground">
              Track progress and connected providers in your dashboard.
            </p>
            <div className="flex gap-2 justify-center pt-2">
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
          <div className="py-2 space-y-4">
            {step === 0 && (
              <div>
                <h3 className="font-semibold mb-3">What kind of care do you need?</h3>
                <div className="grid grid-cols-2 gap-3">
                  {categories.map((c) => {
                    const Icon = c.icon;
                    const active = category === c.key;
                    return (
                      <button
                        key={c.key}
                        onClick={() => setCategory(c.key)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          active
                            ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        <Icon className={`w-6 h-6 mb-2 ${active ? "text-primary" : "text-muted-foreground"}`} />
                        <div className="font-semibold text-foreground">{c.label}</div>
                        <div className="text-xs text-muted-foreground">{c.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h3 className="font-semibold mb-3">How urgent is this?</h3>
                <div className="space-y-2">
                  {urgencies.map((u) => {
                    const active = urgency === u.key;
                    return (
                      <button
                        key={u.key}
                        onClick={() => setUrgency(u.key)}
                        className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between ${
                          active
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        <div>
                          <div className="font-medium">{u.label}</div>
                          <div className="text-xs text-muted-foreground">{u.desc}</div>
                        </div>
                        {active && <CheckCircle2 className="w-5 h-5 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div>
                  <Label htmlFor="cc">Main concern *</Label>
                  <Input
                    id="cc"
                    placeholder="e.g. severe chest pain, fever, prescription refill"
                    value={chiefComplaint}
                    onChange={(e) => setChiefComplaint(e.target.value.slice(0, 200))}
                  />
                </div>
                <div>
                  <Label htmlFor="sym">Other symptoms (optional)</Label>
                  <Textarea
                    id="sym"
                    rows={3}
                    placeholder="Briefly describe what you're feeling"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value.slice(0, 800))}
                  />
                </div>
                <div>
                  <Label htmlFor="dur">How long? (optional)</Label>
                  <Input
                    id="dur"
                    placeholder="e.g. 2 hours, 3 days"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value.slice(0, 80))}
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <Label htmlFor="loc">Where are you? *</Label>
                <Input
                  id="loc"
                  placeholder="Street, area, city"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value.slice(0, 200))}
                />
                <Button type="button" variant="outline" onClick={detectLocation} className="w-full">
                  <MapPin className="w-4 h-4 mr-2" />
                  {coords ? "Location detected" : "Use my current location"}
                </Button>
                {coords && (
                  <p className="text-xs text-muted-foreground">
                    GPS: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                  </p>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-3">
                <Label htmlFor="phone">Best phone number to reach you *</Label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    className="pl-9"
                    placeholder="+234..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.slice(0, 20))}
                  />
                </div>
              </div>
            )}

            {step === REVIEW_STEP && (
              <div className="space-y-3">
                <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-sm">
                  <p className="font-medium text-foreground mb-1">Review before submitting</p>
                  <p className="text-muted-foreground text-xs">
                    Tap Edit on any row to change your answer. Once you submit, we'll start matching you with a provider.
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

            <div className="flex justify-between pt-2">
              <Button
                variant="ghost"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
              >
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              {step < STEP_COUNT - 1 ? (
                <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext()}>
                  Next <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={submit} disabled={!canNext() || submitting}>
                  {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Submit Request
                </Button>
              )}
            </div>
          </div>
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
