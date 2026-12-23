import type { ReactNode } from "react";
import { source } from "@/lib/source";
import { getPlate } from "./catalogue";
import { FigureGrid } from "./figure-grid";
import { GalleryHero } from "./gallery-hero";

export function ComponentGallery({ actions }: { actions: ReactNode }) {
  const charts = source
    .getPages()
    .filter((page) => page.slugs[0] === "components" && page.slugs.length === 2)
    .sort((a, b) => (a.data.title ?? "").localeCompare(b.data.title ?? ""));

  return (
    <article className="@container lg:border-s">
      <GalleryHero
        description={`Explore ${charts.length} React components for shadcn/ui. Pick a chart for live examples, installation and API details.`}
        title={
          <>
            Chart <span className="text-muted-foreground">components</span>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </GalleryHero>
      <FigureGrid
        figures={charts.map((page) => {
          const slug = page.slugs[1] ?? "";
          return {
            slug,
            href: page.url,
            title: page.data.title,
            description: getPlate(slug)?.[1] ?? page.data.description,
          };
        })}
      />
    </article>
  );
}
