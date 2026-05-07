import IconBadge from "@/components/ui/IconBadge";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import EHRTrustDashboard from "@/components/dashboard/ehr-trust/EHRTrustDashboard";
import {
  FileHeart, Shield, Share2, Lock, Bot, ClipboardList,
  Pill, FlaskConical, Stethoscope, Heart, AlertTriangle, UserPlus,
  Droplets, Dna, Activity, Ruler, Weight, Loader2,
} from "lucide-react";

type PatientHealthData = {
  blood_group: string | null;
  genotype: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  date_of_birth: string | null;
  gender: string | null;
};

const recordCategories = [
  { icon: Stethoscope, label: "Consultations", count: 0, description: "Doctor visits and specialist consultations" },
  { icon: FlaskConical, label: "Lab Results", count: 0, description: "Blood work, scans, and diagnostic tests" },
  { icon: Pill, label: "Prescriptions", count: 0, description: "Current and past medications" },
  { icon: Heart, label: "Vitals History", count: 0, description: "Blood pressure, heart rate, BMI records" },
  { icon: ClipboardList, label: "Medical History", count: 0, description: "Conditions, allergies, and surgeries" },
];

const calculateBMI = (heightCm: number | null, weightKg: number | null) => {
  if (!heightCm || !weightKg || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  return (weightKg / (heightM * heightM)).toFixed(1);
};

const getBMICategory = (bmi: string | null) => {
  if (!bmi) return null;
  const val = parseFloat(bmi);
  if (val < 18.5) return { label: "Underweight", color: "bg-amber-500/10 text-amber-700 border-amber-500/20" };
  if (val < 25) return { label: "Normal", color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" };
  if (val < 30) return { label: "Overweight", color: "bg-amber-500/10 text-amber-700 border-amber-500/20" };
  return { label: "Obese", color: "bg-red-500/10 text-red-700 border-red-500/20" };
};

const DashboardRecords = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [consentEnabled, setConsentEnabled] = useState(false);
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [healthData, setHealthData] = useState<PatientHealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPatientData = async () => {
      if (!user) return;
      setIsLoading(true);
      const { data } = await supabase
        .from('patients')
        .select('blood_group, genotype, allergies, chronic_conditions, height_cm, weight_kg, date_of_birth, gender')
        .eq('user_id', user.id)
        .maybeSingle();
      setHasProfile(!!data);
      if (data) setHealthData(data as PatientHealthData);
      setIsLoading(false);
    };
    fetchPatientData();
  }, [user]);

  const handleConsentToggle = (checked: boolean) => {
    setConsentEnabled(checked);
    toast({
      title: checked ? "Sharing Enabled" : "Sharing Disabled",
      description: checked
        ? "Your verified healthcare providers can now access your records during consultations."
        : "Your records are now private. Providers cannot access them.",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (hasProfile === false) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">imisiRecord</h1>
          <p className="text-muted-foreground mt-1">Your AI-powered electronic medical record</p>
        </div>
        <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800">
          <CardContent className="p-8 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>
            <h3 className="text-xl font-semibold text-foreground">Patient Profile Required</h3>
            <p className="text-muted-foreground max-w-md">
              To access your health records, you need to create a patient profile first. This helps us securely link your medical data to your account.
            </p>
            <Button onClick={() => navigate("/dashboard")} className="mt-2">
              <UserPlus className="w-4 h-4 mr-2" />
              Create Patient Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const bmi = calculateBMI(healthData?.height_cm ?? null, healthData?.weight_kg ?? null);
  const bmiCategory = getBMICategory(bmi);
  const hasAnyHealthData = healthData && (healthData.blood_group || healthData.genotype || healthData.allergies || healthData.chronic_conditions || healthData.height_cm || healthData.weight_kg);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">imisiRecord</h1>
        <p className="text-muted-foreground mt-1">Your AI-powered electronic medical record</p>
      </div>

      {/* Health Snapshot */}
      {hasAnyHealthData ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileHeart className="w-5 h-5 text-primary" />
              Health Snapshot
            </CardTitle>
            <CardDescription>Key health information from your verified medical records</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {healthData?.blood_group && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20">
                  <div className="w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                    <Droplets className="w-4 h-4 text-red-500" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">Blood Group</p>
                    <p className="text-base font-bold text-foreground">{healthData.blood_group}</p>
                  </div>
                </div>
              )}
              {healthData?.genotype && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20">
                  <div className="w-9 h-9 rounded-full bg-violet-500/10 flex items-center justify-center shrink-0">
                    <Dna className="w-4 h-4 text-violet-500" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">Genotype</p>
                    <p className="text-base font-bold text-foreground">{healthData.genotype}</p>
                  </div>
                </div>
              )}
              {bmi && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20">
                  <div className="w-9 h-9 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                    <Activity className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">BMI</p>
                    <div className="flex items-center gap-1.5">
                      <p className="text-base font-bold text-foreground">{bmi}</p>
                      {bmiCategory && (
                        <Badge className={`text-[9px] px-1.5 py-0 ${bmiCategory.color}`}>{bmiCategory.label}</Badge>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {healthData?.height_cm && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20">
                  <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                    <Ruler className="w-4 h-4 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">Height</p>
                    <p className="text-base font-bold text-foreground">{healthData.height_cm} cm</p>
                  </div>
                </div>
              )}
              {healthData?.weight_kg && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20">
                  <div className="w-9 h-9 rounded-full bg-orange-500/10 flex items-center justify-center shrink-0">
                    <Weight className="w-4 h-4 text-orange-500" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">Weight</p>
                    <p className="text-base font-bold text-foreground">{healthData.weight_kg} kg</p>
                  </div>
                </div>
              )}
            </div>

            {/* Allergies & Chronic Conditions Alerts */}
            {(healthData?.allergies || healthData?.chronic_conditions) && (
              <div className="grid gap-3 sm:grid-cols-2 mt-4">
                {healthData.allergies && (
                  <div className="flex items-start gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-800">
                    <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">Allergies</p>
                      <p className="text-sm text-foreground mt-0.5">{healthData.allergies}</p>
                    </div>
                  </div>
                )}
                {healthData.chronic_conditions && (
                  <div className="flex items-start gap-3 p-3 rounded-lg border border-rose-200 bg-rose-50/50 dark:bg-rose-950/20 dark:border-rose-800">
                    <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center shrink-0">
                      <Heart className="w-4 h-4 text-rose-600" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider">Chronic Conditions</p>
                      <p className="text-sm text-foreground mt-0.5">{healthData.chronic_conditions}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
              <Shield className="w-4 h-4 shrink-0 mt-0.5" />
              <p>Health data is populated from verified provider records to ensure accuracy and reliability.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
              <FileHeart className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="font-medium text-foreground">No Health Data Yet</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Your health snapshot (blood group, genotype, allergies, vitals) will appear here once verified by a healthcare provider through imisi Health services.
            </p>
          </CardContent>
        </Card>
      )}

      {/* AI-Powered Banner */}
      <Card className="border-rose-200 bg-rose-50/50 dark:bg-rose-950/20 dark:border-rose-800">
        <CardContent className="p-6 flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6 text-rose-600" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">AI-Powered Health Records</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Your medical records are intelligently organized and summarized by AI, making it easy for you and your providers to understand your health journey at a glance.
            </p>
            <Badge className="mt-2 bg-rose-500/10 text-rose-600 border-rose-500/20">Coming Soon</Badge>
          </div>
        </CardContent>
      </Card>

      <EHRTrustDashboard embeddedInImisiRecord />

      {/* Consent Control */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Share2 className="w-5 h-5 text-primary" />
            Provider Access Consent
          </CardTitle>
          <CardDescription>
            Control whether your healthcare providers can access your medical records during consultations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/30">
            <div className="flex items-center gap-3">
              {consentEnabled ? (
                <Share2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <Lock className="w-5 h-5 text-muted-foreground" />
              )}
              <div>
                <Label htmlFor="consent-toggle" className="text-sm font-medium cursor-pointer">
                  {consentEnabled ? "Sharing with verified providers" : "Records are private"}
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {consentEnabled
                    ? "Only your assigned providers during active consultations"
                    : "No provider can view your records"}
                </p>
              </div>
            </div>
            <Switch
              id="consent-toggle"
              checked={consentEnabled}
              onCheckedChange={handleConsentToggle}
            />
          </div>

          <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
            <Shield className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              Your data is encrypted and protected. Only verified providers you've consulted with can access your records, and only when consent is enabled.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Record Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your Health Records</CardTitle>
          <CardDescription>Browse and manage your medical records by category</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {recordCategories.map((cat) => (
              <div
                key={cat.label}
                className="flex items-start gap-3 p-4 rounded-lg border border-border hover:bg-muted/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <cat.icon className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-sm">{cat.label}</h4>
                    <Badge variant="secondary" className="text-xs">{cat.count}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{cat.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground mb-3">
              Records will be populated as you use imisi Health services
            </p>
            <Button variant="outline" disabled>
              <FileHeart className="w-4 h-4 mr-2" />
              Upload Records (Coming Soon)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardRecords;
