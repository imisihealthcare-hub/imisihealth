import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Heart, Phone, Lock, User, ArrowLeft, Loader2, MapPin, Users } from "lucide-react";
import { z } from "zod";

const signUpSchema = z.object({
  nin: z.string().min(11, "NIN must be 11 characters").max(11, "NIN must be 11 characters"),
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  address: z.string().min(5, "Please enter a valid address"),
  phoneNumber: z.string().min(10, "Please enter a valid phone number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  nokFullName: z.string().min(2, "Next of kin name must be at least 2 characters"),
  nokAddress: z.string().min(5, "Please enter a valid address"),
  nokPhoneNumber: z.string().min(10, "Please enter a valid phone number"),
});

const signInSchema = z.object({
  phoneNumber: z.string().min(10, "Please enter a valid phone number"),
  password: z.string().min(1, "Password is required"),
});

const PatientAuth = () => {
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(searchParams.get('signup') === 'true');
  const [step, setStep] = useState(1); // 1: personal info, 2: next of kin
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Personal info
  const [nin, setNin] = useState("");
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  
  // Next of kin
  const [nokFullName, setNokFullName] = useState("");
  const [nokAddress, setNokAddress] = useState("");
  const [nokPhoneNumber, setNokPhoneNumber] = useState("");
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const navigate = useNavigate();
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
      navigate("/", { replace: true });
    }
  }, [user, isLoading, navigate]);

  const validateStep1 = () => {
    if (!isSignUp) {
      const result = signInSchema.safeParse({ phoneNumber, password });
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
        nin: z.string().min(11, "NIN must be 11 characters").max(11, "NIN must be 11 characters"),
        fullName: z.string().min(2, "Name must be at least 2 characters"),
        address: z.string().min(5, "Please enter a valid address"),
        phoneNumber: z.string().min(10, "Please enter a valid phone number"),
        password: z.string().min(6, "Password must be at least 6 characters"),
      });
      const result = partialSchema.safeParse({ nin, fullName, address, phoneNumber, password });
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
    const nokSchema = z.object({
      nokFullName: z.string().min(2, "Name must be at least 2 characters"),
      nokAddress: z.string().min(5, "Please enter a valid address"),
      nokPhoneNumber: z.string().min(10, "Please enter a valid phone number"),
    });
    const result = nokSchema.safeParse({ nokFullName, nokAddress, nokPhoneNumber });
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
        // Create email from phone number for auth (Supabase requires email)
        const email = `${phoneNumber.replace(/\D/g, '')}@patient.imisihealth.com`;
        
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: fullName,
              phone_number: phoneNumber,
              user_type: 'patient',
            },
          },
        });
        
        if (authError) {
          if (authError.message.includes("already registered")) {
            toast({
              title: "Account exists",
              description: "This phone number is already registered. Please sign in instead.",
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
        
        if (authData.user) {
          // Insert patient profile
          const { error: profileError } = await supabase.from('patients').insert({
            user_id: authData.user.id,
            nin,
            full_name: fullName,
            address,
            phone_number: phoneNumber,
            nok_full_name: nokFullName,
            nok_address: nokAddress,
            nok_phone_number: nokPhoneNumber,
          });
          
          if (profileError) {
            toast({
              title: "Profile creation failed",
              description: profileError.message,
              variant: "destructive",
            });
            return;
          }
          
          toast({
            title: "Welcome to imisi Health!",
            description: "Your patient account has been created successfully.",
          });
        }
      } else {
        const email = `${phoneNumber.replace(/\D/g, '')}@patient.imisihealth.com`;
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          toast({
            title: "Sign in failed",
            description: "Invalid phone number or password. Please try again.",
            variant: "destructive",
          });
        }
      }
    } finally {
      setIsSubmitting(false);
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
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-primary/5 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-6 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to home
        </Button>

        <div className="bg-card rounded-2xl shadow-elevated border border-border/50 p-8">
          <div className="flex items-center justify-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">imisi Health</span>
          </div>

          <h1 className="text-2xl font-bold text-center text-foreground mb-2">
            {isSignUp 
              ? step === 1 ? "Create Patient Account" : "Next of Kin Information"
              : "Patient Sign In"}
          </h1>
          <p className="text-muted-foreground text-center mb-8">
            {isSignUp
              ? step === 1 ? "Enter your personal information" : "In case of emergency"
              : "Sign in to access your healthcare services"}
          </p>

          {isSignUp && (
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className={`w-3 h-3 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-muted'}`} />
              <div className="w-8 h-0.5 bg-muted" />
              <div className={`w-3 h-3 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && step === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="nin">National Identification Number (NIN)</Label>
                  <Input
                    id="nin"
                    type="text"
                    value={nin}
                    onChange={(e) => setNin(e.target.value)}
                    placeholder="Enter your 11-digit NIN"
                    maxLength={11}
                    disabled={isSubmitting}
                  />
                  {errors.nin && <p className="text-sm text-destructive">{errors.nin}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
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
                      placeholder="Enter your address"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.address && <p className="text-sm text-destructive">{errors.address}</p>}
                </div>
              </>
            )}

            {(!isSignUp || step === 1) && (
              <>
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
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isSignUp ? "Create a password" : "Enter your password"}
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                </div>
              </>
            )}

            {isSignUp && step === 2 && (
              <>
                <div className="flex items-center gap-2 mb-4 p-3 bg-secondary/20 rounded-lg">
                  <Users className="w-5 h-5 text-secondary" />
                  <span className="text-sm text-muted-foreground">Emergency contact information</span>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nokFullName">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="nokFullName"
                      type="text"
                      value={nokFullName}
                      onChange={(e) => setNokFullName(e.target.value)}
                      placeholder="Enter next of kin's full name"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.nokFullName && <p className="text-sm text-destructive">{errors.nokFullName}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nokAddress">Address</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="nokAddress"
                      type="text"
                      value={nokAddress}
                      onChange={(e) => setNokAddress(e.target.value)}
                      placeholder="Enter next of kin's address"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.nokAddress && <p className="text-sm text-destructive">{errors.nokAddress}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nokPhoneNumber">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="nokPhoneNumber"
                      type="text"
                      value={nokPhoneNumber}
                      onChange={(e) => setNokPhoneNumber(e.target.value)}
                      placeholder="Enter next of kin's phone number"
                      className="pl-10"
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.nokPhoneNumber && <p className="text-sm text-destructive">{errors.nokPhoneNumber}</p>}
                </div>
              </>
            )}

            {isSignUp && step === 1 ? (
              <Button
                type="button"
                variant="hero"
                className="w-full h-12"
                onClick={handleNext}
                disabled={isSubmitting}
              >
                Next: Emergency Contact
              </Button>
            ) : isSignUp && step === 2 ? (
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-12"
                  onClick={handleBack}
                  disabled={isSubmitting}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  variant="hero"
                  className="flex-1 h-12"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </Button>
              </div>
            ) : (
              <Button
                type="submit"
                variant="hero"
                className="w-full h-12"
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

          <div className="mt-6 text-center">
            <p className="text-muted-foreground text-sm">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setStep(1);
                  setErrors({});
                }}
                className="text-primary font-medium hover:underline"
                disabled={isSubmitting}
              >
                {isSignUp ? "Sign in" : "Sign up"}
              </button>
            </p>
          </div>

          {!isSignUp && (
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => navigate("/reset-password?type=patient")}
                className="text-sm text-muted-foreground hover:text-primary"
              >
                Forgot your password?
              </button>
            </div>
          )}

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => navigate("/provider-auth")}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Are you a healthcare provider? <span className="text-primary font-medium">Register here</span>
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

export default PatientAuth;