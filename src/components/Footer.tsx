import { Mail, Phone, MapPin, Linkedin, Youtube, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { toast } from "@/hooks/use-toast";
import imisiFooterLogo from "@/assets/imisi-footer-logo.jpg";

const XIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const Footer = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const footerLinks: Record<string, { label: string; href: string; disabled?: boolean }[]> = {
    Services: [
      { label: "Telemedicine", href: "/marketplace" },
      { label: "Book Lab Tests", href: "/marketplace" },
      { label: "Order Medications", href: "/marketplace" },
      { label: "Health Insurance", href: "/marketplace" },
      { label: "Marketplace", href: "/marketplace" },
    ],
    Company: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "#", disabled: true },
      { label: "Press", href: "/press" },
      { label: "Partners", href: "#", disabled: true },
    ],
    Developers: [
      { label: "API Documentation", href: "/api-docs" },
      { label: "Partner Program", href: "/api-docs" },
    ],
    Support: [
      { label: "Contact Us", href: "mailto:contact@imisihealth.com" },
      { label: "FAQs", href: "/about#faq" },
      { label: "Terms of Service", href: "#", disabled: true },
      { label: "Privacy Policy", href: "#", disabled: true },
    ],
  };

  const socialLinks = [
    { icon: Linkedin, href: "https://www.linkedin.com/company/imisi-healthcare/", label: "LinkedIn" },
    { icon: Youtube, href: "https://youtube.com/@imisihealthcare?si=L97v0pzoLInvWGtO", label: "YouTube" },
    { icon: XIcon, href: "https://x.com/imisihealthcare", label: "X (Twitter)" },
    { icon: Instagram, href: "https://www.instagram.com/imisihealthcare/", label: "Instagram" },
  ];

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    setIsSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    toast({
      title: "Subscribed!",
      description: "You've been added to our newsletter.",
    });
    setEmail("");
    setIsSubmitting(false);
  };

  return (
    <footer className="py-16" style={{ backgroundColor: '#000ec3' }}>
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-12 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <a href="/" className="flex items-center mb-6">
              <img 
                src={imisiFooterLogo} 
                alt="imisi Health" 
                className="h-20 w-auto object-contain"
              />
            </a>
            <p className="text-white/80 mb-6 max-w-sm">
              Nigeria's leading AI-powered healthcare marketplace. Connecting patients with quality care, faster than ever.
            </p>
            <div className="space-y-3 mb-6">
              <p className="flex items-start gap-3 text-white/80 text-sm">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                2 Chinda Street, off Stadium Road, Elekahia, Port Harcourt, Rivers State
              </p>
              <a href="mailto:contact@imisihealth.com" className="flex items-center gap-3 text-white/80 hover:text-white transition-colors text-sm">
                <Mail className="w-4 h-4" />
                contact@imisihealth.com
              </a>
              <a href="tel:+2349164738883" className="flex items-center gap-3 text-white/80 hover:text-white transition-colors text-sm">
                <Phone className="w-4 h-4" />
                +234 916 473 8883
              </a>
            </div>
            
            {/* Social Media Links */}
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:bg-white hover:text-[#000ec3] transition-all"
                  aria-label={social.label}
                >
                  <social.icon />
                </a>
              ))}
            </div>
          </div>

          {/* Newsletter Signup */}
          <div>
            <h4 className="font-semibold text-white mb-4">Stay Updated</h4>
            <p className="text-white/80 text-sm mb-4">
              Subscribe to our newsletter for health tips, updates, and exclusive offers.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="space-y-3">
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                required
              />
              <Button 
                type="submit" 
                className="w-full bg-white text-[#000ec3] hover:bg-white/90"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Subscribing..." : "Subscribe"}
              </Button>
            </form>
          </div>

          {/* Links Columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-semibold text-white mb-4">{category}</h4>
              <ul className="space-y-3">
                {links.map(({ label, href, disabled }) => {
                  const isRoute = href.startsWith("/");
                  return (
                    <li key={label}>
                      {disabled ? (
                        <span
                          className="text-white/70 text-sm cursor-not-allowed"
                          aria-disabled="true"
                          title="Coming soon"
                        >
                          {label}
                        </span>
                      ) : isRoute ? (
                        <Link
                          to={href}
                          className="text-white/80 hover:text-white transition-colors text-sm"
                        >
                          {label}
                        </Link>
                      ) : (
                        <a
                          href={href}
                          className="text-white/80 hover:text-white transition-colors text-sm"
                        >
                          {label}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/80">
            © 2026 imisi HealthCARE LTD. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span className="text-sm text-white/70 cursor-not-allowed" aria-disabled="true" title="Coming soon">
              Terms
            </span>
            <span className="text-sm text-white/70 cursor-not-allowed" aria-disabled="true" title="Coming soon">
              Privacy
            </span>
            <Link to="/about" className="text-sm text-white/80 hover:text-white transition-colors">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
