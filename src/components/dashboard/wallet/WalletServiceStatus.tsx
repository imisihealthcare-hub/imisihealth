import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  message: string;
  onRetry: () => void;
}

const WalletServiceStatus = ({ message, onRetry }: Props) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">imisiPay</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Your healthcare wallet</p>
      </div>

      <Card className="border border-border">
        <CardContent className="flex flex-col items-center py-12 text-center">
          <div className="w-14 h-14 rounded-full bg-amber-500/10 flex items-center justify-center mb-4">
            <AlertTriangle className="w-7 h-7 text-amber-500" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2">Service Temporarily Unavailable</h2>
          <p className="text-sm text-muted-foreground max-w-sm mb-6">{message}</p>
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default WalletServiceStatus;
