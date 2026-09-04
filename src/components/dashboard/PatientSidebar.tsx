import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  User,
  Calendar,
  ShieldCheck,
  Wallet,
  FileHeart,
  LogOut,
  Home,
  Share2,
  Sparkles,
  Siren,
} from "lucide-react";
import imisiLogo from "@/assets/imisi-logo-header-transparent.png";

const menuItems = [
  { title: "Profile", path: "/dashboard", icon: User },
  { title: "imisi Personal Health Assistant", path: "/dashboard/assistant", icon: Sparkles },
  { title: "Care Requests", path: "/dashboard/care-requests", icon: Siren },
  { title: "Appointments", path: "/dashboard/appointments", icon: Calendar },
  
  { title: "imisiPay", path: "/dashboard/wallet", icon: Wallet },
  { title: "imisiRecord", path: "/dashboard/records", icon: FileHeart },
  { title: "Confam Health", path: "/dashboard/confam", icon: ShieldCheck },
  { title: "Referrals", path: "/dashboard/referrals", icon: Share2 },
];

export function PatientSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const isActive = (path: string) => {
    if (path === "/dashboard") return location.pathname === "/dashboard";
    return location.pathname.startsWith(path);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <div className="p-4 border-b border-border flex items-center gap-3 cursor-pointer" onClick={() => navigate("/")}>
        {!collapsed && (
          <img src={imisiLogo} alt="imisi Health" className="h-10 w-auto" />
        )}
        {collapsed && (
          <img src={imisiLogo} alt="imisi Health" className="h-8 w-auto mx-auto" />
        )}
      </div>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Dashboard</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    onClick={() => navigate(item.path)}
                    className={`cursor-pointer transition-colors ${
                      isActive(item.path)
                        ? "bg-primary/10 text-primary font-medium"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{item.title}</span>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border p-3 space-y-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => navigate("/")}
              className="cursor-pointer hover:bg-muted/50"
            >
              <Home className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Back to Home</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleSignOut}
              className="cursor-pointer hover:bg-destructive/10 text-destructive"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Sign Out</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
