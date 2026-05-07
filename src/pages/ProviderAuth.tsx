import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Mail, User, ArrowLeft, Loader2, MapPin, Upload, Phone } from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";
import imisiAuthLogo from "@/assets/imisi-auth-logo.jpg";
import { z } from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const providerTypes = [
  { value: "doctor", label: "Doctor" },
  { value: "caregiver", label: "Caregiver" },
  { value: "hospital", label: "Hospital" },
  { value: "lab", label: "Laboratory" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "chemist", label: "Chemist" },
  { value: "others", label: "Others" },
];

const signUpSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  address: z.string().min(5, "Please enter a valid address"),
  phoneNumber: z.string().min(10, "Please enter a valid phone number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  providerType: z.string().min(1, "Please select a provider type"),
});

const signInSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const ProviderAuth = () => {
  const [isSignUp, setIsSignUp] = useState(true);
  const [step, setStep] = useState(1); // 1: personal info, 2: provider details & license
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Personal info
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  
  // Provider details
  const [providerType, setProviderType] = useState("");
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [user, setUser] = useState<any>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!isLoading && user) {
      const redirectTarget = searchParams.get("redirect");
      const safeRedirect = redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
        ? redirectTarget
        : "/provider-dashboard";
      navigate(safeRedirect, { replace: true });
    }
  }, [user, isLoading, navigate, searchParams]);

  const validateStep1 = () => {
    if (!isSignUp) {
      const result = signInSchema.safeParse({ email, password });
      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        result.error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(fieldErrors);
        return false;
      }
    } else {
      const partialSchema = z.object({
        email: z.string().email("Please enter a valid email address"),
        fullName: z.string().min(2, "Name must be at least 2 characters"),
        address: z.string().min(5, "Please enter a valid address"),
        phoneNumber: z.string().min(10, "Please enter a valid phone number"),
        password: z.string().min(6, "Password must be at least 6 characters"),
      });
      const result = partialSchema.safeParse({ email, fullName, address, phoneNumber, password });
      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        result.error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(fieldErrors);
        return false;
      }
    }
    setErrors({});
    return true;
  };

  const validateStep2 = () => {
    if (!providerType) {
      setErrors({ providerType: "Please select a provider type" });
      return false;
    }
    setErrors({});
    return true;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleBack = () => {
    setStep(1);
    setErrors({});
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          title: "File too large",
          description: "Please upload a file smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      setLicenseFile(file);
    }
  };

  const uploadLicense = async (userId: string): Promise<string | null> => {
    if (!licenseFile) return null;
    
    setIsUploading(true);
    const fileExt = licenseFile.name.split('.').pop();
    const filePath = `${userId}/license.${fileExt}`;
    
    const { error } = await supabase.storage
      .from('provider-licenses')
      .upload(filePath, licenseFile);
    
    setIsUploading(false);
    
    if (error) {
      console.error("Upload error:", error);
      return null;
    }
    
    return filePath;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isSignUp) {
      if (!validateStep1()) return;
    } else if (step === 2) {
      if (!validateStep2()) return;
    }
    
    setIsSubmitting(true);

    try {
      if (isSignUp) {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: fullName,
              phone_number: phoneNumber,
              address: address,
              provider_type: providerType,
              user_type: 'provider',
            },
          },
        });
        
        if (authError) {
          if (authError.message.includes("already registered")) {
            toast({
              title: "Account exists",
              description: "This email is already registered. Please sign in instead.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Sign up failed",
              description: authError.message,
              variant: "destructive",
            });
          }
          return;
        }
        
        if (authData.user && authData.user.identities && authData.user.identities.length === 0) {
          toast({
            title: "Account already exists",
            description: "This email is already registered. Please sign in instead.",
            variant: "destructive",
          });
          return;
        }
        
        if (authData.user) {
          // Upload license if provided (may fail silently if no session yet)
          if (licenseFile) {
            await uploadLicense(authData.user.id).catch(() => null);
          }
          
          toast({
            title: "Application Submitted!",
            description: "Please check your email to verify your account. Your provider application will be reviewed once verified.",
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          toast({
            title: "Sign in failed",
            description: "Invalid email or password. Please try again.",
            variant: "destructive",
          });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });

      if (result.error) {
        toast({
          title: "Google sign-in failed",
          description: result.error.message || "Could not sign in with Google. Please try again.",
          variant: "destructive",
        });
        return;
      }

      if (result.redirected) {
        return;
      }
    } catch (error: any) {
      toast({
        title: "Google sign-in failed",
        description: error?.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-secondary/20 to-primary/5 flex items-center justify-center p-4 dark:from-white dark:via-secondary/20 dark:to-primary/5">
      <div className="w-full max-w-md">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-6 text-gray-500 hover:text-gray-900 dark:text-gray-500 dark:hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to home
        </Button>

        <div className="bg-white rounded-2xl shadow-elevated border border-gray-200 p-8">
          <div className="flex items-center justify-center mb-8 cursor-pointer" onClick={() => navigate("/")}>
            <img src={imisiAuthLogo} alt="imisi Health" className="h-12 w-auto" />
          </div>

          <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
            {isSignUp 
              ? step === 1 ? "Join as Provider" : "Provider Details"
              : "Provider Sign In"}
          </h1>
          <p className="text-gray-500 text-center mb-8">
            {isSignUp
              ? step === 1 ? "Enter your personal information" : "Select your provider type and upload credentials"
              : "Sign in to manage your services"}
          </p>

          {isSignUp && (
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className={`w-3 h-3 rounded-full ${step >= 1 ? 'bg-secondary' : 'bg-muted'}`} />
              <div className="w-8 h-0.5 bg-muted" />
              <div className={`w-3 h-3 rounded-full ${step >= 2 ? 'bg-secondary' : 'bg-muted'}`} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && step === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name / Organization Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your name or organization"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="phoneNumber"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Enter your phone number"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.phoneNumber && <p className="text-sm text-destructive">{errors.phoneNumber}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Enter your practice address"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.address && <p className="text-sm text-destructive">{errors.address}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <PasswordInput
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    disabled={isSubmitting}
                  />
                  {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                </div>
              </>
            )}

            {!isSignUp && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <PasswordInput
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={isSubmitting}
                  />
                  {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                </div>
              </>
            )}

            {isSignUp && step === 2 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="providerType">Provider Type</Label>
                  <Select value={providerType} onValueChange={setProviderType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your provider type" />
                    </SelectTrigger>
                    <SelectContent>
                      {providerTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.providerType && <p className="text-sm text-destructive">{errors.providerType}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="license">Accreditation License / Verification Document</Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                    <input
                      id="license"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileChange}
                      className="hidden"
                      disabled={isSubmitting}
                    />
                    <label
                      htmlFor="license"
                      className="cursor-pointer flex flex-col items-center gap-2"
                    >
                      <Upload className="w-8 h-8 text-muted-foreground" />
                      {licenseFile ? (
                        <span className="text-sm text-foreground font-medium">{licenseFile.name}</span>
                      ) : (
                        <>
                          <span className="text-sm text-muted-foreground">
                            Click to upload your license
                          </span>
                          <span className="text-xs text-muted-foreground">
                            PDF, JPG, PNG (max 10MB)
                          </span>
                        </>
                      )}
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Upload your medical license, certification, or registration document for verification.
                  </p>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <p className="text-sm text-amber-600 dark:text-amber-400">
                    <strong>Note:</strong> Your application will be reviewed by our team. You'll be notified once approved.
                  </p>
                </div>
              </>
            )}

            {isSignUp && step === 1 ? (
              <Button
                type="button"
                variant="hero"
                className="w-full h-12 bg-secondary hover:bg-secondary/90"
                onClick={handleNext}
                disabled={isSubmitting}
              >
                Next: Provider Details
              </Button>
            ) : isSignUp && step === 2 ? (
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-12"
                  onClick={handleBack}
                  disabled={isSubmitting || isUploading}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  variant="hero"
                  className="flex-1 h-12 bg-secondary hover:bg-secondary/90"
                  disabled={isSubmitting || isUploading}
                >
                  {isSubmitting || isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isUploading ? "Uploading..." : "Submitting..."}
                    </>
                  ) : (
                    "Submit Application"
                  )}
                </Button>
              </div>
            ) : (
              <Button
                type="submit"
                variant="hero"
                className="w-full h-12 bg-secondary hover:bg-secondary/90"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            )}
          </form>

          {/* Google OAuth divider and button */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-muted-foreground">
                  Or continue with
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full h-12 mt-4"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting || isGoogleLoading}
            >
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
              )}
              Sign in with Google
            </Button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-muted-foreground text-sm">
              {isSignUp ? "Already registered?" : "New provider?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setStep(1);
                  setErrors({});
                }}
                className="text-secondary font-medium hover:underline"
                disabled={isSubmitting}
              >
                {isSignUp ? "Sign in" : "Register now"}
              </button>
            </p>
          </div>

          {!isSignUp && (
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => navigate("/reset-password?type=provider")}
                className="text-sm text-muted-foreground hover:text-secondary"
              >
                Forgot your password?
              </button>
            </div>
          )}

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => navigate("/patient-auth")}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Looking for care? <span className="text-primary font-medium">Sign in as patient</span>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
};

export default ProviderAuth;