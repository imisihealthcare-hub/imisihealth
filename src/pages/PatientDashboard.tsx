import { useEffect } from "react";
import { useNavigate, Routes, Route } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { PatientSidebar } from "@/components/dashboard/PatientSidebar";
import DashboardProfile from "@/components/dashboard/DashboardProfile";
import DashboardAppointments from "@/components/dashboard/DashboardAppointments";

import DashboardWallet from "@/components/dashboard/DashboardWallet";
import DashboardRecords from "@/components/dashboard/DashboardRecords";
import DashboardReferrals from "@/components/dashboard/DashboardReferrals";
import DashboardAssistant from "@/components/dashboard/DashboardAssistant";
import DashboardCareRequests from "@/components/dashboard/DashboardCareRequests";
import DashboardConfam from "@/components/dashboard/DashboardConfam";
import DashboardConfamRenew from "@/components/dashboard/DashboardConfamRenew";

import { Loader2 } from "lucide-react";

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/patient-auth");
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <PatientSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border px-4 bg-background sticky top-0 z-10">
            <SidebarTrigger className="mr-4" />
            <span className="font-semibold text-foreground">Patient Dashboard</span>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto">
            <div className="max-w-4xl mx-auto">
              <Routes>
                <Route index element={<DashboardProfile />} />
                <Route path="assistant" element={<DashboardAssistant />} />
                <Route path="care-requests" element={<DashboardCareRequests />} />
                <Route path="appointments" element={<DashboardAppointments />} />
                
                <Route path="wallet" element={<DashboardWallet />} />
                <Route path="records" element={<DashboardRecords />} />
                <Route path="referrals" element={<DashboardReferrals />} />
                <Route path="confam" element={<DashboardConfam />} />
                <Route path="confam/renew" element={<DashboardConfamRenew />} />
                <Route path="confamhealth" element={<DashboardConfam />} />
                <Route path="*" element={<DashboardProfile />} />

              </Routes>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default PatientDashboard;
