import type { Metadata } from "next";
import { ChartInstallCommand } from "@/components/charts/chart-install-command";
import { chartLabels, validChartSlugs } from "@/components/charts/chart-slugs";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { FigureGrid } from "@/components/docs/component-gallery/figure-grid";
import { GalleryHero } from "@/components/docs/component-gallery/gallery-hero";
import { InlineMarkdown } from "@/components/inline-markdown";
import { NavBadge } from "@/components/nav-badge";
import { JsonLd } from "@/components/seo/json-ld";
import {
  chartExampleCount,
  chartGalleryCopy,
  chartsHubHeading,
} from "@/lib/chart-gallery-copy";
import { getNavBadge } from "@/lib/nav-badges";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

const DESCRIPTION = `${chartExampleCount} animated, interactive chart examples for React and shadcn/ui across ${validChartSlugs.length} types, with gradient, stacked and pattern variants. MIT licensed.`;

export const metadata: Metadata = pageMetadata({
  title: `shadcn Charts & React Charts: ${chartExampleCount} Examples`,
  description: DESCRIPTION,
  path: "/charts",
});

const notes = [
  {
    title: "Install",
    body: "Each chart is a shadcn registry item. The CLI copies its source into your project, so you can edit it like any other component. The [installation guide](/docs/installation) covers registry and theme setup.",
  },
  {
    title: "Licence",
    body: "The chart components are MIT licensed, for personal and commercial work. The Studio editor has its own proprietary licence. Bklit UI is a separate project from shadcn/ui: see [how it compares with shadcn/ui charts](/compare/shadcn-charts) or [other React chart libraries](/compare).",
  },
  {
    title: "Animated charts",
    body: "Most charts animate in on load, and many also move between values when the data changes. Timing is set with props. For particle lines and WebGL shader reveals, see [chart effects](/effects).",
  },
  {
    title: "Gradients and patterns",
    body: "Fills can be solid, gradient, hatched, dotted or dithered, and default to your theme's chart colours. The [recipes](/recipes) combine them into finished styles with code, and the [patterns docs](/docs/utility/patterns) list every preset.",
  },
  {
    title: "Interactive charts",
    body: "Hovering shows tooltips on most types. Depending on the chart, you can also drag to select a range, brush, zoom, drill down or highlight a series from its legend. Each gallery shows what that type supports.",
  },
  {
    title: "Whole layouts",
    body: "For a full dashboard or a stat card, start from the [blocks](/blocks). They include the layout, headings and sample data around the charts.",
  },
] as const;

const charts = [...validChartSlugs].sort((a, b) =>
  chartLabels[a].localeCompare(chartLabels[b])
);

const chartFigures = charts.map((slug) => ({
  slug: slug as string,
  href: `/charts/${slug}`,
  title: (
    <span className="flex flex-wrap items-center gap-2">
      <span>
        {chartLabels[slug]}
        <span className="sr-only"> examples</span>
      </span>
      <NavBadge kind={getNavBadge(`/charts/${slug}`)} />
    </span>
  ),
  description: chartGalleryCopy[slug].summary,
}));

/** A line chart effect with docs but no gallery of its own. */
const particleLine = {
  slug: "particle-line",
  href: "/docs/components/particle-line",
  title: "Particle Line",
};

const figures = [...chartFigures, particleLine].sort((a, b) =>
  a.slug.localeCompare(b.slug)
);

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: chartsHubHeading,
    description: DESCRIPTION,
    url: absoluteUrl("/charts"),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: charts.length,
      itemListElement: charts.map((slug, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `React ${chartLabels[slug]} Examples`,
        url: absoluteUrl(`/charts/${slug}`),
      })),
    },
  },
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: chartsHubHeading, path: "/charts" },
  ]),
];

/** Hub for the chart galleries, drawn like the `/docs/components` index. */
export default function ChartsHubPage() {
  return (
    <div className={cn(siteContainerClassName, "@container px-0 lg:px-0")}>
      <JsonLd data={jsonLd} />
      <GalleryHero
        className="@2xl:py-12"
        description={`${chartExampleCount} animated, interactive examples across ${validChartSlugs.length} chart types. Pick a type, then copy the code or install it with the shadcn CLI.`}
        title={
          <>
            shadcn charts{" "}
            <span className="text-muted-foreground">
              and React chart examples
            </span>
          </>
        }
      >
        <ChartInstallCommand item="area-chart" />
      </GalleryHero>
      <FigureGrid figures={figures} />
      <section aria-labelledby="using-the-charts">
        <h2 className="sr-only" id="using-the-charts">
          Using the charts
        </h2>
        <div className="grid @min-[44rem]:grid-cols-3 @xl:grid-cols-2 gap-px bg-border">
          {notes.map((note) => (
            <div
              className="flex flex-col gap-1.5 bg-sidebar @min-[68rem]:px-6 px-5 py-6"
              key={note.title}
            >
              <h3 className="font-medium text-sm">{note.title}</h3>
              <p className="max-w-md text-pretty text-muted-foreground text-sm leading-relaxed">
                <InlineMarkdown source={note.body} />
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
