import type { Metadata } from "next";
import { BlocksHero } from "@/components/blocks/blocks-hero";
import { FeaturedBlocks } from "@/components/blocks/featured-blocks";
import {
  SiteDivider,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { JsonLd } from "@/components/seo/json-ld";
import { blockCatalog } from "@/lib/blocks/block-catalog";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

const TITLE = "React Dashboard Chart Blocks for shadcn/ui";
const DESCRIPTION =
  "Installable React dashboard blocks for shadcn/ui: a SaaS analytics dashboard, a finance dashboard with candlesticks, and chart stat cards. Add with the CLI.";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: "/blocks",
});

export default function BlocksPage() {
  return (
    <main className="flex flex-1 flex-col">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: TITLE,
            description: DESCRIPTION,
            url: absoluteUrl("/blocks"),
            mainEntity: {
              "@type": "ItemList",
              itemListElement: blockCatalog.map((block, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: block.title,
                description: block.summary,
                url: absoluteUrl(`/blocks#${block.slug}`),
              })),
            },
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Blocks", path: "/blocks" },
          ]),
        ]}
      />
      <BlocksHero />
      <SiteDivider />
      <section
        className={cn(
          siteContainerClassName,
          "scroll-mt-(--site-header-height) pt-8 pb-8 md:pt-12"
        )}
        id="blocks"
      >
        <FeaturedBlocks />
      </section>
    </main>
  );
}
