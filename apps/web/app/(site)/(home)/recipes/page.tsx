import type { Metadata } from "next";
import { RecipesGallery } from "@/components/recipes/recipes-gallery";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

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
      {/* Hero (title, search, filters) and results share the gallery's URL state. */}
      <RecipesGallery />
    </main>
  );
}
