import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Send, ArrowDownLeft, QrCode, Loader2 } from "lucide-react";
import type { WalletData } from "../DashboardWallet";

const NIGERIAN_BANKS = [
  { code: "044", name: "Access Bank" }, { code: "058", name: "GTBank" },
  { code: "011", name: "First Bank" }, { code: "033", name: "UBA" },
  { code: "057", name: "Zenith Bank" }, { code: "032", name: "Union Bank" },
  { code: "070", name: "Fidelity Bank" }, { code: "076", name: "Polaris Bank" },
  { code: "221", name: "Stanbic IBTC" }, { code: "232", name: "Sterling Bank" },
  { code: "035", name: "Wema Bank" }, { code: "050", name: "Ecobank" },
  { code: "214", name: "FCMB" }, { code: "999", name: "DOT Microfinance Bank" },
];

interface Props {
  wallet: WalletData;
  invokeWallet: (action: string, body?: any) => Promise<any>;
  onSuccess: () => void;
}

const WalletQuickActions = ({ wallet, invokeWallet, onSuccess }: Props) => {
  const { toast } = useToast();
  const [transferOpen, setTransferOpen] = useState(false);
  const [fundOpen, setFundOpen] = useState(false);
  const [transferring, setTransferring] = useState(false);

  const [recipientAccount, setRecipientAccount] = useState("");
  const [recipientBank, setRecipientBank] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [narration, setNarration] = useState("");

  const handleTransfer = async () => {
    if (!recipientAccount || !recipientBank || !transferAmount) {
      toast({ title: "Missing fields", description: "Please fill all required fields", variant: "destructive" });
      return;
    }
    setTransferring(true);
    try {
      const data = await invokeWallet("transfer", {
        amount: Number(transferAmount), recipientAccountNo: recipientAccount,
        recipientBankCode: recipientBank, recipientName, narration,
      });
      if (!data) return;
      if (data?.error) throw new Error(data.error);
      toast({ title: "Transfer Sent! ✅" });
      setTransferOpen(false);
      setRecipientAccount(""); setRecipientBank(""); setRecipientName(""); setTransferAmount(""); setNarration("");
      onSuccess();
    } catch (err: any) {
      toast({ title: "Transfer Failed", description: err.message, variant: "destructive" });
    } finally {
      setTransferring(false);
    }
  };

  const actions = [
    {
      icon: ArrowDownLeft,
      label: "Fund",
      color: "bg-green-500/10 text-green-600 dark:text-green-400",
      onClick: () => setFundOpen(true),
    },
    {
      icon: Send,
      label: "Send",
      color: "bg-primary/10 text-primary",
      onClick: () => setTransferOpen(true),
    },
    {
      icon: QrCode,
      label: "Pay",
      color: "bg-accent/10 text-accent",
      onClick: () => toast({ title: "Coming Soon", description: "QR payments will be available soon." }),
    },
  ];

  return (
    <>
      {/* Quick Action Buttons */}
      <div className="grid grid-cols-3 gap-3">
        {actions.map((action) => (
          <button
            key={action.label}
            onClick={action.onClick}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all hover:shadow-md group"
          >
            <div className={`w-12 h-12 rounded-xl ${action.color} flex items-center justify-center group-hover:scale-105 transition-transform`}>
              <action.icon className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-foreground">{action.label}</span>
          </button>
        ))}
      </div>

      {/* Fund Dialog */}
      <Dialog open={fundOpen} onOpenChange={setFundOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fund Your Wallet</DialogTitle>
            <DialogDescription>Transfer to your virtual account from any bank.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <Card className="border-dashed border-primary/30 bg-primary/5">
              <CardContent className="py-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Account Number</p>
                <p className="text-2xl font-mono font-bold text-primary tracking-wider">
                  {wallet.dot_account_no}
                </p>
                <p className="text-xs text-muted-foreground mt-1">DOT Microfinance Bank</p>
              </CardContent>
            </Card>
            <p className="text-sm text-muted-foreground text-center">
              Transfer any amount to this account from your bank app or via USSD. It will reflect in your wallet automatically.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transfer Dialog */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Money</DialogTitle>
            <DialogDescription>Transfer funds from your wallet to any bank account.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Recipient Bank</Label>
              <Select value={recipientBank} onValueChange={setRecipientBank}>
                <SelectTrigger><SelectValue placeholder="Select bank" /></SelectTrigger>
                <SelectContent>
                  {NIGERIAN_BANKS.map((b) => (
                    <SelectItem key={b.code} value={b.code}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Account Number</Label>
              <Input placeholder="0123456789" value={recipientAccount} onChange={(e) => setRecipientAccount(e.target.value)} maxLength={10} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Recipient Name</Label>
              <Input placeholder="John Doe" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Amount (₦)</Label>
              <Input type="number" placeholder="1,000" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} min="1" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Narration (optional)</Label>
              <Input placeholder="What's this for?" value={narration} onChange={(e) => setNarration(e.target.value)} />
            </div>
            <Button onClick={handleTransfer} disabled={transferring} className="w-full mt-2">
              {transferring ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</>
              ) : (
                <><Send className="w-4 h-4 mr-2" />Send ₦{transferAmount ? Number(transferAmount).toLocaleString() : "0"}</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default WalletQuickActions;
