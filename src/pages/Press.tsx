import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import { ExternalLink, Newspaper } from "lucide-react";

const pressItems = [
  {
    outlet: "VC4A",
    title: "VC4A Mentorship Case Study: The imisi HealthCARE Journey to Investment Readiness",
    date: "September 22, 2025",
    href: "https://vc4a.com/blog/2025/09/22/vc4a-mentorship-case-study-the-imisi-healthcare-journey-to-investment-readiness/",
  },
  {
    outlet: "Lisk Africa Incubation Hub",
    title: "Meet the Startups Joining Batch 2 of Lisk's African Incubation Hub",
    date: "2025",
    href: "https://www.liskincubationhub.com/blog/meet-the-startups-joining-batch-2-of-lisk-s-african-incubation-hub",
  },
];

const Press = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-20 md:py-28">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
              <Newspaper className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
              Press & Media
            </h1>
            <p className="text-muted-foreground text-lg">
              Recent coverage and stories about imisi Health.
            </p>
          </div>

          <div className="space-y-4">
            {pressItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-card rounded-2xl border border-border p-6 shadow-soft hover:shadow-card hover:border-primary/40 transition-all group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-primary mb-1">
                      {item.outlet} · {item.date}
                    </div>
                    <h2 className="text-lg md:text-xl font-semibold text-foreground group-hover:text-primary transition-colors">
                      {item.title}
                    </h2>
                  </div>
                  <ExternalLink className="w-5 h-5 text-muted-foreground group-hover:text-primary shrink-0 mt-1" />
                </div>
              </a>
            ))}
          </div>

          <p className="text-center text-muted-foreground text-sm mt-12">
            Media inquiries:{" "}
            <a
              href="mailto:contact@imisihealth.com?subject=Press%20Inquiry"
              className="text-primary hover:underline font-medium"
            >
              contact@imisihealth.com
            </a>
          </p>
        </div>
      </main>
      <Footer />
      <DashboardFAB />
    </div>
  );
};

export default Press;
