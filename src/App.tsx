import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ScrollToTop from "@/components/ScrollToTop";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";
import About from "./pages/About";
import Auth from "./pages/Auth";
import PatientAuth from "./pages/PatientAuth";
import ProviderAuth from "./pages/ProviderAuth";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import PatientDashboard from "./pages/PatientDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ProviderDashboard from "./pages/ProviderDashboard";
import Appointments from "./pages/Appointments";
import Wallet from "./pages/Wallet";
import ReferralLeaderboard from "./pages/ReferralLeaderboard";
import Marketplace from "./pages/Marketplace";
import ProviderDetail from "./pages/ProviderDetail";
import TrackReferral from "./pages/TrackReferral";
import NotFound from "./pages/NotFound";
import ApiDocs from "./pages/ApiDocs";
import Press from "./pages/Press";
import ConfamHealth from "./pages/ConfamHealth";
import ConfamConfirmation from "./pages/ConfamConfirmation";
import ConfamBankTransfer from "./pages/ConfamBankTransfer";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/about" element={<About />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/patient-auth" element={<PatientAuth />} />
              <Route path="/provider-auth" element={<ProviderAuth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/dashboard/*" element={<PatientDashboard />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/provider-dashboard" element={<ProviderDashboard />} />
              <Route path="/provider-dashboard/*" element={<ProviderDashboard />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/imisipay" element={<Wallet />} />
              <Route path="/referral-leaderboard" element={<ReferralLeaderboard />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/marketplace/provider/:providerId" element={<ProviderDetail />} />
              <Route path="/track-referral/:token" element={<TrackReferral />} />
              <Route path="/api-docs" element={<ApiDocs />} />
              <Route path="/press" element={<Press />} />
              <Route path="/confam-health" element={<ConfamHealth />} />
              <Route path="/confam-health/confirmation" element={<ConfamConfirmation />} />
              <Route path="/confam-health/bank-transfer" element={<ConfamBankTransfer />} />

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
