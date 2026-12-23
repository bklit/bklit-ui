import { type ChartSlug, chartLabels } from "@/components/charts/chart-slugs";
import { cn } from "@/lib/utils";

/** Every `public/readme` illustration has this size. */
const WIDTH = 328;
const HEIGHT = 216;

const frameClassName = "block aspect-[328/216] h-auto w-full";

/**
 * Charts with no `public/readme/<slug>-{light,dark}.svg` illustration
 * (see `scripts/generate-readme-illustrations.mjs`).
 */
const slugsWithoutIllustration: ReadonlySet<ChartSlug> = new Set([
  "globe-chart",
]);

/** Static illustration of a chart type, in the current colour scheme. */
export function ChartTypePreview({ slug }: { slug: ChartSlug }) {
  if (slugsWithoutIllustration.has(slug)) {
    return <GlobeIllustration />;
  }
  const alt = `${chartLabels[slug]} example built with Bklit UI`;
  // The hidden scheme is `display: none`, so its lazy image never loads.
  return (["light", "dark"] as const).map((scheme) => (
    // biome-ignore lint/performance/noImgElement: static SVG, nothing to optimise
    <img
      alt={alt}
      className={cn(
        frameClassName,
        scheme === "light" ? "dark:hidden" : "hidden dark:block"
      )}
      decoding="async"
      height={HEIGHT}
      key={scheme}
      loading="lazy"
      src={`/readme/${slug}-${scheme}.svg`}
      width={WIDTH}
    />
  ));
}

/** Drawn to match the illustration cards: a graticule with city markers. */
function GlobeIllustration() {
  return (
    <svg
      aria-label="Globe Chart example built with Bklit UI"
      className={frameClassName}
      fill="none"
      role="img"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    >
      <rect
        className="stroke-border/64"
        height="205"
        rx="17"
        width="317"
        x="5.5"
        y="5.5"
      />
      <g className="stroke-muted-foreground/30">
        <circle cx="164" cy="108" r="76" />
        <path d="M164 32V184M88 108H240M98.2 70H229.8M98.2 146H229.8" />
        <ellipse cx="164" cy="108" rx="38" ry="76" />
        <ellipse cx="164" cy="108" rx="66" ry="76" />
      </g>
      <g>
        <circle className="fill-foreground/85" cx="140" cy="78" r="6" />
        <circle className="fill-muted-foreground/60" cx="190" cy="92" r="4.5" />
        <circle className="fill-muted-foreground/60" cx="176" cy="134" r="7" />
        <circle className="fill-muted-foreground/60" cx="119" cy="122" r="4" />
      </g>
    </svg>
  );
}
