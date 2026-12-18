import type { Metadata } from "next";
import { DesignHeroCanvas } from "@/components/design/design-hero-canvas";
import { HomeAgentSkills } from "@/components/design/home-agent-skills";
import { HomeHeroSection } from "@/components/design/home-hero-section";
import {
  SiteDivider,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { UsedBySection } from "@/components/design/used-by-section";
import { HomeFaqSection } from "@/components/home-community/home-faq-section";
import { HomeSponsorsSection } from "@/components/home-community/home-sponsors-section";
import { HomeTestimonialsSection } from "@/components/home-community/home-testimonials-section";
import { HomeShowcaseSection } from "@/components/home-showcase/home-showcase-section";
import { JsonLd } from "@/components/seo/json-ld";
import { homeFaqJsonLd } from "@/lib/home-faq";
import {
  homeOgImages,
  pageMetadata,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  softwareJsonLd,
} from "@/lib/seo";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = pageMetadata({
  title: SITE_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: "/",
  images: homeOgImages(),
});

const homeJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
  },
  ...softwareJsonLd(),
  homeFaqJsonLd(),
];

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <JsonLd data={homeJsonLd} />
      <HomeHeroSection>
        <div className={`${siteContainerClassName} py-8 md:py-10`}>
          <DesignHeroCanvas />
        </div>
      </HomeHeroSection>
      <SiteDivider />
      <HomeAgentSkills />
      <SiteDivider />
      <HomeShowcaseSection />
      <SiteDivider />
      <UsedBySection />
      <SiteDivider />
      <HomeTestimonialsSection />
      <SiteDivider />
      <HomeSponsorsSection />
      <SiteDivider />
      <HomeFaqSection />
    </main>
  );
}
