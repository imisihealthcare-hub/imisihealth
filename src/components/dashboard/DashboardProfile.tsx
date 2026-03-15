import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  User, Loader2, Pencil, X, MapPin, Phone, Users, Mail,
  Heart, Droplets, Dna, AlertTriangle, Activity, Ruler,
  Weight, Calendar, UserCircle, Save, FileHeart,
} from "lucide-react";

type PatientData = {
  id: string;
  full_name: string;
  nin: string | null;
  address: string | null;
  phone_number: string;
  nok_full_name: string;
  nok_address: string;
  nok_phone_number: string;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  genotype: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  height_cm: number | null;
  weight_kg: number | null;
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENOTYPES = ["AA", "AS", "AC", "SS", "SC", "CC"];
const GENDERS = ["Male", "Female", "Other"];

const InfoRow = ({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ElementType }) => (
  <div className="flex items-start gap-3 py-3 border-b border-border/50 last:border-0">
    {Icon && (
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-primary" />
      </div>
    )}
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-foreground">{value || "—"}</p>
    </div>
  </div>
);

const calculateBMI = (heightCm: number | null, weightKg: number | null) => {
  if (!heightCm || !weightKg || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return bmi.toFixed(1);
};

const getBMICategory = (bmi: string | null) => {
  if (!bmi) return null;
  const val = parseFloat(bmi);
  if (val < 18.5) return { label: "Underweight", color: "bg-amber-500/10 text-amber-700 border-amber-500/20" };
  if (val < 25) return { label: "Normal", color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" };
  if (val < 30) return { label: "Overweight", color: "bg-amber-500/10 text-amber-700 border-amber-500/20" };
  return { label: "Obese", color: "bg-red-500/10 text-red-700 border-red-500/20" };
};

const calculateAge = (dob: string | null) => {
  if (!dob) return null;
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

const DashboardProfile = () => {
  const { toast } = useToast();
  const { user } = useAuth();

  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form state
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [nokFullName, setNokFullName] = useState("");
  const [nokAddress, setNokAddress] = useState("");
  const [nokPhoneNumber, setNokPhoneNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [genotype, setGenotype] = useState("");
  const [allergies, setAllergies] = useState("");
  const [chronicConditions, setChronicConditions] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");

  useEffect(() => {
    const fetchPatient = async () => {
      if (!user) return;
      setIsLoading(true);
      const { data: patient } = await supabase
        .from("patients")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (patient) {
        setPatientData(patient as PatientData);
        populateForm(patient as PatientData);
      }
      setIsLoading(false);
    };
    fetchPatient();
  }, [user]);

  const populateForm = (data: PatientData) => {
    setFullName(data.full_name);
    setAddress(data.address || "");
    setPhoneNumber(data.phone_number);
    setNokFullName(data.nok_full_name);
    setNokAddress(data.nok_address);
    setNokPhoneNumber(data.nok_phone_number);
    setDateOfBirth(data.date_of_birth || "");
    setGender(data.gender || "");
    setBloodGroup(data.blood_group || "");
    setGenotype(data.genotype || "");
    setAllergies(data.allergies || "");
    setChronicConditions(data.chronic_conditions || "");
    setHeightCm(data.height_cm?.toString() || "");
    setWeightKg(data.weight_kg?.toString() || "");
  };

  const handleCancelEdit = () => {
    if (patientData) populateForm(patientData);
    setIsEditing(false);
  };

  const getUpdates = () => ({
    full_name: fullName,
    address,
    phone_number: phoneNumber,
    nok_full_name: nokFullName,
    nok_address: nokAddress,
    nok_phone_number: nokPhoneNumber,
  });

  const handleSave = async () => {
    if (!user || !patientData) return;
    if (!fullName || !phoneNumber || !nokFullName || !nokAddress || !nokPhoneNumber) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const updates = getUpdates();
      const { error } = await supabase.from("patients").update(updates).eq("id", patientData.id);
      if (error) throw error;
      const updated = { ...patientData, ...updates } as PatientData;
      setPatientData(updated);
      setIsEditing(false);
      toast({ title: "Profile updated", description: "Your health profile has been saved." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to update profile", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreate = async () => {
    if (!user) return;
    if (!fullName || !phoneNumber || !nokFullName || !nokAddress || !nokPhoneNumber) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from("patients")
        .insert({ user_id: user.id, ...getUpdates() })
        .select()
        .single();
      if (error) throw error;
      setPatientData(data as PatientData);
      toast({ title: "Profile created", description: "Your health profile has been set up." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to create profile", variant: "destructive" });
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

  // Shared form sections used by both create and edit
  const renderHealthFields = () => (
    <div className="space-y-4 pt-4 border-t border-border">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Health Information</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Date of Birth</Label>
          <Input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Gender</Label>
          <Select value={gender} onValueChange={setGender}>
            <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
            <SelectContent>
              {GENDERS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Blood Group</Label>
          <Select value={bloodGroup} onValueChange={setBloodGroup}>
            <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
            <SelectContent>
              {BLOOD_GROUPS.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Genotype</Label>
          <Select value={genotype} onValueChange={setGenotype}>
            <SelectTrigger><SelectValue placeholder="Select genotype" /></SelectTrigger>
            <SelectContent>
              {GENOTYPES.map(gt => <SelectItem key={gt} value={gt}>{gt}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Height (cm)</Label>
          <Input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder="e.g. 170" />
        </div>
        <div className="space-y-2">
          <Label>Weight (kg)</Label>
          <Input type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="e.g. 70" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Known Allergies</Label>
          <Input value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="e.g. Penicillin, Peanuts" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Chronic Conditions</Label>
          <Input value={chronicConditions} onChange={(e) => setChronicConditions(e.target.value)} placeholder="e.g. Diabetes, Hypertension" />
        </div>
      </div>
    </div>
  );

  const renderPersonalFields = () => (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Personal Information</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Full Name *</Label>
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" />
        </div>
        <div className="space-y-2">
          <Label>Phone Number *</Label>
          <Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="e.g. 08012345678" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Address</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Enter your address" />
        </div>
      </div>
    </div>
  );

  const renderNokFields = () => (
    <div className="space-y-4 pt-4 border-t border-border">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Next of Kin *</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Full Name</Label>
          <Input value={nokFullName} onChange={(e) => setNokFullName(e.target.value)} placeholder="Next of kin name" />
        </div>
        <div className="space-y-2">
          <Label>Phone Number</Label>
          <Input value={nokPhoneNumber} onChange={(e) => setNokPhoneNumber(e.target.value)} placeholder="Next of kin phone" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Address</Label>
          <Input value={nokAddress} onChange={(e) => setNokAddress(e.target.value)} placeholder="Next of kin address" />
        </div>
      </div>
    </div>
  );

  // New user — show creation form
  if (!patientData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Complete Your Health Profile</h1>
          <p className="text-muted-foreground mt-1">Fill in your details to set up your electronic medical record</p>
        </div>
        <Card>
          <CardContent className="pt-6 space-y-6">
            {renderPersonalFields()}
            {renderHealthFields()}
            {renderNokFields()}
            <Button onClick={handleCreate} disabled={isSaving} className="mt-2">
              {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating...</> : "Create Health Profile"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const bmi = calculateBMI(patientData.height_cm, patientData.weight_kg);
  const bmiCategory = getBMICategory(bmi);
  const age = calculateAge(patientData.date_of_birth);

  // Existing user — EMR summary view
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FileHeart className="w-6 h-6 text-primary" />
            Health Profile
          </h1>
          <p className="text-muted-foreground mt-1">Your electronic medical record summary</p>
        </div>
        {!isEditing && (
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} className="gap-2">
            <Pencil className="w-4 h-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {isEditing ? (
        /* Edit Mode */
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Edit Health Profile</CardTitle>
              <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {renderPersonalFields()}
            {patientData.nin && (
              <div className="space-y-2">
                <Label>NIN</Label>
                <Input value={patientData.nin} disabled className="bg-muted" />
                <p className="text-xs text-muted-foreground">NIN cannot be changed</p>
              </div>
            )}
            {renderNokFields()}

            {/* Health data notice */}
            <div className="flex items-start gap-3 p-4 rounded-lg border border-border bg-muted/30">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Health data is managed by verified providers</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Your blood group, genotype, allergies, and other medical information are populated automatically from verified health records as you access services through imisi Health. This ensures your health data remains trustworthy and reliable.
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-border">
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> Save Changes</>}
              </Button>
              <Button variant="outline" onClick={handleCancelEdit}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Read-Only EMR Summary */
        <>
          {/* Patient Header */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-8 h-8 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold text-foreground">{patientData.full_name}</h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {user?.email}
                    </span>
                    {age !== null && (
                      <Badge variant="secondary" className="text-xs">{age} years old</Badge>
                    )}
                    {patientData.gender && (
                      <Badge variant="outline" className="text-xs">{patientData.gender}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Health Stats */}
          {(patientData.blood_group || patientData.genotype || bmi) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {patientData.blood_group && (
                <Card>
                  <CardContent className="p-4 text-center">
                    <Droplets className="w-5 h-5 text-red-500 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">Blood Group</p>
                    <p className="text-lg font-bold text-foreground">{patientData.blood_group}</p>
                  </CardContent>
                </Card>
              )}
              {patientData.genotype && (
                <Card>
                  <CardContent className="p-4 text-center">
                    <Dna className="w-5 h-5 text-violet-500 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">Genotype</p>
                    <p className="text-lg font-bold text-foreground">{patientData.genotype}</p>
                  </CardContent>
                </Card>
              )}
              {bmi && (
                <Card>
                  <CardContent className="p-4 text-center">
                    <Activity className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">BMI</p>
                    <p className="text-lg font-bold text-foreground">{bmi}</p>
                    {bmiCategory && (
                      <Badge className={`text-[10px] mt-1 ${bmiCategory.color}`}>{bmiCategory.label}</Badge>
                    )}
                  </CardContent>
                </Card>
              )}
              {patientData.height_cm && patientData.weight_kg && (
                <Card>
                  <CardContent className="p-4 text-center">
                    <Ruler className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">Height / Weight</p>
                    <p className="text-sm font-bold text-foreground">{patientData.height_cm}cm / {patientData.weight_kg}kg</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Alerts: Allergies & Chronic Conditions */}
          {(patientData.allergies || patientData.chronic_conditions) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {patientData.allergies && (
                <Card className="border-amber-200 dark:border-amber-800">
                  <CardContent className="p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">Allergies</p>
                      <p className="text-sm text-foreground mt-0.5">{patientData.allergies}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
              {patientData.chronic_conditions && (
                <Card className="border-rose-200 dark:border-rose-800">
                  <CardContent className="p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-rose-500/10 flex items-center justify-center shrink-0">
                      <Heart className="w-4 h-4 text-rose-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider">Chronic Conditions</p>
                      <p className="text-sm text-foreground mt-0.5">{patientData.chronic_conditions}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Personal Information */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoRow label="Full Name" value={patientData.full_name} icon={User} />
              <InfoRow label="Phone Number" value={patientData.phone_number} icon={Phone} />
              <InfoRow label="Address" value={patientData.address || ""} icon={MapPin} />
              {patientData.date_of_birth && (
                <InfoRow label="Date of Birth" value={new Date(patientData.date_of_birth).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" })} icon={Calendar} />
              )}
              {patientData.gender && (
                <InfoRow label="Gender" value={patientData.gender} icon={UserCircle} />
              )}
              {patientData.nin && <InfoRow label="NIN" value={patientData.nin} />}
            </CardContent>
          </Card>

          {/* Health Details */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Health Details</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoRow label="Blood Group" value={patientData.blood_group || ""} icon={Droplets} />
              <InfoRow label="Genotype" value={patientData.genotype || ""} icon={Dna} />
              <InfoRow label="Height" value={patientData.height_cm ? `${patientData.height_cm} cm` : ""} icon={Ruler} />
              <InfoRow label="Weight" value={patientData.weight_kg ? `${patientData.weight_kg} kg` : ""} icon={Weight} />
              <InfoRow label="Allergies" value={patientData.allergies || ""} icon={AlertTriangle} />
              <InfoRow label="Chronic Conditions" value={patientData.chronic_conditions || ""} icon={Heart} />
            </CardContent>
          </Card>

          {/* Next of Kin */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Next of Kin</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoRow label="Full Name" value={patientData.nok_full_name} icon={Users} />
              <InfoRow label="Phone Number" value={patientData.nok_phone_number} icon={Phone} />
              <InfoRow label="Address" value={patientData.nok_address} icon={MapPin} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default DashboardProfile;
