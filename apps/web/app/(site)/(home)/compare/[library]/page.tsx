import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompareView } from "@/components/compare/compare-view";
import { JsonLd } from "@/components/seo/json-ld";
import { compareLibraries, getCompareLibrary } from "@/lib/compare";
import { inlineMarkdownText } from "@/lib/inline-markdown";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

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
  });
}

export default async function ComparePage({ params }: Props) {
  const library = getCompareLibrary((await params).library);
  if (!library) {
    notFound();
  }

  return (
    <>
      <JsonLd
        data={[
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
            { name: library.heading, path: `/compare/${library.slug}` },
          ]),
        ]}
      />
      <CompareView library={library} />
    </>
  );
}
