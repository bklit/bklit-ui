import { Icon } from "@bklitui/icons";
import { chartLabels } from "@bklitui/studio";
import type { Metadata } from "next";
import Link from "next/link";
import { validChartSlugs } from "@/components/charts/chart-slugs";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { NavBadge } from "@/components/nav-badge";
import { JsonLd } from "@/components/seo/json-ld";
import { getNavBadge } from "@/lib/nav-badges";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { source } from "@/lib/source";

const TITLE = "React Chart Examples";
const DESCRIPTION =
  "Copy-paste React chart examples for shadcn/ui: area, bar, line, pie, candlestick, heatmap, sankey and more. Preview live, copy the code or open in Studio.";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: "/charts",
});

const TRAILING_PERIOD_RE = /\.$/;

function chartSummary(slug: string) {
  return source
    .getPage(["components", slug])
    ?.data.description?.replace(TRAILING_PERIOD_RE, "");
}

/** Hub for the chart gallery: one card per chart type. */
export default function ChartsHubPage() {
  const charts = validChartSlugs.map((slug) => ({
    slug,
    label: chartLabels[slug],
    href: `/charts/${slug}`,
    summary: chartSummary(slug),
  }));

  return (
    <section className={siteContainerClassName}>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: TITLE,
            description: DESCRIPTION,
            url: absoluteUrl("/charts"),
            mainEntity: {
              "@type": "ItemList",
              itemListElement: charts.map((chart, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: `React ${chart.label} Examples`,
                url: absoluteUrl(chart.href),
              })),
            },
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: TITLE, path: "/charts" },
          ]),
        ]}
      />
      <ul className="m-0 grid list-none gap-3 p-0 pb-8 sm:grid-cols-2 lg:grid-cols-3">
        {charts.map((chart) => (
          <li key={chart.slug}>
            <Link
              className="group flex h-full flex-col gap-2 rounded-xl border border-border/64 bg-card/48 p-5 transition-colors hover:border-border hover:bg-card"
              href={chart.href}
            >
              <span className="flex items-center gap-2">
                <h2 className="m-0 font-heading font-semibold text-foreground text-lg">
                  {`React ${chart.label}`}
                </h2>
                <NavBadge
                  kind={getNavBadge(`/docs/components/${chart.slug}`)}
                />
              </span>
              {chart.summary ? (
                <p className="m-0 line-clamp-3 text-pretty text-muted-foreground text-sm">
                  {chart.summary}.
                </p>
              ) : null}
              <span className="mt-auto inline-flex items-center gap-1 pt-2 font-medium text-foreground text-sm">
                View examples
                <Icon
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  name="IconChevronRight"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
