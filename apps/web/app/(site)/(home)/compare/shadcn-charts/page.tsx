import type { Metadata } from "next";
import { ShadcnChartsView } from "@/components/compare/shadcn-charts-view";
import { JsonLd } from "@/components/seo/json-ld";
import { inlineMarkdownText } from "@/lib/inline-markdown";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  DEFAULT_OG_IMAGE,
  pageMetadata,
} from "@/lib/seo";
import {
  SHADCN_CHARTS_CHECKED_ON,
  SHADCN_CHARTS_PATH,
  shadcnChartsFaq,
  shadcnChartsPage,
  shadcnChartsSources,
} from "@/lib/shadcn-charts-compare";

const { title, heading, description, answer } = shadcnChartsPage;

export const metadata: Metadata = pageMetadata({
  title,
  description,
  path: SHADCN_CHARTS_PATH,
  ogType: "article",
  images: [{ ...DEFAULT_OG_IMAGE, alt: heading }],
});

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: heading,
    headline: heading,
    description,
    abstract: answer,
    url: absoluteUrl(SHADCN_CHARTS_PATH),
    dateModified: SHADCN_CHARTS_CHECKED_ON,
    inLanguage: "en",
    isPartOf: { "@id": absoluteUrl("/#website") },
    mainEntity: {
      "@type": "ItemList",
      name: "Sources of shadcn charts",
      numberOfItems: shadcnChartsSources.length,
      itemListOrder: "https://schema.org/ItemListUnordered",
      itemListElement: shadcnChartsSources.map((source, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: source.name,
        url: source.homepage,
      })),
    },
    citation: shadcnChartsSources
      .flatMap((source) => source.sources)
      .map((link) => ({
        "@type": "CreativeWork",
        name: inlineMarkdownText(link.label),
        url: link.href,
      })),
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: shadcnChartsFaq.map((item) => ({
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
    { name: heading, path: SHADCN_CHARTS_PATH },
  ]),
];

export default function ShadcnChartsPage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <ShadcnChartsView />
    </>
  );
}
