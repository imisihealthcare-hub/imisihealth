import { Button } from "@/components/ui/button";
import { Menu, X, ChevronDown, User, Shield, Bot, ShieldCheck, CreditCard, FileHeart, Building2, Calendar, Wallet } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import imisiLogo from "@/assets/imisi-logo-header-transparent.png";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import ThemeToggle from "@/components/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const solutions = [
  { 
    label: "imisi", 
    description: "Personal health assistant to understand your health and access verified care faster",
    href: "/#ai-assistant", 
    icon: Bot,
    iconBg: "bg-[#000ec3]"
  },
  { 
    label: "Confam Health", 
    description: "Micro-health insurance plan for the informal sector with interest-free credit facility",
    href: "/confamhealth", 
    icon: ShieldCheck,
    iconBg: "bg-emerald-500"
  },
  { 
    label: "imisiPay", 
    description: "Unified payment system for healthcare services, insurance, and prescriptions",
    href: "/imisipay", 
    icon: CreditCard,
    iconBg: "bg-amber-500"
  },
  { 
    label: "imisiRecord", 
    description: "Secure digital health record for storing and sharing medical history across providers",
    href: "#", 
    icon: FileHeart,
    iconBg: "bg-rose-500"
  },
];

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isProvider, setIsProvider] = useState(false);
  const [isPatient, setIsPatient] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    const checkUserStatus = async () => {
      if (!user) {
        setIsAdmin(false);
        setIsProvider(false);
        setIsPatient(false);
        return;
      }

      // Check admin status
      const { data: adminData, error: adminError } = await supabase.rpc('has_role', {
        _user_id: user.id,
        _role: 'admin'
      });

      if (!adminError && adminData === true) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }

      // Check provider status
      const { data: providerData } = await supabase
        .from('providers')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      setIsProvider(!!providerData);

      // Check patient status
      const { data: patientData } = await supabase
        .from('patients')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      setIsPatient(!!patientData);
    };

    checkUserStatus();
  }, [user]);

  const handleNavigation = (href: string) => {
    setIsMenuOpen(false);
    
    // Check if it's a hash link
    if (href.startsWith("/#")) {
      const hash = href.substring(2); // Remove the leading /#
      if (location.pathname === "/") {
        // Already on home page, just scroll
        const element = document.getElementById(hash);
        element?.scrollIntoView({ behavior: "smooth" });
      } else {
        // Navigate to home page, then scroll after a short delay
        navigate("/");
        setTimeout(() => {
          const element = document.getElementById(hash);
          element?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    } else if (href.startsWith("#")) {
      const hash = href.substring(1); // Remove the leading #
      if (location.pathname === "/") {
        const element = document.getElementById(hash);
        element?.scrollIntoView({ behavior: "smooth" });
      } else {
        navigate("/");
        setTimeout(() => {
          const element = document.getElementById(hash);
          element?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    }
  };

  const navLinks = [
    { label: "About", href: "/about", isRoute: true },
    { label: "How It Works", href: "#how-it-works", isRoute: false },
    { label: "Marketplace", href: "#providers", isRoute: false },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white backdrop-blur-lg border-b border-border/50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center group">
            <img 
              src={imisiLogo} 
              alt="imisi Health" 
              className="h-12 md:h-16 w-auto object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              link.isRoute ? (
                <Link
                  key={link.label}
                  to={link.href}
                  className="text-muted-foreground hover:text-foreground font-medium transition-colors"
                >
                  {link.label}
                </Link>
              ) : (
                <button
                  key={link.label}
                  onClick={() => handleNavigation(link.href)}
                  className="text-muted-foreground hover:text-foreground font-medium transition-colors"
                >
                  {link.label}
                </button>
              )
            ))}
            
            {/* Solutions Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium transition-colors outline-none">
                Solutions
                <ChevronDown className="w-4 h-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center" className="w-80 p-2">
                {solutions.map((solution) => (
                  <DropdownMenuItem
                    key={solution.label}
                    onClick={() => {
                      if (solution.href.startsWith("/") && !solution.href.startsWith("/#")) {
                        navigate(solution.href);
                      } else {
                        handleNavigation(solution.href);
                      }
                    }}
                    className="cursor-pointer p-3 flex items-start gap-3 rounded-lg hover:bg-muted focus:bg-muted"
                  >
                    <div className={`${solution.iconBg} p-2 rounded-lg flex-shrink-0`}>
                      <solution.icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold text-foreground">{solution.label}</span>
                      <span className="text-xs text-muted-foreground leading-relaxed">{solution.description}</span>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            {user ? (
              <>
                {isAdmin && (
                  <Button variant="outline" size="sm" onClick={() => navigate("/admin")} className="dark:bg-[#000ec3] dark:text-white dark:border-[#000ec3] dark:hover:bg-[#000ec3]/90">
                    <Shield className="w-4 h-4 mr-2" />
                    Admin
                  </Button>
                )}
                {isProvider && (
                  <Button variant="outline" size="sm" onClick={() => navigate("/provider-dashboard")} className="dark:bg-secondary dark:text-white dark:border-secondary dark:hover:bg-secondary/90">
                    <Building2 className="w-4 h-4 mr-2" />
                    Dashboard
                  </Button>
                )}
                {isPatient && (
                  <Button variant="outline" size="sm" onClick={() => navigate("/appointments")} className="dark:bg-primary dark:text-white dark:border-primary dark:hover:bg-primary/90">
                    <Calendar className="w-4 h-4 mr-2" />
                    Appointments
                  </Button>
                )}
                {isPatient && (
                  <Button variant="outline" size="sm" onClick={() => navigate("/imisipay")} className="dark:bg-amber-600 dark:text-white dark:border-amber-600 dark:hover:bg-amber-700">
                    <Wallet className="w-4 h-4 mr-2" />
                    Wallet
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => navigate("/profile")} className="dark:text-gray-700 dark:hover:bg-gray-100">
                  <User className="w-4 h-4 mr-2" />
                  My Profile
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate("/patient-auth")} className="dark:text-gray-700 dark:hover:bg-gray-100">
                  Sign In
                </Button>
                <Button variant="hero" size="sm" onClick={() => navigate("/patient-auth?signup=true")} className="dark:bg-[#000ec3] dark:text-white dark:hover:bg-[#000ec3]/90">
                  Get Started
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              className="p-2 hover:bg-muted rounded-lg transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-border animate-slide-up">
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) => (
                link.isRoute ? (
                  <Link
                    key={link.label}
                    to={link.href}
                    className="px-4 py-3 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg font-medium transition-all"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                ) : (
                  <button
                    key={link.label}
                    onClick={() => handleNavigation(link.href)}
                    className="px-4 py-3 text-left text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg font-medium transition-all"
                  >
                    {link.label}
                  </button>
                )
              ))}
              
              {/* Solutions Section in Mobile */}
              <div className="px-4 py-3">
                <p className="font-medium text-foreground mb-3">Solutions</p>
                <div className="flex flex-col gap-2 pl-2">
                  {solutions.map((solution) => (
                    <button
                      key={solution.label}
                      onClick={() => handleNavigation(solution.href)}
                      className="py-3 px-3 text-left rounded-lg transition-all flex items-start gap-3 hover:bg-muted"
                    >
                      <div className={`${solution.iconBg} p-2 rounded-lg flex-shrink-0`}>
                        <solution.icon className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-foreground">{solution.label}</span>
                        <span className="text-xs text-muted-foreground leading-relaxed">{solution.description}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="flex flex-col gap-2 mt-4 px-4">
                {user ? (
                  <>
                    {isAdmin && (
                      <Button variant="outline" className="w-full" onClick={() => { setIsMenuOpen(false); navigate("/admin"); }}>
                        <Shield className="w-4 h-4 mr-2" />
                        Admin Dashboard
                      </Button>
                    )}
                    {isProvider && (
                      <Button variant="outline" className="w-full" onClick={() => { setIsMenuOpen(false); navigate("/provider-dashboard"); }}>
                        <Building2 className="w-4 h-4 mr-2" />
                        Provider Dashboard
                      </Button>
                    )}
                    {isPatient && (
                      <Button variant="outline" className="w-full" onClick={() => { setIsMenuOpen(false); navigate("/appointments"); }}>
                        <Calendar className="w-4 h-4 mr-2" />
                        My Appointments
                      </Button>
                    )}
                    {isPatient && (
                      <Button variant="outline" className="w-full" onClick={() => { setIsMenuOpen(false); navigate("/imisipay"); }}>
                        <Wallet className="w-4 h-4 mr-2" />
                        My Wallet
                      </Button>
                    )}
                    <Button variant="outline" className="w-full" onClick={() => { setIsMenuOpen(false); navigate("/profile"); }}>
                      <User className="w-4 h-4 mr-2" />
                      My Profile
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" className="w-full" onClick={() => { setIsMenuOpen(false); navigate("/patient-auth"); }}>
                      Sign In
                    </Button>
                    <Button variant="hero" className="w-full" onClick={() => { setIsMenuOpen(false); navigate("/patient-auth?signup=true"); }}>
                      Get Started
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
