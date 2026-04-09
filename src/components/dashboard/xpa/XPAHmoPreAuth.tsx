import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, CheckCircle, XCircle, Info } from "lucide-react";

interface XPAHmoPreAuthProps {
  patientId: string;
  serviceType: string | null;
}

// For now this is a UI-ready component with simulated HMO status.
// When DOT HMO API integration is live, this will make real API calls.
const XPAHmoPreAuth = ({ patientId, serviceType }: XPAHmoPreAuthProps) => {
  // Simulated HMO status — will be replaced with real DOT HMO API call
  const hmoStatus = {
    isEnrolled: false, // Will check against DOT HMO API
    planName: null as string | null,
    coverageLevel: null as string | null,
    preAuthRequired: false,
    preAuthStatus: null as "approved" | "pending" | "denied" | null,
  };

  if (!hmoStatus.isEnrolled) {
    return (
      <Card className="border-muted">
        <CardContent className="p-3 flex items-center gap-3">
          <Shield className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-muted-foreground">HMO / NHIA Status</p>
              <Badge variant="outline" className="text-[10px]">Not Enrolled</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Patient is not enrolled in any HMO plan. All charges are out-of-pocket.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={hmoStatus.preAuthStatus === 'approved' ? 'border-green-200' : hmoStatus.preAuthStatus === 'denied' ? 'border-red-200' : 'border-yellow-200'}>
      <CardContent className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <p className="text-sm font-medium">HMO Coverage</p>
          </div>
          <Badge variant="default" className="text-[10px]">
            {hmoStatus.planName}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-muted-foreground">Plan</span>
            <p className="font-medium">{hmoStatus.planName}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Coverage</span>
            <p className="font-medium">{hmoStatus.coverageLevel}</p>
          </div>
        </div>

        {hmoStatus.preAuthRequired && (
          <div className={`p-2 rounded text-xs flex items-center gap-2 ${
            hmoStatus.preAuthStatus === 'approved'
              ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
              : hmoStatus.preAuthStatus === 'denied'
              ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
              : 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400'
          }`}>
            {hmoStatus.preAuthStatus === 'approved' ? (
              <><CheckCircle className="w-3.5 h-3.5" /> Pre-authorization approved</>
            ) : hmoStatus.preAuthStatus === 'denied' ? (
              <><XCircle className="w-3.5 h-3.5" /> Pre-authorization denied — out-of-pocket</>
            ) : (
              <><AlertTriangle className="w-3.5 h-3.5" /> Pre-authorization required for {serviceType || "this service"}</>
            )}
          </div>
        )}

        {!hmoStatus.preAuthRequired && (
          <div className="p-2 rounded bg-green-50 dark:bg-green-900/20 text-xs flex items-center gap-2 text-green-700 dark:text-green-400">
            <CheckCircle className="w-3.5 h-3.5" />
            Service covered — no pre-authorization needed
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default XPAHmoPreAuth;
