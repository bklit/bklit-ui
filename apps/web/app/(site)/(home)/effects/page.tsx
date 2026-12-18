import type { Metadata } from "next";
import Link from "next/link";
import { LightLoom } from "@/components/design/plotter/illustrations";
import {
  SiteDivider,
  SitePageHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { EffectsGrid } from "@/components/effects/effects-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { breadcrumbJsonLd, effectsOgImages, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "React Chart Shader Effects",
  description:
    "WebGL shader effects for React charts: aurora, strings, electric, glitch and matrix light that rides each chart's reveal and wakes on hover.",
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
      <SitePageHeader
        actions={
          <Button
            render={<Link href="/docs/utility/shader-reveal" />}
            size="lg"
          >
            Read the docs
          </Button>
        }
        description="GPU light for the charts you already have. Each effect rides the chart's own enter animation, then wakes around the pointer on hover. One child component, no changes to the chart."
        illustration={<LightLoom />}
        title="Effects"
      />
      <SiteDivider />
      <section className={cn(siteContainerClassName, "pt-8 pb-12 md:pt-12")}>
        <EffectsGrid />
      </section>
    </main>
  );
}
