import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompareView } from "@/components/compare/compare-view";
import { JsonLd } from "@/components/seo/json-ld";
import {
  COMPARE_CHECKED_ON,
  compareLibraries,
  getCompareLibrary,
} from "@/lib/compare";
import { inlineMarkdownText } from "@/lib/inline-markdown";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  DEFAULT_OG_IMAGE,
  pageMetadata,
  SITE_NAME,
} from "@/lib/seo";

interface Props {
  params: Promise<{ library: string }>;
}

export function generateStaticParams() {
  return compareLibraries.map((library) => ({ library: library.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const library = getCompareLibrary((await params).library);
  if (!library) {
    return {};
  }
  return pageMetadata({
    title: library.title,
    description: library.description,
    path: `/compare/${library.slug}`,
    ogType: "article",
    images: [
      {
        ...DEFAULT_OG_IMAGE,
        alt: `${library.heading}: React chart library comparison`,
      },
    ],
  });
}

export default async function ComparePage({ params }: Props) {
  const library = getCompareLibrary((await params).library);
  if (!library) {
    notFound();
  }
  const path = `/compare/${library.slug}`;

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: library.heading,
            headline: library.heading,
            description: library.description,
            url: absoluteUrl(path),
            dateModified: COMPARE_CHECKED_ON,
            inLanguage: "en",
            isPartOf: { "@id": absoluteUrl("/#website") },
            about: [
              {
                "@type": "SoftwareApplication",
                "@id": absoluteUrl("/#software"),
                name: SITE_NAME,
                applicationCategory: "DeveloperApplication",
                operatingSystem: "Web, iOS, Android",
              },
              {
                "@type": "SoftwareApplication",
                name: library.name,
                applicationCategory: "DeveloperApplication",
                url: library.homepage,
                sameAs: library.homepage,
              },
            ],
            citation: library.sources.map((source) => ({
              "@type": "CreativeWork",
              name: source.label,
              url: source.href,
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: library.faq.map((item) => ({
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
            { name: library.heading, path },
          ]),
        ]}
      />
      <CompareView library={library} />
    </>
  );
}
