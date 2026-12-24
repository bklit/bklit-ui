import { Icon } from "@bklitui/icons";
import { studioChartDocsHref, studioChartHref } from "@bklitui/studio";
import Link from "next/link";
import {
  type ChartSlug,
  chartLabels,
  isStudioChartSlug,
} from "@/components/charts/chart-slugs";
import { cn } from "@/lib/utils";
import { type FigureId, LiveChart } from "./live-chart";

interface FigureLink {
  label: string;
  href: string;
  /** Accessible name; the visible label alone repeats on every figure. */
  name: string;
}

export interface Figure {
  id: FigureId;
  chart: ChartSlug | "particle-line";
  /** Defaults to the chart's docs page. */
  docs?: string;
  /** Defaults to Studio, or an example for charts that aren't in it. */
  action?: FigureLink;
  title?: string;
  description?: string;
  wide?: boolean;
}

const figures: Figure[] = [
  {
    id: "line",
    chart: "area-chart",
    description:
      "Compare revenue and costs over time. See where a launch or a pricing change shifts the trend.",
  },
  { id: "pie", chart: "pie-chart" },
  { id: "ring", chart: "ring-chart" },
  { id: "bar", chart: "bar-chart" },
  {
    id: "choropleth",
    chart: "choropleth-chart",
    description:
      "Explore where visitors come from. Check the visitor count for each country.",
  },
  { id: "radar", chart: "radar-chart" },
  { id: "heatmap", chart: "heatmap-chart", wide: true },
  {
    id: "composed",
    chart: "composed-chart",
    title: "Price & volume",
    description:
      "Compare daily candlesticks with the five-day moving average. The bars below show how many shares traded each day.",
  },
  { id: "globe", chart: "globe-chart" },
  { id: "radial", chart: "radial-chart", title: "Seasonal temperature" },
  { id: "gauge", chart: "gauge-chart" },
];

const effectsLink = (name: string): FigureLink => ({
  label: "Effects",
  href: "/effects#particles",
  name: `See ${name} with the other particle effects`,
});

/** Under Particle Line: charts that form out of particles. */
const particleRevealFigures: Figure[] = [
  {
    id: "particle-funnel",
    chart: "funnel-chart",
    title: "Particle funnel",
    docs: "/docs/components/funnel-chart#particle-reveal",
    action: effectsLink("the funnel"),
  },
  {
    id: "particle-donut",
    chart: "pie-chart",
    title: "Particle donut",
    docs: "/docs/components/pie-chart#particle-reveal",
    action: effectsLink("the donut"),
  },
  {
    id: "particle-bars",
    chart: "radial-chart",
    title: "Particle radial",
    docs: "/docs/components/radial-chart#particle-reveal",
    action: effectsLink("the radial chart"),
  },
];

const particleFigure: Figure = {
  id: "particle",
  chart: "particle-line",
  description:
    "Drag across the line to scatter a segment into particles. Try new data to watch them settle into a new shape.",
};

export function ParticleLineFigure({ number }: { number: number }) {
  return <ChartFigure figure={particleFigure} number={number} />;
}

function figureAction(chart: Figure["chart"], title: string): FigureLink {
  if (isStudioChartSlug(chart)) {
    return {
      label: "Studio",
      href: studioChartHref(chart),
      name: `Open ${title} in Studio`,
    };
  }
  return {
    label: "Example",
    href:
      chart === "particle-line"
        ? "/charts/line-chart#particle-transition"
        : "/charts/globe-chart#minimal",
    name: `Open ${title} example`,
  };
}

export function ChartFigure({
  figure,
  number,
}: {
  figure: Figure;
  number: number;
}) {
  const { chart, id, description, wide } = figure;
  const title =
    figure.title ??
    (chart === "particle-line" ? "Particle Line" : chartLabels[chart]);
  const caption = (
    <span className="flex h-11 items-center font-mono text-muted-foreground text-xs">
      Fig. {String(number).padStart(2, "0")}
    </span>
  );
  const docs =
    figure.docs ??
    (isStudioChartSlug(chart)
      ? studioChartDocsHref(chart)
      : `/docs/components/${chart}`);
  const link = figure.action ?? figureAction(chart, title);
  const action = (
    <Link
      aria-label={link.name}
      className="group/action inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm font-medium text-muted-foreground text-sm transition-colors hover:text-foreground focus-visible:outline-2"
      href={link.href}
    >
      {link.label}
      <Icon
        className="motion-safe:transition-transform motion-safe:group-hover/action:translate-x-0.5 motion-safe:group-hover/action:-translate-y-0.5"
        name="IconArrowUpRight"
        size={16}
      />
    </Link>
  );
  const docsStyle =
    "inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline focus-visible:outline-2";
  if (description) {
    return (
      <article
        className="col-span-full flex min-w-0 scroll-mt-(--site-header-height) flex-col justify-between gap-x-10 bg-sidebar px-5 py-7 md:flex-row md:items-center md:px-8 lg:px-12 lg:py-12"
        id={id.startsWith("particle-") ? id : chart}
      >
        <div className="md:w-[30%]">
          {caption}
          <h2 className="mt-1 text-balance font-medium text-3xl tracking-tight lg:text-4xl">
            {title}
          </h2>
          <p className="mt-3 max-w-xs text-pretty text-muted-foreground leading-relaxed">
            {description}
          </p>
          <div className="mt-3 flex items-center gap-6">
            <Link
              aria-label={`${title} docs`}
              className={cn(docsStyle, "font-medium text-sm")}
              href={docs}
            >
              Read docs
            </Link>
            {action}
          </div>
        </div>
        <div
          className={cn(
            "relative mt-5 min-h-72 min-w-0 flex-1 lg:min-h-88 xl:min-h-96",
            id === "particle" && "max-md:mt-11"
          )}
          data-home-demo=""
        >
          <LiveChart id={id} title={title} />
        </div>
      </article>
    );
  }
  return (
    <article
      className={cn(
        "flex min-w-0 flex-col bg-sidebar px-4 pt-4 pb-6 transition-colors hover:bg-background md:px-3 lg:px-6 xl:px-8",
        wide && "md:col-span-2"
      )}
    >
      {caption}
      <div
        className={cn(
          "relative min-h-64 flex-1 lg:min-h-80",
          id === "heatmap" && "max-md:min-h-40"
        )}
      >
        <LiveChart id={id} title={title} />
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <h2 className="min-w-0 font-medium text-lg tracking-tight sm:text-xl">
          <Link aria-label={`${title} docs`} className={docsStyle} href={docs}>
            {title}
          </Link>
        </h2>
        {action}
      </div>
    </article>
  );
}

export function HomeShowcaseSection() {
  return (
    <section
      aria-label="Chart gallery"
      className="mx-auto grid w-full max-w-[calc(var(--site-container-max)+1.5rem)] scroll-mt-(--site-header-height) grid-cols-1 gap-px bg-border md:grid-cols-3"
      id="showcase"
    >
      {figures.map((figure, i) => (
        <ChartFigure figure={figure} key={figure.id} number={i + 1} />
      ))}
      <ParticleLineFigure number={figures.length + 1} />
      {particleRevealFigures.map((figure, i) => (
        <ChartFigure
          figure={figure}
          key={figure.id}
          number={figures.length + 2 + i}
        />
      ))}
    </section>
  );
}
