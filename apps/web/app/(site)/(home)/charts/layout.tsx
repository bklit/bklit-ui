"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, ViewTransition } from "react";
import { ChartNav } from "@/components/charts/chart-nav";
import {
  type ChartSlug,
  chartLabels,
  isChartSlug,
} from "@/components/charts/chart-slugs";
import {
  SiteDivider,
  SitePageHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import {
  Diagram,
  getPlate,
} from "@/components/docs/component-gallery/catalogue";

/** Each chart page gets its own H1 rather than one shared "Charts" heading. */
function galleryHeading(slug: ChartSlug) {
  const label = chartLabels[slug];
  return {
    title: `React ${label} Examples`,
    description: `Copy-paste ${label.toLowerCase()} examples for React and shadcn/ui. Preview each one live, copy the code or open it in Studio.`,
  };
}

export default function ChartsLayout({ children }: { children: ReactNode }) {
  const slug = usePathname()?.split("/")[2] ?? "";
  const isGallery = isChartSlug(slug);

  useEffect(() => {
    if (!isGallery) {
      return;
    }
    document.documentElement.style.scrollbarGutter = "stable";
    return () => {
      document.documentElement.style.scrollbarGutter = "";
    };
  }, [isGallery]);

  // The `/charts` hub draws its own hero and grid.
  if (!isGallery) {
    return <main className="flex flex-1 flex-col">{children}</main>;
  }
  const heading = galleryHeading(slug);
  const plate = getPlate(slug);

  return (
    <main className="flex flex-1 flex-col">
      {/* Fades with the page content below; the tab strip stays put. */}
      <ViewTransition
        default="none"
        enter="page-fade"
        exit="page-fade"
        key={slug}
      >
        <SitePageHeader
          description={heading.description}
          illustration={
            plate ? (
              <div className="mx-auto hidden w-full max-w-sm py-6 lg:block">
                <Diagram Drawing={plate[0]} />
              </div>
            ) : null
          }
          title={heading.title}
        />
      </ViewTransition>
      <SiteDivider />
      <div className="flex flex-col gap-8 pt-8 pb-8 md:gap-12 md:pt-12">
        <section className={siteContainerClassName}>
          <ChartNav />
        </section>
        {children}
      </div>
    </main>
  );
}
