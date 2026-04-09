import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, Settings2, Building2, Languages, Brain } from "lucide-react";

interface XPAProviderSettingsProps {
  providerId: string;
  providerName: string;
}

const SPECIALTIES = [
  { value: "general_practice", label: "General Practice (GP)" },
  { value: "cardiology", label: "Cardiology" },
  { value: "pediatrics", label: "Pediatrics" },
  { value: "obstetrics_gynecology", label: "Obstetrics & Gynecology" },
  { value: "surgery", label: "General Surgery" },
  { value: "orthopedics", label: "Orthopedics" },
  { value: "dermatology", label: "Dermatology" },
  { value: "ophthalmology", label: "Ophthalmology" },
  { value: "ent", label: "ENT (Ear, Nose & Throat)" },
  { value: "psychiatry", label: "Psychiatry" },
  { value: "neurology", label: "Neurology" },
  { value: "internal_medicine", label: "Internal Medicine" },
  { value: "family_medicine", label: "Family Medicine" },
  { value: "emergency_medicine", label: "Emergency Medicine" },
  { value: "radiology", label: "Radiology" },
  { value: "pathology", label: "Pathology" },
  { value: "anesthesiology", label: "Anesthesiology" },
  { value: "urology", label: "Urology" },
  { value: "nephrology", label: "Nephrology" },
  { value: "endocrinology", label: "Endocrinology" },
  { value: "pulmonology", label: "Pulmonology" },
  { value: "gastroenterology", label: "Gastroenterology" },
  { value: "oncology", label: "Oncology" },
  { value: "hematology", label: "Hematology" },
  { value: "infectious_disease", label: "Infectious Disease" },
  { value: "rheumatology", label: "Rheumatology" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "nursing", label: "Nursing" },
  { value: "physiotherapy", label: "Physiotherapy" },
  { value: "dentistry", label: "Dentistry" },
  { value: "other", label: "Other" },
];

const LANGUAGES = [
  { value: "english", label: "English" },
  { value: "pidgin", label: "Pidgin English" },
  { value: "hausa", label: "Hausa" },
  { value: "yoruba", label: "Yoruba" },
  { value: "igbo", label: "Igbo" },
];

const XPAProviderSettings = ({ providerId, providerName }: XPAProviderSettingsProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [settingsId, setSettingsId] = useState<string | null>(null);

  const [specialty, setSpecialty] = useState("general_practice");
  const [customPrompt, setCustomPrompt] = useState("");
  const [defaultLanguage, setDefaultLanguage] = useState("english");
  const [facilityName, setFacilityName] = useState("");
  const [facilityAddress, setFacilityAddress] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      const { data, error } = await supabase
        .from("provider_settings" as any)
        .select("*")
        .eq("provider_id", providerId)
        .maybeSingle();

      if (data) {
        const d = data as any;
        setSettingsId(d.id);
        setSpecialty(d.specialty || "general_practice");
        setCustomPrompt(d.custom_prompt || "");
        setDefaultLanguage(d.default_language || "english");
        setFacilityName(d.facility_name || "");
        setFacilityAddress(d.facility_address || "");
      }
      setIsLoading(false);
    };
    fetchSettings();
  }, [providerId]);

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const payload = {
        provider_id: providerId,
        specialty,
        custom_prompt: customPrompt || null,
        default_language: defaultLanguage,
        facility_name: facilityName || null,
        facility_address: facilityAddress || null,
      };

      if (settingsId) {
        const { error } = await supabase
          .from("provider_settings" as any)
          .update(payload)
          .eq("id", settingsId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("provider_settings" as any)
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        setSettingsId((data as any).id);
      }

      toast({ title: "xPA settings saved ✓" });
    } catch (err: any) {
      toast({ title: "Failed to save settings", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings2 className="w-6 h-6 text-primary" />
          xPA Settings
        </h1>
        <p className="text-muted-foreground mt-1">
          Customize how your AI co-pilot behaves during consultations
        </p>
      </div>

      {/* Specialty */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="w-4 h-4" />
            Specialty
          </CardTitle>
          <CardDescription>
            xPA will tailor differential diagnoses, treatment plans, and drug recommendations to your specialty
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={specialty} onValueChange={setSpecialty}>
            <SelectTrigger>
              <SelectValue placeholder="Select your specialty" />
            </SelectTrigger>
            <SelectContent>
              {SPECIALTIES.map(s => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Custom Prompt */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="w-4 h-4" />
            Custom AI Instructions
          </CardTitle>
          <CardDescription>
            Write plain-language instructions to tune xPA's behavior for your practice context
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder='e.g. "I work in a rural PHC. Most patients present with malaria, typhoid, and hypertension. Always suggest affordable generic drugs. Prioritize WHO Essential Medicines List."'
            rows={5}
            className="text-sm"
          />
          <p className="text-xs text-muted-foreground mt-2">
            This prompt is prepended to every xPA request. Be specific about your clinical context.
          </p>
        </CardContent>
      </Card>

      {/* Default Language */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Languages className="w-4 h-4" />
            Default Patient Language
          </CardTitle>
          <CardDescription>
            Patient instructions, prescriptions, and referral summaries will default to this language
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={defaultLanguage} onValueChange={setDefaultLanguage}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map(l => (
                <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Facility Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="w-4 h-4" />
            Facility Information
          </CardTitle>
          <CardDescription>
            Auto-fills referral letters and clinical documentation headers
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="facility-name">Facility Name</Label>
            <Input
              id="facility-name"
              value={facilityName}
              onChange={(e) => setFacilityName(e.target.value)}
              placeholder="e.g. Apex Medical Centre"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="facility-address">Facility Address</Label>
            <Input
              id="facility-address"
              value={facilityAddress}
              onChange={(e) => setFacilityAddress(e.target.value)}
              placeholder="e.g. 15 Marina Road, Lagos Island, Lagos"
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={saveSettings} disabled={isSaving} className="gap-2">
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save xPA Settings
        </Button>
      </div>
    </div>
  );
};

export default XPAProviderSettings;
