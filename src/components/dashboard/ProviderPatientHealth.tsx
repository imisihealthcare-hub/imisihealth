import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search, Loader2, Droplets, Dna, AlertTriangle, Heart,
  Ruler, Weight, Save, UserSearch, FileHeart, Shield, CheckCircle,
} from "lucide-react";

type PatientResult = {
  id: string;
  full_name: string;
  phone_number: string;
  blood_group: string | null;
  genotype: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  date_of_birth: string | null;
  gender: string | null;
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENOTYPES = ["AA", "AS", "AC", "SS", "SC", "CC"];

const ProviderPatientHealth = () => {
  const { toast } = useToast();

  const [searchPhone, setSearchPhone] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PatientResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [selectedPatient, setSelectedPatient] = useState<PatientResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form state for health data
  const [bloodGroup, setBloodGroup] = useState("");
  const [genotype, setGenotype] = useState("");
  const [allergies, setAllergies] = useState("");
  const [chronicConditions, setChronicConditions] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");

  const handleSearch = async () => {
    if (!searchPhone || searchPhone.trim().length < 4) {
      toast({ title: "Invalid search", description: "Enter at least 4 digits of the patient's phone number.", variant: "destructive" });
      return;
    }
    setIsSearching(true);
    setHasSearched(true);
    setSelectedPatient(null);
    setSaveSuccess(false);
    try {
      const { data, error } = await supabase.functions.invoke("manage-patient-health", {
        body: { action: "search", phone_number: searchPhone.trim() },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setSearchResults(data.patients || []);
    } catch (err: any) {
      toast({ title: "Search failed", description: err.message, variant: "destructive" });
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectPatient = (patient: PatientResult) => {
    setSelectedPatient(patient);
    setSaveSuccess(false);
    setBloodGroup(patient.blood_group || "");
    setGenotype(patient.genotype || "");
    setAllergies(patient.allergies || "");
    setChronicConditions(patient.chronic_conditions || "");
    setHeightCm(patient.height_cm?.toString() || "");
    setWeightKg(patient.weight_kg?.toString() || "");
  };

  const handleSave = async () => {
    if (!selectedPatient) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const { data, error } = await supabase.functions.invoke("manage-patient-health", {
        body: {
          action: "update",
          patient_id: selectedPatient.id,
          blood_group: bloodGroup || null,
          genotype: genotype || null,
          allergies: allergies || null,
          chronic_conditions: chronicConditions || null,
          height_cm: heightCm ? parseFloat(heightCm) : null,
          weight_kg: weightKg ? parseFloat(weightKg) : null,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setSaveSuccess(true);
      toast({ title: "Health record updated", description: `${selectedPatient.full_name}'s health data has been saved.` });
      // Update local state
      setSelectedPatient({
        ...selectedPatient,
        blood_group: bloodGroup || null,
        genotype: genotype || null,
        allergies: allergies || null,
        chronic_conditions: chronicConditions || null,
        height_cm: heightCm ? parseFloat(heightCm) : null,
        weight_kg: weightKg ? parseFloat(weightKg) : null,
      });
    } catch (err: any) {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <FileHeart className="w-6 h-6 text-primary" />
          Patient Health Records
        </h1>
        <p className="text-muted-foreground mt-1">Search for a patient and update their verified health data</p>
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 p-4 rounded-lg border border-border bg-muted/30">
        <Shield className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-foreground">Verified Provider Access</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Health data you enter here will be marked as provider-verified on the patient's profile. Only verified providers can update health records. All changes are logged.
          </p>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <UserSearch className="w-5 h-5 text-primary" />
            Find Patient
          </CardTitle>
          <CardDescription>Search by patient phone number to locate their record</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                placeholder="Enter patient phone number (e.g. 08012345678)"
                value={searchPhone}
                onChange={(e) => setSearchPhone(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Search className="w-4 h-4 mr-2" /> Search</>}
            </Button>
          </div>

          {/* Search Results */}
          {hasSearched && !isSearching && (
            <div className="mt-4 space-y-2">
              {searchResults.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No patients found with that phone number.</p>
              ) : (
                searchResults.map((patient) => (
                  <div
                    key={patient.id}
                    onClick={() => handleSelectPatient(patient)}
                    className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedPatient?.id === patient.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/30"
                    }`}
                  >
                    <div>
                      <p className="font-medium text-sm text-foreground">{patient.full_name}</p>
                      <p className="text-xs text-muted-foreground">{patient.phone_number}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {patient.blood_group && (
                        <Badge variant="outline" className="text-xs">{patient.blood_group}</Badge>
                      )}
                      {patient.genotype && (
                        <Badge variant="outline" className="text-xs">{patient.genotype}</Badge>
                      )}
                      {selectedPatient?.id === patient.id && (
                        <CheckCircle className="w-4 h-4 text-primary" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Health Data Form */}
      {selectedPatient && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Update Health Record — {selectedPatient.full_name}
            </CardTitle>
            <CardDescription>
              Enter or update verified health information for this patient
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {saveSuccess && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <p className="text-sm text-emerald-700 dark:text-emerald-400">Health record saved successfully.</p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-red-500" />
                  Blood Group
                </Label>
                <Select value={bloodGroup} onValueChange={setBloodGroup}>
                  <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                  <SelectContent>
                    {BLOOD_GROUPS.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Dna className="w-3.5 h-3.5 text-violet-500" />
                  Genotype
                </Label>
                <Select value={genotype} onValueChange={setGenotype}>
                  <SelectTrigger><SelectValue placeholder="Select genotype" /></SelectTrigger>
                  <SelectContent>
                    {GENOTYPES.map(gt => <SelectItem key={gt} value={gt}>{gt}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-blue-500" />
                  Height (cm)
                </Label>
                <Input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder="e.g. 170" />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Weight className="w-3.5 h-3.5 text-orange-500" />
                  Weight (kg)
                </Label>
                <Input type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="e.g. 70" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  Known Allergies
                </Label>
                <Input value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="e.g. Penicillin, Peanuts, Latex" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label className="flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                  Chronic Conditions
                </Label>
                <Input value={chronicConditions} onChange={(e) => setChronicConditions(e.target.value)} placeholder="e.g. Diabetes Type 2, Hypertension, Asthma" />
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-border">
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                ) : (
                  <><Save className="w-4 h-4 mr-2" /> Save Health Record</>
                )}
              </Button>
              <Button variant="outline" onClick={() => { setSelectedPatient(null); setSaveSuccess(false); }}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProviderPatientHealth;
