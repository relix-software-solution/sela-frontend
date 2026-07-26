import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicHero } from "@/components/public/PublicHero";
import { ServicesSection } from "@/components/public/ServicesSection";
import { HowItWorksSection } from "@/components/public/HowItWorksSection";
import { PlatformCTASection } from "@/components/public/PlatformCTASection";
import { AboutSelaSection } from "@/components/public/AboutSelaSection";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { PublicSiteBackdrop } from "@/components/public/PublicSiteBackdrop";

export default function HomePage() {
  return (
    <PublicPageShell>
      <main className="relative isolate min-h-screen overflow-hidden bg-transparent">
        <PublicSiteBackdrop />

        <PublicNavbar />
        <PublicHero />
        <ServicesSection />
        <HowItWorksSection />
        <PlatformCTASection />
        <AboutSelaSection />
        <PublicFooter />
      </main>
    </PublicPageShell>
  );
}
