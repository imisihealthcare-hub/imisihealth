import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowDownLeft, ArrowUpRight, Receipt } from "lucide-react";
import type { Transaction } from "../DashboardWallet";

interface Props {
  transactions: Transaction[];
}

const WalletTransactions = ({ transactions }: Props) => {
  const getIcon = (tx: Transaction) => {
    if (tx.amount > 0) return <ArrowDownLeft className="w-4 h-4" />;
    return <ArrowUpRight className="w-4 h-4" />;
  };

  const getIconBg = (tx: Transaction) => {
    if (tx.amount > 0) return "bg-green-500/10 text-green-600 dark:text-green-400";
    return "bg-red-500/10 text-red-600 dark:text-red-400";
  };

  return (
    <Card className="border border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Receipt className="w-4 h-4 text-muted-foreground" />
          Transactions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <div className="text-center py-10">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
              <Receipt className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No transactions yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Fund your wallet to get started
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-3 px-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${getIconBg(tx)}`}>
                    {getIcon(tx)}
                  </div>
                  <div>
                    <p className="font-medium text-sm text-foreground leading-tight">
                      {tx.description || (tx.amount > 0 ? "Credit" : "Debit")}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {new Date(tx.created_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <p className={`font-semibold text-sm tabular-nums ${tx.amount > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                  {tx.amount > 0 ? "+" : "−"}₦{Math.abs(tx.amount).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WalletTransactions;
