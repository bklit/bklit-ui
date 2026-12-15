import type { Metadata } from "next";
import {
  SiteDivider,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { RecipesGallery } from "@/components/recipes/recipes-gallery";
import { RecipesHero } from "@/components/recipes/recipes-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "React Chart Recipes",
  description:
    "Copy-ready style recipes for Bklit UI React charts: pattern backgrounds, squircle bars, custom hover indicators, forecasts and more, with code and AI prompts.",
  path: "/recipes",
});

export default function RecipesPage() {
  return (
    <main className="flex flex-1 flex-col">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Recipes", path: "/recipes" },
        ])}
      />
      <RecipesHero />
      <SiteDivider />
      <section
        className={cn(
          siteContainerClassName,
          "scroll-mt-(--site-header-height) pt-8 pb-12 md:pt-12"
        )}
        id="recipes"
      >
        <RecipesGallery />
      </section>
    </main>
  );
}
