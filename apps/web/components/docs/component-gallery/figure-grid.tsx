import { Icon } from "@bklitui/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { getChartIllustration } from "@/components/illustrations/chart-illustrations";
import { cn } from "@/lib/utils";
import { Diagram, getPlate } from "./catalogue";

export interface Figure {
  slug: string;
  href: string;
  title: ReactNode;
  /** Defaults to the plate's caption. */
  description?: string;
}

/** Blank cells that finish the last row at two, three and four columns. */
function Blanks({ count }: { count: number }) {
  const missing = (columns: number) => (columns - (count % columns)) % columns;
  return [0, 1, 2].map((i) => (
    <div
      aria-hidden
      className={cn(
        "hidden bg-sidebar",
        i < missing(2) ? "@xl:block" : "@xl:hidden",
        i < missing(3) ? "@min-[44rem]:block" : "@min-[44rem]:hidden",
        i < missing(4) ? "@min-[60rem]:block" : "@min-[60rem]:hidden"
      )}
      key={i}
    />
  ));
}

/**
 * Numbered line drawings in a hairline grid, shared by `/docs/components` and
 * `/charts`. Needs an `@container` ancestor. Blank cells finish the last row.
 */
export function FigureGrid({ figures }: { figures: readonly Figure[] }) {
  return (
    <div className="grid @min-[44rem]:grid-cols-3 @min-[60rem]:grid-cols-4 @xl:grid-cols-2 gap-px border-y bg-border">
      {figures.map((figure, i) => {
        const plate = getPlate(figure.slug);
        return (
          <Link
            className="group flex min-w-0 flex-col bg-sidebar @min-[68rem]:px-6 px-5 py-6 transition-colors hover:bg-background focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2"
            href={figure.href}
            key={figure.href}
          >
            <span className="flex items-center justify-between font-mono text-muted-foreground text-xs">
              Fig. {String(i + 1).padStart(2, "0")}
              <Icon
                className="group-hover:text-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                name="IconArrowUpRight"
                size={18}
              />
            </span>
            <div className="mx-auto my-6 w-full max-w-56">
              {plate ? (
                <Diagram Drawing={plate[0]} />
              ) : (
                getChartIllustration(figure.slug)
              )}
            </div>
            <h2 className="font-medium @min-[70rem]:text-2xl text-xl tracking-tight">
              {figure.title}
            </h2>
            <p className="mt-2 max-w-xs text-pretty text-muted-foreground text-sm leading-relaxed">
              {figure.description ?? plate?.[1]}
            </p>
          </Link>
        );
      })}
      <Blanks count={figures.length} />
    </div>
  );
}
