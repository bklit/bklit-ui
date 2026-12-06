import { Icon } from "@bklitui/icons";
import type { Metadata } from "next";
import Link from "next/link";
import {
  SiteDivider,
  SitePageHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { JsonLd } from "@/components/seo/json-ld";
import { compareLibraries } from "@/lib/compare";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

const TITLE = "Compare React Chart Libraries";
const DESCRIPTION =
  "How Bklit UI compares with Recharts, Chart.js and Tremor: install model, rendering, API, styling, animation and when to choose each React chart library.";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: "/compare",
});

export default function CompareHubPage() {
  return (
    <main className="flex flex-1 flex-col pb-16 md:pb-24">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: TITLE,
            description: DESCRIPTION,
            url: absoluteUrl("/compare"),
            mainEntity: {
              "@type": "ItemList",
              itemListElement: compareLibraries.map((library, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: library.heading,
                url: absoluteUrl(`/compare/${library.slug}`),
              })),
            },
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Compare", path: "/compare" },
          ]),
        ]}
      />
      <SitePageHeader description={DESCRIPTION} title={TITLE} />
      <SiteDivider />
      <ul
        className={cn(
          siteContainerClassName,
          "m-0 grid list-none gap-3 pt-12 sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {compareLibraries.map((library) => (
          <li key={library.slug}>
            <Link
              className="group flex h-full flex-col gap-2 rounded-xl border border-border/64 bg-card/48 p-5 transition-colors hover:border-border hover:bg-card"
              href={`/compare/${library.slug}`}
            >
              <h2 className="m-0 font-heading font-semibold text-foreground text-lg">
                {library.heading}
              </h2>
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
    </main>
  );
}
