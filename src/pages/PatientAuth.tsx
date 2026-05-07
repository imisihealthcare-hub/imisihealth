import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Phone, User, ArrowLeft, Loader2, Users, Mail, MapPin, ShieldAlert } from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";
import imisiAuthLogo from "@/assets/imisi-auth-logo.jpg";
import { z } from "zod";

const signUpSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phoneNumber: z.string().min(10, "Please enter a valid phone number"),
  address: z.string().min(5, "Please enter a valid address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  nokFullName: z.string().min(2, "Next of kin name must be at least 2 characters"),
  nokAddress: z.string().min(5, "Please enter a valid address"),
  nokPhoneNumber: z.string().min(10, "Please enter a valid phone number"),
});

const signInSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const PatientAuth = () => {
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(searchParams.get('signup') === 'true');
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [step, setStep] = useState(1); // 1: personal info, 2: next of kin
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  
  // Personal info
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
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
      const redirectTarget = searchParams.get("redirect");
      const safeRedirect = redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
        ? redirectTarget
        : null;
      if (isAdminLogin) {
        const checkAdmin = async () => {
          const [adminRes, superRes] = await Promise.all([
            supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' as any }),
            supabase.rpc('has_role', { _user_id: user.id, _role: 'super_admin' as any }),
          ]);
          if (adminRes.data === true || superRes.data === true) {
            navigate("/admin", { replace: true });
          } else {
            toast({
              title: "Access Denied",
              description: "This account does not have admin privileges.",
              variant: "destructive",
            });
            supabase.auth.signOut();
          }
        };
        checkAdmin();
      } else {
        navigate(safeRedirect ?? "/dashboard", { replace: true });
      }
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
        fullName: z.string().min(2, "Name must be at least 2 characters"),
        email: z.string().email("Please enter a valid email address"),
        phoneNumber: z.string().min(10, "Please enter a valid phone number"),
        address: z.string().min(5, "Please enter a valid address"),
        password: z.string().min(6, "Password must be at least 6 characters"),
      });
      const result = partialSchema.safeParse({ fullName, email, phoneNumber, address, password });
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
          // Insert patient profile
          const { error: profileError } = await supabase.from('patients').insert({
            user_id: authData.user.id,
            full_name: fullName,
            phone_number: phoneNumber,
            address: address,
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
            {isAdminLogin
              ? "Admin Sign In"
              : isSignUp 
                ? step === 1 ? "Create Patient Account" : "Next of Kin Information"
                : "Patient Sign In"}
          </h1>
          <p className="text-gray-500 text-center mb-8">
            {isAdminLogin
              ? "Sign in with your admin credentials"
              : isSignUp
                ? step === 1 ? "Enter your personal information" : "In case of emergency"
                : "Sign in to access your healthcare services"}
          </p>

          {isSignUp && !isAdminLogin && (
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className={`w-3 h-3 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-muted'}`} />
              <div className="w-8 h-0.5 bg-muted" />
              <div className={`w-3 h-3 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && !isAdminLogin && step === 1 && (
              <>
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
                      placeholder="Enter your address"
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

            {isSignUp && !isAdminLogin && step === 2 && (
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

            {isSignUp && !isAdminLogin && step === 1 ? (
              <Button
                type="button"
                variant="hero"
                className="w-full h-12"
                onClick={handleNext}
                disabled={isSubmitting}
              >
                Next: Emergency Contact
              </Button>
            ) : isSignUp && !isAdminLogin && step === 2 ? (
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

          {!isAdminLogin && (
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full mt-4 h-12 border-gray-300 text-gray-700 hover:bg-gray-50"
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading || isSubmitting}
              >
                {isGoogleLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                Continue with Google
              </Button>
            </div>
          )}

          {!isAdminLogin && (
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
          )}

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
              onClick={() => {
                if (isAdminLogin) {
                  setIsAdminLogin(false);
                  setIsSignUp(false);
                  setErrors({});
                } else {
                  setIsAdminLogin(true);
                  setIsSignUp(false);
                  setStep(1);
                  setErrors({});
                }
              }}
              className="text-sm text-muted-foreground hover:text-foreground flex items-center justify-center gap-1 mx-auto"
            >
              <ShieldAlert className="w-4 h-4" />
              {isAdminLogin ? "Back to patient sign in" : "Sign in as Admin"}
            </button>
          </div>

          {!isAdminLogin && (
            <div className="mt-2 text-center">
              <button
                type="button"
                onClick={() => navigate("/provider-auth")}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Are you a healthcare provider? <span className="text-primary font-medium">Register here</span>
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
};

export default PatientAuth;