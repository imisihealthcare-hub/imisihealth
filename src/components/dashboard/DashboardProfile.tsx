import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { User, Loader2, Pencil, X, MapPin, Phone, Users, Mail } from "lucide-react";

type PatientData = {
  id: string;
  full_name: string;
  nin: string | null;
  address: string | null;
  phone_number: string;
  nok_full_name: string;
  nok_address: string;
  nok_phone_number: string;
};

const InfoRow = ({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ElementType }) => (
  <div className="flex items-start gap-3 py-3 border-b border-border/50 last:border-0">
    {Icon && (
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-primary" />
      </div>
    )}
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-foreground truncate">{value || "—"}</p>
    </div>
  </div>
);

const DashboardProfile = () => {
  const { toast } = useToast();
  const { user } = useAuth();

  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [nokFullName, setNokFullName] = useState("");
  const [nokAddress, setNokAddress] = useState("");
  const [nokPhoneNumber, setNokPhoneNumber] = useState("");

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
        setPatientData(patient);
        populateForm(patient);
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
  };

  const handleCancelEdit = () => {
    if (patientData) populateForm(patientData);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!user || !patientData) return;
    if (!fullName || !phoneNumber || !nokFullName || !nokAddress || !nokPhoneNumber) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const updates = {
        full_name: fullName,
        address,
        phone_number: phoneNumber,
        nok_full_name: nokFullName,
        nok_address: nokAddress,
        nok_phone_number: nokPhoneNumber,
      };
      const { error } = await supabase.from("patients").update(updates).eq("id", patientData.id);
      if (error) throw error;
      const updated = { ...patientData, ...updates };
      setPatientData(updated);
      setIsEditing(false);
      toast({ title: "Profile updated", description: "Your information has been saved." });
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
        .insert({
          user_id: user.id,
          full_name: fullName,
          address,
          phone_number: phoneNumber,
          nok_full_name: nokFullName,
          nok_address: nokAddress,
          nok_phone_number: nokPhoneNumber,
        })
        .select()
        .single();
      if (error) throw error;
      setPatientData(data);
      toast({ title: "Profile created", description: "Your patient profile has been set up." });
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

  // New user — show creation form
  if (!patientData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Complete Your Profile</h1>
          <p className="text-muted-foreground mt-1">Fill in your details to get started</p>
        </div>
        <Card>
          <CardContent className="pt-6 space-y-6">
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Personal Information</h3>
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
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="font-semibold text-foreground">Next of Kin *</h3>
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
            <Button onClick={handleCreate} disabled={isSaving}>
              {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating...</> : "Create Profile"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Existing user — read-only view with edit toggle
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground mt-1">Your personal information</p>
        </div>
        {!isEditing && (
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} className="gap-2">
            <Pencil className="w-4 h-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Profile Header Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-7 h-7 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">{patientData.full_name}</CardTitle>
              <CardDescription className="flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {user?.email}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {isEditing ? (
        /* Edit Mode */
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Edit Information</CardTitle>
              <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Personal Information</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number *</Label>
                  <Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Address</Label>
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} />
                </div>
                {patientData.nin && (
                  <div className="space-y-2">
                    <Label>NIN</Label>
                    <Input value={patientData.nin} disabled className="bg-muted" />
                    <p className="text-xs text-muted-foreground">NIN cannot be changed</p>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Next of Kin</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input value={nokFullName} onChange={(e) => setNokFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number *</Label>
                  <Input value={nokPhoneNumber} onChange={(e) => setNokPhoneNumber(e.target.value)} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Address *</Label>
                  <Input value={nokAddress} onChange={(e) => setNokAddress(e.target.value)} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : "Save Changes"}
              </Button>
              <Button variant="outline" onClick={handleCancelEdit}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Read-Only View */
        <>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoRow label="Full Name" value={patientData.full_name} icon={User} />
              <InfoRow label="Phone Number" value={patientData.phone_number} icon={Phone} />
              <InfoRow label="Address" value={patientData.address || ""} icon={MapPin} />
              {patientData.nin && <InfoRow label="NIN" value={patientData.nin} />}
            </CardContent>
          </Card>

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
