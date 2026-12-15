import { Icon } from "@bklitui/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { CompareMatrixTable } from "@/components/compare/compare-matrix-table";
import {
  SiteDivider,
  SitePageHeader,
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { InlineMarkdown } from "@/components/inline-markdown";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import {
  compareHubFaq,
  compareHubTitle,
  compareLibraries,
  whyBklit,
} from "@/lib/compare";
import { compareMatrixColumns } from "@/lib/compare-matrix";
import { inlineMarkdownText } from "@/lib/inline-markdown";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  DEFAULT_OG_IMAGE,
  pageMetadata,
  softwareJsonLd,
} from "@/lib/seo";
import { cn } from "@/lib/utils";

const DESCRIPTION =
  "Compare Bklit UI with Recharts, Chart.js, ECharts, TanStack Charts, Nivo, visx, ApexCharts, MUI X, Highcharts, Plotly and Tremor in one sourced feature matrix.";

export const metadata: Metadata = pageMetadata({
  title: compareHubTitle,
  description: DESCRIPTION,
  path: "/compare",
  images: [
    { ...DEFAULT_OG_IMAGE, alt: "Feature matrix of React chart libraries" },
  ],
});

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: compareHubTitle,
    description: DESCRIPTION,
    url: absoluteUrl("/compare"),
    about: { "@id": absoluteUrl("/#software") },
    mainEntity: {
      "@type": "ItemList",
      name: "React chart library comparisons",
      numberOfItems: compareLibraries.length,
      itemListElement: compareLibraries.map((library, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: library.heading,
        url: absoluteUrl(`/compare/${library.slug}`),
      })),
    },
    hasPart: {
      "@type": "Table",
      "@id": absoluteUrl("/compare#feature-matrix"),
      name: "React chart library feature matrix",
      about: compareMatrixColumns.map((column) => column.name).join(", "),
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: compareHubFaq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: inlineMarkdownText(item.answer),
      },
    })),
  },
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Compare", path: "/compare" },
  ]),
  ...softwareJsonLd(),
];

export default function CompareHubPage() {
  return (
    <main className="flex flex-1 flex-col pb-16 md:pb-24">
      <JsonLd data={jsonLd} />
      <SitePageHeader
        actions={
          <>
            <Button render={<Link href="#feature-matrix" />}>
              See the feature matrix
            </Button>
            <Button render={<Link href="/benchmarks" />} variant="outline">
              Run the live benchmark
            </Button>
          </>
        }
        description="How Bklit UI compares with the other React chart libraries, feature by feature. Every claim about another library is checked against its own docs, and the only performance numbers we quote come from our open benchmark."
        title="Compare React chart libraries"
      />
      <SiteDivider />

      <section
        aria-labelledby="why-bklit"
        className={cn(siteContainerClassName, "pt-12 md:pt-16")}
      >
        <SiteSectionHeader
          description="Bklit UI is an open-source chart library for React and React Native (beta). Here is what it leads with."
          title="Why Bklit UI"
          titleId="why-bklit"
        />
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {whyBklit.map((item) => (
            <li
              className="flex flex-col gap-2 rounded-xl border border-border/64 bg-card/48 p-5"
              key={item.title}
            >
              <h3 className="m-0 font-heading font-semibold text-foreground text-lg">
                {item.title}
              </h3>
              <p className="m-0 text-pretty text-muted-foreground text-sm leading-relaxed">
                <InlineMarkdown source={item.body} />
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="feature-matrix-heading"
        className={cn(
          siteContainerClassName,
          "scroll-mt-(--site-header-height) pt-12 md:pt-16"
        )}
        id="feature-matrix"
      >
        <SiteSectionHeader
          description="Bklit UI and 11 other chart libraries you can use in React. Scroll sideways on small screens. Facts were checked against each library's own docs; numbered notes explain the partial cases."
          title="Feature matrix"
          titleId="feature-matrix-heading"
        />
        <CompareMatrixTable />
      </section>

      <section
        aria-labelledby="comparisons"
        className={cn(siteContainerClassName, "pt-12 md:pt-16")}
      >
        <SiteSectionHeader
          description="The same two-series line chart in both libraries, a feature table, and when to pick each."
          title="One-on-one comparisons"
          titleId="comparisons"
        />
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {compareLibraries.map((library) => (
            <li key={library.slug}>
              <Link
                className="group flex h-full flex-col gap-2 rounded-xl border border-border/64 bg-card/48 p-5 transition-colors hover:border-border hover:bg-card"
                href={`/compare/${library.slug}`}
              >
                <h3 className="m-0 font-heading font-semibold text-foreground text-lg">
                  {library.heading}
                </h3>
                <p className="m-0 line-clamp-3 text-pretty text-muted-foreground text-sm">
                  {library.description}
                </p>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 font-medium text-foreground text-sm">
                  Read the comparison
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

      <section
        aria-labelledby="compare-faq"
        className={cn(siteContainerClassName, "pt-12 md:pt-16")}
      >
        <SiteSectionHeader title="Questions" titleId="compare-faq" />
        <dl className="m-0 flex flex-col divide-y divide-border/64 overflow-hidden rounded-xl border border-border/64 bg-card/48">
          {compareHubFaq.map((item) => (
            <div
              className="flex flex-col gap-2 px-5 py-5 sm:px-6"
              key={item.question}
            >
              <dt className="font-heading font-semibold text-base text-foreground">
                {item.question}
              </dt>
              <dd className="m-0 text-pretty text-muted-foreground leading-relaxed">
                <InlineMarkdown source={item.answer} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
