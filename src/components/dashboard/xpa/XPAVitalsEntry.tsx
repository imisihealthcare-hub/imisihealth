import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Activity, Loader2, Thermometer, Heart, Wind } from "lucide-react";

interface Vitals {
  bp_systolic: number | null;
  bp_diastolic: number | null;
  temperature_celsius: number | null;
  pulse_bpm: number | null;
  spo2_percent: number | null;
  respiratory_rate: number | null;
}

interface XPAVitalsEntryProps {
  appointmentId: string;
  patientId: string;
  providerId: string;
  initialVitals?: Vitals | null;
  onVitalsSaved: (vitals: Vitals) => void;
}

const XPAVitalsEntry = ({ appointmentId, patientId, providerId, initialVitals, onVitalsSaved }: XPAVitalsEntryProps) => {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [vitals, setVitals] = useState<Vitals>({
    bp_systolic: initialVitals?.bp_systolic ?? null,
    bp_diastolic: initialVitals?.bp_diastolic ?? null,
    temperature_celsius: initialVitals?.temperature_celsius ?? null,
    pulse_bpm: initialVitals?.pulse_bpm ?? null,
    spo2_percent: initialVitals?.spo2_percent ?? null,
    respiratory_rate: initialVitals?.respiratory_rate ?? null,
  });

  const setField = (field: keyof Vitals, val: string) => {
    const num = val === "" ? null : Number(val);
    setVitals(prev => ({ ...prev, [field]: num }));
  };

  const saveVitals = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase.from("consultation_vitals" as any).insert({
        appointment_id: appointmentId,
        patient_id: patientId,
        provider_id: providerId,
        ...vitals,
      });
      if (error) throw error;
      onVitalsSaved(vitals);
      toast({ title: "Vitals recorded ✓" });
    } catch (err: any) {
      toast({ title: "Failed to save vitals", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const hasAnyVital = Object.values(vitals).some(v => v !== null);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          Record Vitals
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {/* Blood Pressure */}
          <div>
            <Label className="text-xs flex items-center gap-1">
              <Heart className="w-3 h-3" /> BP (mmHg)
            </Label>
            <div className="flex gap-1 mt-1">
              <Input
                type="number"
                placeholder="Sys"
                value={vitals.bp_systolic ?? ""}
                onChange={(e) => setField("bp_systolic", e.target.value)}
                className="h-8 text-xs"
              />
              <span className="text-muted-foreground self-center">/</span>
              <Input
                type="number"
                placeholder="Dia"
                value={vitals.bp_diastolic ?? ""}
                onChange={(e) => setField("bp_diastolic", e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Temperature */}
          <div>
            <Label className="text-xs flex items-center gap-1">
              <Thermometer className="w-3 h-3" /> Temp (°C)
            </Label>
            <Input
              type="number"
              step="0.1"
              placeholder="36.5"
              value={vitals.temperature_celsius ?? ""}
              onChange={(e) => setField("temperature_celsius", e.target.value)}
              className="h-8 text-xs mt-1"
            />
          </div>

          {/* Pulse */}
          <div>
            <Label className="text-xs flex items-center gap-1">
              <Activity className="w-3 h-3" /> Pulse (bpm)
            </Label>
            <Input
              type="number"
              placeholder="72"
              value={vitals.pulse_bpm ?? ""}
              onChange={(e) => setField("pulse_bpm", e.target.value)}
              className="h-8 text-xs mt-1"
            />
          </div>

          {/* SpO2 */}
          <div>
            <Label className="text-xs flex items-center gap-1">
              <Wind className="w-3 h-3" /> SpO2 (%)
            </Label>
            <Input
              type="number"
              placeholder="98"
              value={vitals.spo2_percent ?? ""}
              onChange={(e) => setField("spo2_percent", e.target.value)}
              className="h-8 text-xs mt-1"
            />
          </div>

          {/* Respiratory Rate */}
          <div className="col-span-2">
            <Label className="text-xs flex items-center gap-1">
              <Wind className="w-3 h-3" /> Resp. Rate (/min)
            </Label>
            <Input
              type="number"
              placeholder="18"
              value={vitals.respiratory_rate ?? ""}
              onChange={(e) => setField("respiratory_rate", e.target.value)}
              className="h-8 text-xs mt-1 w-1/2"
            />
          </div>
        </div>

        <Button
          size="sm"
          onClick={saveVitals}
          disabled={isSaving || !hasAnyVital}
          className="w-full gap-1.5"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
          Save Vitals
        </Button>
      </CardContent>
    </Card>
  );
};

export default XPAVitalsEntry;
