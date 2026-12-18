"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { ChartNav } from "@/components/charts/chart-nav";
import { chartLabels, isChartSlug } from "@/components/charts/chart-slugs";
import { drawGallery } from "@/components/design/plotter/fields";
import { Plotter } from "@/components/design/plotter/plotter";
import {
  SiteDivider,
  SitePageHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";

/**
 * Page heading for the gallery route. Each chart page gets its own H1
 * ("React Area Chart Examples") rather than one shared "Charts" heading.
 */
function galleryHeading(pathname: string | null) {
  const slug = pathname?.split("/")[2] ?? "";
  if (!isChartSlug(slug)) {
    return {
      title: "React Chart Examples",
      description:
        "Copy-paste examples for every Bklit UI chart, built for React and shadcn/ui. Preview each one live, copy the code or open it in Studio.",
    };
  }
  const label = chartLabels[slug];
  return {
    title: `React ${label} Examples`,
    description: `Copy-paste ${label.toLowerCase()} examples for React and shadcn/ui. Preview each one live, copy the code or open it in Studio.`,
  };
}

export default function ChartsLayout({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.style.scrollbarGutter = "stable";
    return () => {
      document.documentElement.style.scrollbarGutter = "";
    };
  }, []);

  const pathname = usePathname();
  const heading = galleryHeading(pathname);

  return (
    <div className="flex flex-1 flex-col">
      <SitePageHeader
        description={heading.description}
        illustration={pathname === "/charts" && <Plotter draw={drawGallery} />}
        title={heading.title}
      />
      <SiteDivider />
      <div className="flex flex-col gap-8 pt-8 pb-8 md:gap-12 md:pt-12">
        <section className={siteContainerClassName}>
          <ChartNav />
        </section>
        {children}
      </div>
    </div>
  );
}
