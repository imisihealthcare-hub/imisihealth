import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { LayoutDashboard } from "lucide-react";

const DashboardFAB = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(user ? "/dashboard" : "/patient-auth")}
      className="fixed bottom-6 right-6 z-50 bg-primary text-primary-foreground p-4 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95"
      aria-label="Go to Dashboard"
    >
      <LayoutDashboard className="w-6 h-6" />
    </button>
  );
};

export default DashboardFAB;
