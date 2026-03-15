import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Clock, Save } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DaySchedule {
  enabled: boolean;
  start: string;
  end: string;
}

type WeekSchedule = Record<string, DaySchedule>;

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_LABELS: Record<string, string> = {
  monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday",
  thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday",
};

const TIME_OPTIONS = Array.from({ length: 30 }, (_, i) => {
  const hour = Math.floor(i / 2) + 6;
  const min = i % 2 === 0 ? "00" : "30";
  return `${hour.toString().padStart(2, "0")}:${min}`;
});

const defaultSchedule: WeekSchedule = {
  monday: { enabled: true, start: "09:00", end: "17:00" },
  tuesday: { enabled: true, start: "09:00", end: "17:00" },
  wednesday: { enabled: true, start: "09:00", end: "17:00" },
  thursday: { enabled: true, start: "09:00", end: "17:00" },
  friday: { enabled: true, start: "09:00", end: "17:00" },
  saturday: { enabled: false, start: "09:00", end: "13:00" },
  sunday: { enabled: false, start: "09:00", end: "13:00" },
};

interface ProviderAvailabilityProps {
  providerId: string;
}

const ProviderAvailability = ({ providerId }: ProviderAvailabilityProps) => {
  const { toast } = useToast();
  const [schedule, setSchedule] = useState<WeekSchedule>(defaultSchedule);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchHours = async () => {
      const { data, error } = await supabase
        .from("providers")
        .select("available_hours")
        .eq("id", providerId)
        .single();

      if (!error && data?.available_hours) {
        const hours = data.available_hours as Record<string, any>;
        const parsed: WeekSchedule = {};
        for (const day of DAYS) {
          if (hours[day]) {
            parsed[day] = {
              enabled: hours[day].enabled !== false,
              start: hours[day].start || "09:00",
              end: hours[day].end || "17:00",
            };
          } else {
            parsed[day] = defaultSchedule[day];
          }
        }
        setSchedule(parsed);
      }
      setIsLoading(false);
    };
    fetchHours();
  }, [providerId]);

  const updateDay = (day: string, field: keyof DaySchedule, value: string | boolean) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const availableHours: Record<string, any> = {};
      for (const day of DAYS) {
        availableHours[day] = {
          enabled: schedule[day].enabled,
          start: schedule[day].start,
          end: schedule[day].end,
        };
      }

      const { error } = await supabase
        .from("providers")
        .update({ available_hours: availableHours, updated_at: new Date().toISOString() })
        .eq("id", providerId);

      if (error) throw error;
      toast({ title: "Availability updated", description: "Your working hours have been saved." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Availability Schedule</h1>
          <p className="text-muted-foreground mt-1">
            Set your working hours so patients know when you're available
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
          Save Changes
        </Button>
      </div>

      <div className="space-y-3">
        {DAYS.map((day) => (
          <Card key={day} className={!schedule[day].enabled ? "opacity-50" : ""}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-3 w-40">
                  <Switch
                    checked={schedule[day].enabled}
                    onCheckedChange={(val) => updateDay(day, "enabled", val)}
                  />
                  <span className="font-medium text-sm text-foreground">
                    {DAY_LABELS[day]}
                  </span>
                </div>

                {schedule[day].enabled ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                    <Select
                      value={schedule[day].start}
                      onValueChange={(val) => updateDay(day, "start", val)}
                    >
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_OPTIONS.map((t) => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="text-muted-foreground text-sm">to</span>
                    <Select
                      value={schedule[day].end}
                      onValueChange={(val) => updateDay(day, "end", val)}
                    >
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_OPTIONS.map((t) => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Closed</span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">Availability Tips</p>
            <p className="text-xs text-muted-foreground mt-1">
              Your availability is shown to patients on the marketplace. Keeping it up-to-date helps patients book during your working hours and reduces no-shows.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProviderAvailability;
