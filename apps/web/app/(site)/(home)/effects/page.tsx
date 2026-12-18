import type { Metadata } from "next";
import { SiteDivider } from "@/components/design/site-chrome";
import { EffectsGrid, EffectsHeader } from "@/components/effects/effects-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, effectsOgImages, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "React Chart Effects",
  description:
    "Explore interactive particle lines, animated data transitions and WebGL shader effects for React charts, including aurora, strings, glitch, matrix and electric.",
  path: "/effects",
  images: effectsOgImages("Effects | Bklit UI"),
});

export default function EffectsPage() {
  return (
    <main className="flex flex-1 flex-col">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Effects", path: "/effects" },
        ])}
      />
      <EffectsHeader />
      <SiteDivider />
      <EffectsGrid />
    </main>
  );
}
