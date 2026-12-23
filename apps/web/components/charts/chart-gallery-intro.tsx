import Link from "next/link";
import { ChartInstallCommand } from "@/components/charts/chart-install-command";
import { type ChartSlug, chartLabels } from "@/components/charts/chart-slugs";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { InlineMarkdown } from "@/components/inline-markdown";
import { chartGalleryCopy } from "@/lib/chart-gallery-copy";
import { cn } from "@/lib/utils";

/** When to use the chart, what the gallery shows, and how to install it. */
export function ChartGalleryIntro({ slug }: { slug: ChartSlug }) {
  const copy = chartGalleryCopy[slug];
  return (
    <section
      aria-label={`About the ${chartLabels[slug]} examples`}
      className={cn(
        siteContainerClassName,
        "grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,22rem)] lg:gap-10"
      )}
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="m-0 font-medium text-foreground text-sm">When to use</h2>
        <p className="m-0 text-pretty text-muted-foreground text-sm leading-relaxed">
          <InlineMarkdown source={copy.usage} />
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <h2 className="m-0 font-medium text-foreground text-sm">
          Variants shown
        </h2>
        <p className="m-0 text-pretty text-muted-foreground text-sm leading-relaxed">
          <InlineMarkdown source={copy.variants} />
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="m-0 font-medium text-foreground text-sm">Install</h2>
        <ChartInstallCommand item={slug} />
        <p className="m-0 mt-1 text-sm">
          <Link
            className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
            href={`/docs/components/${slug}`}
          >
            {`React ${chartLabels[slug].toLowerCase()} docs: usage and props`}
          </Link>
        </p>
      </div>
    </section>
  );
}
