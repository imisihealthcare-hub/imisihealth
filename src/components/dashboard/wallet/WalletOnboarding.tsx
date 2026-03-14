import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, Loader2, Shield, Zap, CreditCard } from "lucide-react";

interface Props {
  onCreateWallet: () => Promise<void>;
}

const WalletOnboarding = ({ onCreateWallet }: Props) => {
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await onCreateWallet();
    } finally {
      setCreating(false);
    }
  };

  const features = [
    { icon: Zap, title: "Instant Transfers", desc: "Send money to any bank in seconds" },
    { icon: CreditCard, title: "Virtual Account", desc: "Receive payments from any bank" },
    { icon: Shield, title: "Secure", desc: "Bank-grade encryption & protection" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">imisiPay</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Your healthcare wallet</p>
      </div>

      <Card className="border-0 overflow-hidden shadow-lg">
        <div className="bg-gradient-to-br from-primary via-primary/90 to-secondary p-8 text-primary-foreground text-center relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/5" />
          <div className="absolute -bottom-12 -left-12 w-36 h-36 rounded-full bg-white/5" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold mb-2">Create Your Wallet</h2>
            <p className="text-primary-foreground/70 text-sm max-w-xs mx-auto mb-6">
              Get a virtual bank account to receive and make payments across the imisi Health platform.
            </p>
            <Button
              onClick={handleCreate}
              disabled={creating}
              size="lg"
              className="bg-white text-primary hover:bg-white/90 font-semibold px-8 shadow-md"
            >
              {creating ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Setting up...</>
              ) : (
                "Get Started"
              )}
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-3">
        {features.map((f) => (
          <Card key={f.title} className="border border-border">
            <CardContent className="flex items-center gap-4 py-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-sm text-foreground">{f.title}</p>
                <p className="text-xs text-muted-foreground">{f.desc}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default WalletOnboarding;
