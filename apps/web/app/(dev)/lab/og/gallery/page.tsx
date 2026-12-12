import { chartLabels } from "@bklitui/studio";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { validChartSlugs } from "@/components/charts/chart-slugs";
import { getChangelogEntries } from "@/lib/changelog";
import {
  changelogOgImagePath,
  changelogOgSubject,
  chartOgImagePath,
  chartOgRenderPath,
  docsOgImagePath,
  docsOgSubject,
  effectsOgImagePath,
  homeOgImagePath,
  OG_DOCS_SLUGS,
} from "@/lib/chart-og";
import { type GalleryGroup, OgGalleryClient } from "./og-gallery-client";

/**
 * Lab: every OG image design the site ships, once each. Product shots render
 * live from their internal render page (`/og/...`), so card changes show on
 * reload without a headless capture; static and `ImageResponse` cards load as
 * images. `/lab/og/review` checks the og:image each route advertises instead.
 * 404 on production.
 */
export const metadata: Metadata = {
  title: "OG gallery",
  robots: { index: false, follow: false },
};

function groups(): GalleryGroup[] {
  return [
    {
      title: "Site",
      items: [
        {
          id: "home",
          label: "Home",
          usedOn: "/",
          live: {
            wide: chartOgRenderPath("site:home"),
            square: chartOgRenderPath("site:home", "square"),
          },
          image: { wide: homeOgImagePath(), square: homeOgImagePath("square") },
        },
        {
          id: "effects",
          label: "Effects",
          usedOn: "/effects",
          live: {
            wide: chartOgRenderPath("site:effects"),
            square: chartOgRenderPath("site:effects", "square"),
          },
          image: {
            wide: effectsOgImagePath(),
            square: effectsOgImagePath("square"),
          },
        },
        {
          id: "default",
          label: "Default",
          usedOn:
            "Every page without its own card, README (static PNG of the home card)",
          image: { wide: "/opengraph-image.png" },
        },
      ],
    },
    {
      title: "Charts",
      items: validChartSlugs.map((slug) => ({
        id: `chart:${slug}`,
        label: chartLabels[slug],
        usedOn: `/charts/${slug}, /docs/components/${slug}`,
        live: {
          wide: chartOgRenderPath(slug),
          square: chartOgRenderPath(slug, "square"),
        },
        image: {
          wide: chartOgImagePath(slug),
          square: chartOgImagePath(slug, "square"),
        },
      })),
    },
    {
      title: "Docs utility",
      items: OG_DOCS_SLUGS.map((slug) => ({
        id: `docs:${slug}`,
        label: slug,
        usedOn: `/docs/utility/${slug}`,
        live: {
          wide: chartOgRenderPath(docsOgSubject(slug)),
          square: chartOgRenderPath(docsOgSubject(slug), "square"),
        },
        image: {
          wide: docsOgImagePath(slug),
          square: docsOgImagePath(slug, "square"),
        },
      })),
    },
    {
      title: "Changelog",
      items: [
        {
          id: "changelog",
          label: "Changelog index",
          usedOn: "/changelog",
          live: { wide: chartOgRenderPath(changelogOgSubject()) },
          image: { wide: changelogOgImagePath() },
        },
        ...getChangelogEntries().map((entry) => ({
          id: `changelog:${entry.slug}`,
          label: entry.title,
          usedOn: entry.url,
          live: { wide: chartOgRenderPath(changelogOgSubject(entry.slug)) },
          image: { wide: changelogOgImagePath(entry.slug) },
        })),
      ],
    },
  ];
}

export default function OgGalleryPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-8 px-6 py-8">
      <OgGalleryClient groups={groups()} />
    </main>
  );
}
