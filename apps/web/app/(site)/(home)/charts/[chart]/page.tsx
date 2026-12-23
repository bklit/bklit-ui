import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChartExamplesGrid } from "@/components/charts/chart-examples";
import { ChartGalleryIntro } from "@/components/charts/chart-gallery-intro";
import {
  type ChartSlug,
  chartLabels,
  isChartSlug,
  validChartSlugs,
} from "@/components/charts/chart-slugs";
import { JsonLd } from "@/components/seo/json-ld";
import { chartsHubHeading } from "@/lib/chart-gallery-copy";
import { breadcrumbJsonLd, chartOgImages, pageMetadata } from "@/lib/seo";
import { source } from "@/lib/source";

const TRAILING_PERIOD_RE = /\.$/;

interface ChartPageProps {
  params: Promise<{ chart: string }>;
}

export function generateStaticParams() {
  return validChartSlugs.map((slug) => ({ chart: slug }));
}

function chartTitle(slug: ChartSlug) {
  return `React ${chartLabels[slug]} Examples`;
}

const DESCRIPTION_MAX = 155;
const TRAILING_WORD_RE = /[\s,;:—–-]+(?:and|or|with|for|plus)?$/;

/** Trim at a word boundary so Google shows the whole description. */
function clampDescription(text: string): string {
  if (text.length <= DESCRIPTION_MAX) {
    return text;
  }
  const cut = text.slice(0, DESCRIPTION_MAX - 1);
  const trimmed = cut
    .slice(0, cut.lastIndexOf(" "))
    .replace(TRAILING_WORD_RE, "");
  return `${trimmed.replace(TRAILING_WORD_RE, "")}…`;
}

function chartDescription(slug: ChartSlug) {
  const label = chartLabels[slug];
  const docsDescription = source.getPage(["components", slug])?.data
    .description;
  const lead = `Copy-paste React ${label.toLowerCase()} examples for shadcn/ui.`;
  return clampDescription(
    docsDescription
      ? `${lead} ${docsDescription.replace(TRAILING_PERIOD_RE, "")}.`
      : lead
  );
}

export async function generateMetadata({
  params,
}: ChartPageProps): Promise<Metadata> {
  const { chart } = await params;
  if (!isChartSlug(chart)) {
    notFound();
  }

  const title = chartTitle(chart);
  return pageMetadata({
    title,
    description: chartDescription(chart),
    path: `/charts/${chart}`,
    images: chartOgImages(chart, `${title} | Bklit UI`),
  });
}

export default async function ChartPage({ params }: ChartPageProps) {
  const { chart } = await params;

  if (!isChartSlug(chart)) {
    notFound();
  }

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: chartsHubHeading, path: "/charts" },
          { name: chartTitle(chart), path: `/charts/${chart}` },
        ])}
      />
      <ChartGalleryIntro slug={chart} />
      <ChartExamplesGrid chartSlug={chart} />
    </>
  );
}
