import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, User, Stethoscope } from "lucide-react";
import imisiAuthLogo from "@/assets/imisi-auth-logo.jpg";

const Auth = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && user) {
      navigate("/", { replace: true });
    }
  }, [user, isLoading, navigate]);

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
        {/* Back button */}
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-6 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to home
        </Button>

        <div className="bg-card rounded-2xl shadow-elevated border border-border/50 p-8">
          {/* Logo */}
          <div className="flex items-center justify-center mb-8">
            <img src={imisiAuthLogo} alt="imisi Health" className="h-12 w-auto" />
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-center text-foreground mb-2">
            Welcome to imisi Health
          </h1>
          <p className="text-muted-foreground text-center mb-8">
            Select how you'd like to continue
          </p>

          {/* Role Selection */}
          <div className="space-y-4">
            <Link to="/patient-auth" className="block">
              <div className="group p-6 rounded-xl border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <User className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">I'm a Patient</h3>
                    <p className="text-sm text-muted-foreground">
                      Access healthcare services and manage your health
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to="/provider-auth" className="block">
              <div className="group p-6 rounded-xl border border-border/50 hover:border-secondary/50 hover:bg-secondary/5 transition-all cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center group-hover:bg-secondary/20 transition-colors">
                    <Stethoscope className="w-6 h-6 text-secondary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">I'm a Healthcare Provider</h3>
                    <p className="text-sm text-muted-foreground">
                      Join our network of verified healthcare professionals
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
};

export default Auth;
