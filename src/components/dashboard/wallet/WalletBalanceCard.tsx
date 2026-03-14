import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { WalletData } from "../DashboardWallet";

interface Props {
  wallet: WalletData;
  onRefresh: () => void;
}

const WalletBalanceCard = ({ wallet, onRefresh }: Props) => {
  const { toast } = useToast();
  const [showBalance, setShowBalance] = useState(true);

  const copyAccountNo = () => {
    if (wallet.dot_account_no) {
      navigator.clipboard.writeText(wallet.dot_account_no);
      toast({ title: "Account number copied!" });
    }
  };

  const formattedBalance = Number(wallet.balance).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <Card className="overflow-hidden border-0 shadow-lg">
      <div className="bg-gradient-to-br from-primary via-primary/90 to-secondary p-6 text-primary-foreground relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-white/5" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <span className="text-sm font-bold">₦</span>
              </div>
              <span className="text-sm font-medium text-primary-foreground/80">imisiPay</span>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/10"
                onClick={() => setShowBalance(!showBalance)}
              >
                {showBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/10"
                onClick={onRefresh}
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="mb-1">
            <p className="text-xs text-primary-foreground/60 uppercase tracking-wider mb-1">Available Balance</p>
            <p className="text-3xl md:text-4xl font-bold tracking-tight">
              {showBalance ? `₦${formattedBalance}` : "₦••••••"}
            </p>
          </div>

          {wallet.dot_account_no && (
            <div className="mt-5 bg-white/10 backdrop-blur-sm rounded-xl p-3.5 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-primary-foreground/50 uppercase tracking-wider">Virtual Account</p>
                <p className="font-mono text-base font-semibold tracking-[0.15em] mt-0.5">
                  {wallet.dot_account_no}
                </p>
                <p className="text-[10px] text-primary-foreground/50 mt-0.5">DOT Microfinance Bank</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={copyAccountNo}
                className="h-9 w-9 rounded-lg text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/15"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default WalletBalanceCard;
