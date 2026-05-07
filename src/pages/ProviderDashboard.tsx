import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import ProviderReferralSection from "@/components/dashboard/ProviderReferralSection";
import ProviderPatientHealth from "@/components/dashboard/ProviderPatientHealth";
import ProviderAppointments from "@/components/dashboard/ProviderAppointments";
import ProviderServices from "@/components/dashboard/ProviderServices";
import ProviderAvailability from "@/components/dashboard/ProviderAvailability";
import XPAQueueDashboardV2 from "@/components/dashboard/xpa/XPAQueueDashboardV2";
import XPAProviderSettings from "@/components/dashboard/xpa/XPAProviderSettings";
import XPAChatPopup from "@/components/dashboard/xpa/XPAChatPopup";
import EHRTrustDashboard from "@/components/dashboard/ehr-trust/EHRTrustDashboard";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2,
  LayoutDashboard,
  User,
  Settings,
  FileCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  LogOut,
  Menu,
  Building2,
  Phone,
  MapPin,
  Mail,
  FileText,
  ExternalLink,
  Calendar,
  ArrowRightLeft,
  FileHeart,
  Briefcase,
  Stethoscope,
  Fingerprint,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import imisiLogo from "@/assets/imisi-logo-header-transparent.png";

type ProviderData = {
  id: string;
  full_name: string;
  nin: string;
  address: string;
  phone_number: string;
  provider_type: string;
  verification_status: "pending" | "approved" | "rejected";
  verification_notes: string | null;
  license_url: string | null;
  created_at: string;
  updated_at: string;
};

const menuItems = [
  { title: "Dashboard", icon: LayoutDashboard, path: "/provider-dashboard" },
  { title: "xPA Console", icon: Stethoscope, path: "/provider-dashboard/xpa" },
  { title: "Appointments", icon: Calendar, path: "/provider-dashboard/appointments" },
  { title: "Services", icon: Briefcase, path: "/provider-dashboard/services" },
  { title: "Availability", icon: Clock, path: "/provider-dashboard/availability" },
  { title: "Patient Records", icon: FileHeart, path: "/provider-dashboard/patient-records" },
  { title: "EHR Trust", icon: Fingerprint, path: "/provider-dashboard/ehr-trust" },
  { title: "Referrals", icon: ArrowRightLeft, path: "/provider-dashboard/referrals" },
  { title: "Profile", icon: User, path: "/provider-dashboard/profile" },
  { title: "Verification", icon: FileCheck, path: "/provider-dashboard/verification" },
  { title: "Settings", icon: Settings, path: "/provider-dashboard/settings" },
];

const ProviderDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoading: authLoading, signOut } = useAuth();
  const { toast } = useToast();

  const [providerData, setProviderData] = useState<ProviderData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [licenseUrl, setLicenseUrl] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [appointmentCounts, setAppointmentCounts] = useState({ pending: 0, confirmed: 0, completed: 0, total: 0 });
  const [serviceCount, setServiceCount] = useState(0);
  const [isUploadingLicense, setIsUploadingLicense] = useState(false);

  useEffect(() => {
    const path = location.pathname;
    if (path.includes("/xpa")) setActiveSection("xpa console");
    else if (path.includes("/patient-records")) setActiveSection("patient records");
    else if (path.includes("/ehr-trust")) setActiveSection("ehr trust");
    else if (path.includes("/appointments")) setActiveSection("appointments");
    else if (path.includes("/services")) setActiveSection("services");
    else if (path.includes("/availability")) setActiveSection("availability");
    else if (path.includes("/referrals")) setActiveSection("referrals");
    else if (path.includes("/profile")) setActiveSection("profile");
    else if (path.includes("/verification")) setActiveSection("verification");
    else if (path.includes("/settings")) setActiveSection("settings");
    else setActiveSection("dashboard");
  }, [location.pathname]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate(`/provider-auth?redirect=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
    }
  }, [user, authLoading, navigate, location]);

  useEffect(() => {
    const fetchProviderData = async () => {
      if (!user) return;

      setIsLoading(true);

      const { data: provider, error } = await supabase
        .from("providers")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error fetching provider:", error);
        toast({
          title: "Error",
          description: "Failed to load provider data",
          variant: "destructive",
        });
      }

      if (provider) {
        setProviderData(provider as ProviderData);

        // Get license URL if exists
        if (provider.license_url) {
          const { data: urlData } = await supabase.storage
            .from("provider-licenses")
            .createSignedUrl(provider.license_url, 3600);
          if (urlData) {
            setLicenseUrl(urlData.signedUrl);
          }
        }
      } else {
        // Not a provider, redirect
        toast({
          title: "Access Denied",
          description: "You don't have a provider account",
          variant: "destructive",
        });
        navigate("/");
      }

      setIsLoading(false);
    };

    fetchProviderData();
  }, [user, navigate, toast]);

  // Fetch dashboard stats
  useEffect(() => {
    const fetchStats = async () => {
      if (!providerData) return;
      const { data: appts } = await supabase
        .from("appointments")
        .select("status")
        .eq("provider_id", providerData.id);
      if (appts) {
        setAppointmentCounts({
          pending: appts.filter(a => a.status === "pending").length,
          confirmed: appts.filter(a => a.status === "confirmed").length,
          completed: appts.filter(a => a.status === "completed").length,
          total: appts.length,
        });
      }
      const { count } = await supabase
        .from("provider_services" as any)
        .select("id", { count: "exact", head: true })
        .eq("provider_id", providerData.id);
      setServiceCount(count || 0);
    };
    fetchStats();
  }, [providerData]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleLicenseUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !providerData) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please upload a file smaller than 10MB", variant: "destructive" });
      return;
    }

    setIsUploadingLicense(true);
    const fileExt = file.name.split('.').pop();
    const filePath = `${user.id}/license.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('provider-licenses')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast({ title: "Upload failed", description: uploadError.message, variant: "destructive" });
      setIsUploadingLicense(false);
      return;
    }

    const { error: updateError } = await supabase
      .from('providers')
      .update({ license_url: filePath })
      .eq('id', providerData.id);

    if (updateError) {
      toast({ title: "Update failed", description: updateError.message, variant: "destructive" });
    } else {
      const { data: urlData } = await supabase.storage
        .from('provider-licenses')
        .createSignedUrl(filePath, 3600);
      if (urlData) setLicenseUrl(urlData.signedUrl);
      setProviderData({ ...providerData, license_url: filePath });
      toast({ title: "License uploaded", description: "Your document has been uploaded successfully." });
    }
    setIsUploadingLicense(false);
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

  const formatProviderType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!providerData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>No Provider Account</CardTitle>
            <CardDescription>
              You need to register as a provider to access this dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/provider-auth")} className="w-full">
              Register as Provider
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-muted/30">
        {/* Sidebar */}
        <Sidebar className="border-r border-border bg-card">
          <div className="p-4 border-b border-border cursor-pointer" onClick={() => navigate("/")}>
            <img src={imisiLogo} alt="imisi Health" className="h-10 w-auto" />
          </div>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Menu</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {menuItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        onClick={() => {
                          if (item.path === "/provider-dashboard") {
                            setActiveSection("dashboard");
                          } else {
                            const section = item.title.toLowerCase();
                            setActiveSection(section);
                          }
                        }}
                        className={`w-full justify-start ${
                          activeSection === item.title.toLowerCase()
                            ? "bg-secondary/10 text-secondary"
                            : ""
                        }`}
                      >
                        <item.icon className="w-4 h-4 mr-2" />
                        {item.title}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup className="mt-auto">
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={handleSignOut}
                      className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign Out
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 border-b border-border bg-card px-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <SidebarTrigger>
                <Menu className="w-5 h-5" />
              </SidebarTrigger>
              <div>
                <h1 className="font-semibold text-foreground">Provider Dashboard</h1>
                <p className="text-xs text-muted-foreground">
                  {formatProviderType(providerData.provider_type)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {getVerificationBadge(providerData.verification_status)}
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 p-6 overflow-auto">
            {activeSection === "dashboard" && (
              <div className="space-y-6">
                {/* Status Alert */}
                {providerData.verification_status === "pending" && (
                  <Card className="border-yellow-500/50 bg-yellow-50/50 dark:bg-yellow-900/10">
                    <CardContent className="flex items-start gap-4 pt-6">
                      <Clock className="w-6 h-6 text-yellow-600 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-yellow-800 dark:text-yellow-200">
                          Verification Pending
                        </h3>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                          Your provider account is under review. We'll notify you once your
                          verification is complete. This typically takes 1-3 business days.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {providerData.verification_status === "rejected" && (
                  <Card className="border-red-500/50 bg-red-50/50 dark:bg-red-900/10">
                    <CardContent className="flex items-start gap-4 pt-6">
                      <XCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-red-800 dark:text-red-200">
                          Verification Rejected
                        </h3>
                        <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                          {providerData.verification_notes ||
                            "Your application was not approved. Please contact support for more information."}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {providerData.verification_status === "approved" && (
                  <Card className="border-green-500/50 bg-green-50/50 dark:bg-green-900/10">
                    <CardContent className="flex items-start gap-4 pt-6">
                      <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-green-800 dark:text-green-200">
                          Account Verified
                        </h3>
                        <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                          Your provider account is verified. You can now offer services on the
                          imisi Health platform.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Stats */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Status</CardDescription>
                      <CardTitle className="text-xl flex items-center gap-2">
                        {providerData.verification_status === "approved" ? (
                          <><CheckCircle className="w-4 h-4 text-green-500" />Active</>
                        ) : providerData.verification_status === "rejected" ? (
                          <><XCircle className="w-4 h-4 text-red-500" />Inactive</>
                        ) : (
                          <><Clock className="w-4 h-4 text-yellow-500" />Pending</>
                        )}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Type</CardDescription>
                      <CardTitle className="text-xl">{formatProviderType(providerData.provider_type)}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setActiveSection("appointments")}>
                    <CardHeader className="pb-2">
                      <CardDescription>Pending Requests</CardDescription>
                      <CardTitle className="text-2xl text-yellow-600">{appointmentCounts.pending}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setActiveSection("appointments")}>
                    <CardHeader className="pb-2">
                      <CardDescription>Upcoming</CardDescription>
                      <CardTitle className="text-2xl text-green-600">{appointmentCounts.confirmed}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setActiveSection("appointments")}>
                    <CardHeader className="pb-2">
                      <CardDescription>Completed</CardDescription>
                      <CardTitle className="text-2xl">{appointmentCounts.completed}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setActiveSection("services")}>
                    <CardHeader className="pb-2">
                      <CardDescription>Services</CardDescription>
                      <CardTitle className="text-2xl">{serviceCount}</CardTitle>
                    </CardHeader>
                  </Card>
                </div>

                {/* Provider Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="w-5 h-5" />
                      Provider Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <User className="w-5 h-5 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm text-muted-foreground">Full Name</p>
                            <p className="font-medium">{providerData.full_name}</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <Mail className="w-5 h-5 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm text-muted-foreground">Email</p>
                            <p className="font-medium">{user?.email}</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <Phone className="w-5 h-5 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm text-muted-foreground">Phone Number</p>
                            <p className="font-medium">{providerData.phone_number}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm text-muted-foreground">Address</p>
                            <p className="font-medium">{providerData.address}</p>
                          </div>
                        </div>

                        {licenseUrl && (
                          <div className="flex items-start gap-3">
                            <FileText className="w-5 h-5 text-muted-foreground mt-0.5" />
                            <div>
                              <p className="text-sm text-muted-foreground">License Document</p>
                              <a
                                href={licenseUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-primary hover:underline flex items-center gap-1"
                              >
                                View Document
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Services Summary on Dashboard */}
                {providerData.verification_status === "approved" && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Your Services</CardTitle>
                      <CardDescription>
                        Manage the healthcare services you offer
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button variant="outline" onClick={() => setActiveSection("services")}>
                        <Briefcase className="w-4 h-4 mr-2" />
                        Manage Services
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {activeSection === "xpa console" && providerData?.verification_status === "approved" && (
              <XPAQueueDashboardV2
                providerId={providerData.id}
                providerName={providerData.full_name}
                providerType={providerData.provider_type}
              />
            )}

            {activeSection === "appointments" && providerData && (
              <ProviderAppointments providerId={providerData.id} />
            )}

            {activeSection === "services" && providerData?.verification_status === "approved" && (
              <ProviderServices providerId={providerData.id} />
            )}

            {activeSection === "availability" && providerData && (
              <ProviderAvailability providerId={providerData.id} />
            )}

            {activeSection === "patient records" && providerData?.verification_status === "approved" && (
              <ProviderPatientHealth />
            )}

            {activeSection === "ehr trust" && providerData?.verification_status === "approved" && (
              <EHRTrustDashboard />
            )}

            {activeSection === "referrals" && providerData && (
              <ProviderReferralSection providerId={providerData.id} />
            )}

            {activeSection === "profile" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Profile Settings</CardTitle>
                    <CardDescription>
                      Update your provider profile information
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">
                      Profile editing will be available soon. For now, please contact support to
                      update your information.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => navigate("/profile")}
                    >
                      Go to Full Profile
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeSection === "verification" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileCheck className="w-5 h-5" />
                      Verification Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                        {providerData.verification_status === "approved" ? (
                          <CheckCircle className="w-6 h-6 text-green-500" />
                        ) : providerData.verification_status === "rejected" ? (
                          <XCircle className="w-6 h-6 text-red-500" />
                        ) : (
                          <Clock className="w-6 h-6 text-yellow-500" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">
                          {providerData.verification_status === "approved"
                            ? "Verified Provider"
                            : providerData.verification_status === "rejected"
                            ? "Verification Rejected"
                            : "Pending Verification"}
                        </h3>
                        <p className="text-muted-foreground">
                          {providerData.verification_status === "approved"
                            ? "Your account has been verified and you can offer services"
                            : providerData.verification_status === "rejected"
                            ? "Please review the notes below and resubmit if needed"
                            : "Our team is reviewing your application"}
                        </p>
                      </div>
                    </div>

                    {providerData.verification_notes && (
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm font-medium mb-1">Admin Notes:</p>
                        <p className="text-sm text-muted-foreground">
                          {providerData.verification_notes}
                        </p>
                      </div>
                    )}

                    <div className="border-t pt-6">
                      <h4 className="font-medium mb-4">Submitted Documents</h4>
                      {licenseUrl ? (
                        <a
                          href={licenseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-4 border rounded-lg hover:bg-muted transition-colors"
                        >
                          <FileText className="w-8 h-8 text-primary" />
                          <div className="flex-1">
                            <p className="font-medium">License / Accreditation Document</p>
                            <p className="text-sm text-muted-foreground">Click to view</p>
                          </div>
                          <ExternalLink className="w-4 h-4 text-muted-foreground" />
                        </a>
                      ) : (
                        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                          <input
                            id="license-upload"
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={handleLicenseUpload}
                            className="hidden"
                            disabled={isUploadingLicense}
                          />
                          <label htmlFor="license-upload" className="cursor-pointer flex flex-col items-center gap-2">
                            {isUploadingLicense ? (
                              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                            ) : (
                              <FileCheck className="w-8 h-8 text-muted-foreground" />
                            )}
                            <span className="text-sm font-medium">
                              {isUploadingLicense ? "Uploading..." : "Upload your license document"}
                            </span>
                            <span className="text-xs text-muted-foreground">PDF, JPG, PNG (max 10MB)</span>
                          </label>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeSection === "settings" && providerData && (
              <div className="space-y-6">
                {/* xPA Settings */}
                <XPAProviderSettings
                  providerId={providerData.id}
                  providerName={providerData.full_name}
                />

                {/* Account Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle>Account Settings</CardTitle>
                    <CardDescription>Manage your account preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between py-4 border-b">
                      <div>
                        <p className="font-medium">Email Notifications</p>
                        <p className="text-sm text-muted-foreground">
                          Receive updates about your account
                        </p>
                      </div>
                      <Badge variant="outline">Coming Soon</Badge>
                    </div>

                    <div className="flex items-center justify-between py-4 border-b">
                      <div>
                        <p className="font-medium">Change Password</p>
                        <p className="text-sm text-muted-foreground">
                          Update your account password
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate("/reset-password?type=provider")}
                      >
                        Change
                      </Button>
                    </div>

                    <div className="flex items-center justify-between py-4">
                      <div>
                        <p className="font-medium text-destructive">Delete Account</p>
                        <p className="text-sm text-muted-foreground">
                          Permanently delete your provider account
                        </p>
                      </div>
                      <Button variant="destructive" size="sm" disabled>
                        Contact Support
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </main>
        </div>

        {/* xPA Floating Chat Agent */}
        <XPAChatPopup
          providerName={user?.user_metadata?.full_name || providerData.full_name}
          providerType={providerData.provider_type}
          providerId={providerData.id}
        />
      </div>
    </SidebarProvider>
  );
};

export default ProviderDashboard;