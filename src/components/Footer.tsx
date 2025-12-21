import { Heart, Mail, Phone, MapPin, Linkedin, Youtube, Instagram } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { toast } from "@/hooks/use-toast";
import whatsappLogo from "@/assets/whatsapp-logo.jpeg";
import vc4aLogo from "@/assets/vc4a-logo.png";

const XIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const VC4AIcon = () => (
  <img src={vc4aLogo} alt="VC4A" className="w-5 h-5 object-contain rounded-full" />
);

const WhatsAppIcon = () => (
  <img src={whatsappLogo} alt="WhatsApp" className="w-5 h-5 object-contain rounded-full" />
);

const Footer = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const footerLinks = {
    Services: ["Telemedicine", "Book Lab Tests", "Order Medications", "Health Insurance", "Marketplace"],
    Company: ["About Us", "Careers", "Press", "Blog", "Partners"],
    Support: ["Help Center", "Contact Us", "FAQs", "Terms of Service", "Privacy Policy"],
  };

  const socialLinks = [
    { icon: Linkedin, href: "https://www.linkedin.com/company/imisi-healthcare/", label: "LinkedIn" },
    { icon: VC4AIcon, href: "https://vc4a.com/ventures/imisi-healthcare/?lang=en", label: "VC4A" },
    { icon: Youtube, href: "https://youtube.com/@imisihealthcare?si=L97v0pzoLInvWGtO", label: "YouTube" },
    { icon: XIcon, href: "https://x.com/imisihealthcare", label: "X (Twitter)" },
    { icon: Instagram, href: "https://www.instagram.com/imisihealthcare/", label: "Instagram" },
    { icon: WhatsAppIcon, href: "https://wa.me/2349164738883", label: "WhatsApp" },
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
    <footer className="bg-foreground text-primary-foreground/90 py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-12 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <a href="/" className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Heart className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-primary-foreground">
                Imisi<span className="text-primary">Health</span>
              </span>
            </a>
            <p className="text-primary-foreground/70 mb-6 max-w-sm">
              Nigeria's leading AI-powered healthcare marketplace. Connecting patients with quality care, faster than ever.
            </p>
            <div className="space-y-3 mb-6">
              <a href="mailto:contact@imisihealth.com" className="flex items-center gap-3 text-primary-foreground/70 hover:text-primary transition-colors">
                <Mail className="w-4 h-4" />
                contact@imisihealth.com
              </a>
              <a href="tel:+2349164738883" className="flex items-center gap-3 text-primary-foreground/70 hover:text-primary transition-colors">
                <Phone className="w-4 h-4" />
                +234 916 473 8883
              </a>
              <div className="flex items-center gap-3 text-primary-foreground/70">
                <MapPin className="w-4 h-4" />
                Port Harcourt, Rivers State, Nigeria
              </div>
            </div>
            
            {/* Social Media Links */}
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-primary-foreground/10 flex items-center justify-center text-primary-foreground/70 hover:bg-primary hover:text-primary-foreground transition-all"
                  aria-label={social.label}
                >
                  <social.icon />
                </a>
              ))}
            </div>
          </div>

          {/* Newsletter Signup */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">Stay Updated</h4>
            <p className="text-primary-foreground/70 text-sm mb-4">
              Subscribe to our newsletter for health tips, updates, and exclusive offers.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="space-y-3">
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/50"
                required
              />
              <Button 
                type="submit" 
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Subscribing..." : "Subscribe"}
              </Button>
            </form>
          </div>

          {/* Links Columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-semibold text-primary-foreground mb-4">{category}</h4>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-primary-foreground/70 hover:text-primary transition-colors text-sm"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {/* Bottom Bar */}
        <div className="pt-8 border-t border-primary-foreground/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-primary-foreground/50">
            © 2026 Imisi HealthCARE LTD. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-sm text-primary-foreground/50 hover:text-primary transition-colors">
              Terms
            </a>
            <a href="#" className="text-sm text-primary-foreground/50 hover:text-primary transition-colors">
              Privacy
            </a>
            <a href="#" className="text-sm text-primary-foreground/50 hover:text-primary transition-colors">
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
