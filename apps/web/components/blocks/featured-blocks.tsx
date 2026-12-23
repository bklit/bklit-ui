import Link from "next/link";
import { BlockDisplay } from "@/blocks";
import { CopyButton } from "@/components/copy-button";
import {
  type BlockCatalogEntry,
  blockCatalog,
} from "@/lib/blocks/block-catalog";
import { blockShadcnAddCommand } from "@/lib/blocks/block-links";

function BlockIntro({ slug, title, summary, charts }: BlockCatalogEntry) {
  const command = blockShadcnAddCommand(slug);

  return (
    <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:items-end">
      <div className="flex max-w-2xl flex-col gap-2">
        <h2 className="m-0 text-balance font-heading font-semibold text-foreground text-xl">
          {title}
        </h2>
        <p className="m-0 text-pretty text-muted-foreground text-sm leading-6">
          {summary}
        </p>
        <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-sm">
          <span>Built with</span>
          {charts.map((chart) => (
            <Link
              className="text-foreground/90 underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
              href={chart.href}
              key={chart.href}
            >
              {chart.label}
            </Link>
          ))}
        </p>
      </div>
      <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-muted/40 py-1 pr-1 pl-3">
        <code className="select-all break-words text-foreground/90 text-xs">
          {command}
        </code>
        <CopyButton
          aria-label={`Copy install command for ${title}`}
          className="shrink-0"
          text={command}
        />
      </div>
    </div>
  );
}

export function FeaturedBlocks() {
  return (
    <div className="flex w-full flex-col gap-14 md:gap-20">
      {blockCatalog.map((block) => (
        <article
          className="flex w-full min-w-0 scroll-mt-[calc(var(--site-header-height)+1.5rem)] flex-col gap-5"
          id={block.slug}
          key={block.slug}
        >
          <BlockIntro {...block} />
          <BlockDisplay slug={block.slug} />
        </article>
      ))}
    </div>
  );
}
