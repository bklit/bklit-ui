import type { Metadata } from "next";
import Link from "next/link";
import { ChartInstallCommand } from "@/components/charts/chart-install-command";
import { chartLabels, validChartSlugs } from "@/components/charts/chart-slugs";
import { ChartTypePreview } from "@/components/charts/chart-type-preview";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { InlineMarkdown } from "@/components/inline-markdown";
import { NavBadge } from "@/components/nav-badge";
import { JsonLd } from "@/components/seo/json-ld";
import {
  chartExampleCount,
  chartGalleryCopy,
  chartGalleryGroups,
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
    body: "If you need a dashboard card rather than a bare chart, start from the [blocks](/blocks), which include the heading, figures and chart.",
  },
] as const;

const charts = chartGalleryGroups.flatMap((group) => group.slugs);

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

const rowClassName =
  "grid gap-4 border-border/64 border-t pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)] lg:gap-10";

/** Hub for the chart galleries: every chart type, grouped by job. */
export default function ChartsHubPage() {
  return (
    <div className={cn(siteContainerClassName, "flex flex-col gap-10 pb-8")}>
      <JsonLd data={jsonLd} />
      {chartGalleryGroups.map((group) => (
        <section
          aria-labelledby={group.id}
          className={rowClassName}
          key={group.id}
        >
          <div className="flex flex-col gap-1">
            <h2
              className="m-0 font-medium text-foreground text-sm"
              id={group.id}
            >
              {group.title}
            </h2>
            <p className="m-0 text-pretty text-muted-foreground text-sm">
              {group.description}
            </p>
          </div>
          <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-6 p-0 sm:gap-x-4 md:grid-cols-3">
            {group.slugs.map((slug) => (
              <li className="group relative flex flex-col gap-2" key={slug}>
                <ChartTypePreview slug={slug} />
                <div className="flex flex-col gap-0.5 px-1">
                  <h3 className="m-0 flex items-center gap-2 font-medium text-foreground text-sm">
                    <Link
                      className="rounded-xs underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring group-hover:underline"
                      href={`/charts/${slug}`}
                    >
                      {chartLabels[slug]}
                      <span className="sr-only"> examples</span>
                    </Link>
                    <NavBadge kind={getNavBadge(`/charts/${slug}`)} />
                  </h3>
                  <p className="m-0 text-pretty text-muted-foreground text-sm">
                    {chartGalleryCopy[slug].summary}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="using-the-charts" className={rowClassName}>
        <div className="flex flex-col gap-1">
          <h2
            className="m-0 font-medium text-foreground text-sm"
            id="using-the-charts"
          >
            Using the charts
          </h2>
          <p className="m-0 text-pretty text-muted-foreground text-sm">
            Installing, styling and licensing.
          </p>
        </div>
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3 className="m-0 font-medium text-foreground text-sm">Install</h3>
            <p className="m-0 text-pretty text-muted-foreground text-sm leading-relaxed">
              <InlineMarkdown source="Each chart is a shadcn registry item. The CLI copies its source into your project, so you can edit it like any other component. The [installation guide](/docs/installation) covers registry and theme setup." />
            </p>
            <ChartInstallCommand className="mt-1" item="area-chart" />
          </div>
          {notes.map((note) => (
            <div className="flex flex-col gap-1.5" key={note.title}>
              <h3 className="m-0 font-medium text-foreground text-sm">
                {note.title}
              </h3>
              <p className="m-0 text-pretty text-muted-foreground text-sm leading-relaxed">
                <InlineMarkdown source={note.body} />
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
