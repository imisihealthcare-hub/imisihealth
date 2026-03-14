import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { User, Loader2 } from "lucide-react";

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

const DashboardProfile = () => {
  const { toast } = useToast();
  const { user } = useAuth();

  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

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
        setFullName(patient.full_name);
        setAddress(patient.address || "");
        setPhoneNumber(patient.phone_number);
        setNokFullName(patient.nok_full_name);
        setNokAddress(patient.nok_address);
        setNokPhoneNumber(patient.nok_phone_number);
      }
      setIsLoading(false);
    };
    fetchPatient();
  }, [user]);

  const handleSave = async () => {
    if (!user || !patientData) return;
    setIsSaving(true);

    try {
      const { error } = await supabase
        .from("patients")
        .update({
          full_name: fullName,
          address,
          phone_number: phoneNumber,
          nok_full_name: nokFullName,
          nok_address: nokAddress,
          nok_phone_number: nokPhoneNumber,
        })
        .eq("id", patientData.id);

      if (error) throw error;

      setPatientData({
        ...patientData,
        full_name: fullName,
        address,
        phone_number: phoneNumber,
        nok_full_name: nokFullName,
        nok_address: nokAddress,
        nok_phone_number: nokPhoneNumber,
      });

      toast({ title: "Profile updated", description: "Your information has been saved." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to update profile", variant: "destructive" });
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

  if (!patientData) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No patient profile found. Please complete registration first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
        <p className="text-muted-foreground mt-1">Manage your personal information</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-6 h-6 text-primary" />
            </div>
            <div>
              <CardTitle>{fullName}</CardTitle>
              <CardDescription>{user?.email}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Personal Information</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nin">NIN</Label>
                <Input id="nin" value={patientData.nin || ""} disabled className="bg-muted" />
                <p className="text-xs text-muted-foreground">NIN cannot be changed</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input id="phoneNumber" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-semibold text-foreground">Next of Kin</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="nokFullName">Full Name</Label>
                <Input id="nokFullName" value={nokFullName} onChange={(e) => setNokFullName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nokPhoneNumber">Phone Number</Label>
                <Input id="nokPhoneNumber" value={nokPhoneNumber} onChange={(e) => setNokPhoneNumber(e.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="nokAddress">Address</Label>
                <Input id="nokAddress" value={nokAddress} onChange={(e) => setNokAddress(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border">
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardProfile;
