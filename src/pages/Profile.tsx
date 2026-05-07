import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, User, Building2, Loader2, CheckCircle, Clock, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type PatientData = {
  id: string;
  full_name: string;
  nin: string;
  address: string;
  phone_number: string;
  nok_full_name: string;
  nok_address: string;
  nok_phone_number: string;
};

type ProviderData = {
  id: string;
  full_name: string;
  nin: string;
  address: string;
  phone_number: string;
  provider_type: string;
  verification_status: string;
  license_url: string | null;
};

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isLoading: authLoading, signOut } = useAuth();
  
  const [userType, setUserType] = useState<"patient" | "provider" | null>(null);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [providerData, setProviderData] = useState<ProviderData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Form states
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [nokFullName, setNokFullName] = useState("");
  const [nokAddress, setNokAddress] = useState("");
  const [nokPhoneNumber, setNokPhoneNumber] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      navigate(`/patient-auth?redirect=${encodeURIComponent("/profile")}`, { replace: true });
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;
      
      setIsLoading(true);
      
      // Try to fetch patient data first
      const { data: patient, error: patientError } = await supabase
        .from("patients")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (patient) {
        setUserType("patient");
        setPatientData(patient);
        setFullName(patient.full_name);
        setAddress(patient.address);
        setPhoneNumber(patient.phone_number);
        setNokFullName(patient.nok_full_name);
        setNokAddress(patient.nok_address);
        setNokPhoneNumber(patient.nok_phone_number);
        setIsLoading(false);
        return;
      }
      
      // If not a patient, try provider
      const { data: provider, error: providerError } = await supabase
        .from("providers")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (provider) {
        setUserType("provider");
        setProviderData(provider);
        setFullName(provider.full_name);
        setAddress(provider.address);
        setPhoneNumber(provider.phone_number);
        setIsLoading(false);
        return;
      }
      
      setIsLoading(false);
    };
    
    fetchUserData();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    
    setIsSaving(true);
    
    try {
      if (userType === "patient" && patientData) {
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
      } else if (userType === "provider" && providerData) {
        const { error } = await supabase
          .from("providers")
          .update({
            full_name: fullName,
            address,
            phone_number: phoneNumber,
          })
          .eq("id", providerData.id);
        
        if (error) throw error;
        
        setProviderData({
          ...providerData,
          full_name: fullName,
          address,
          phone_number: phoneNumber,
        });
      }
      
      toast({
        title: "Profile updated",
        description: "Your information has been saved successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const getVerificationBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
            <CheckCircle className="w-3 h-3 mr-1" />
            Verified
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-red-500/10 text-red-600 border-red-500/20">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return (
          <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
            <Clock className="w-3 h-3 mr-1" />
            Pending Review
          </Badge>
        );
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!userType) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>No Profile Found</CardTitle>
            <CardDescription>
              We couldn't find a patient or provider profile linked to your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/")} className="w-full">
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="container max-w-2xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                {userType === "patient" ? (
                  <User className="w-6 h-6 text-primary" />
                ) : (
                  <Building2 className="w-6 h-6 text-primary" />
                )}
              </div>
              <div className="flex-1">
                <CardTitle className="flex items-center gap-2">
                  {userType === "patient" ? "Patient Profile" : "Provider Profile"}
                  {userType === "provider" && providerData && (
                    getVerificationBadge(providerData.verification_status)
                  )}
                </CardTitle>
                <CardDescription>
                  {user?.email}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Personal Information</h3>
              
              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="nin">NIN (National Identification Number)</Label>
                  <Input
                    id="nin"
                    value={userType === "patient" ? patientData?.nin : providerData?.nin}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">NIN cannot be changed</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Provider-specific fields */}
            {userType === "provider" && providerData && (
              <div className="space-y-4 pt-4 border-t border-border">
                <h3 className="font-semibold text-foreground">Provider Information</h3>
                
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label>Provider Type</Label>
                    <Input
                      value={providerData.provider_type.charAt(0).toUpperCase() + providerData.provider_type.slice(1)}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                  
                  {providerData.license_url && (
                    <div className="space-y-2">
                      <Label>License Document</Label>
                      <a 
                        href={providerData.license_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline text-sm"
                      >
                        View uploaded license
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Next of Kin - Patient only */}
            {userType === "patient" && (
              <div className="space-y-4 pt-4 border-t border-border">
                <h3 className="font-semibold text-foreground">Next of Kin Information</h3>
                
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nokFullName">Full Name</Label>
                    <Input
                      id="nokFullName"
                      value={nokFullName}
                      onChange={(e) => setNokFullName(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="nokAddress">Address</Label>
                    <Input
                      id="nokAddress"
                      value={nokAddress}
                      onChange={(e) => setNokAddress(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="nokPhoneNumber">Phone Number</Label>
                    <Input
                      id="nokPhoneNumber"
                      value={nokPhoneNumber}
                      onChange={(e) => setNokPhoneNumber(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-border">
              <Button onClick={handleSave} disabled={isSaving} className="flex-1">
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
              <Button variant="outline" onClick={handleSignOut}>
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
