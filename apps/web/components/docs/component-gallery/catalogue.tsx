import dynamic from "next/dynamic";
import {
  Area,
  Bar,
  BoxPlot,
  Candlestick,
  Composed,
  Gantt,
  Line,
  Live,
  Particle,
  ProfitLoss,
  Scatter,
  Sparkline,
  Violin,
  Waterfall,
} from "./cartesian";
import { Globe, Heatmap, Sankey, Treemap } from "./fields";
import { Funnel, Gauge, Pie, Radar, Radial, Ring, Sunburst } from "./polar";
import "./ink.css";

/** Carries the world topology, so only load it where it is drawn. */
const Choropleth = dynamic(() =>
  import("./choropleth").then((module) => module.Choropleth)
);

const plates = {
  "area-chart": [Area, "Show how volume changes over time."],
  "bar-chart": [Bar, "Compare values across categories or groups."],
  "box-plot-chart": [BoxPlot, "Compare medians, spread and outliers."],
  "candlestick-chart": [Candlestick, "Track open, high, low and close prices."],
  "choropleth-chart": [
    Choropleth,
    "Compare values across countries or regions.",
  ],
  "composed-chart": [
    Composed,
    "Layer bars, lines and points on one time axis.",
  ],
  "funnel-chart": [Funnel, "See where people drop out of a sequence."],
  "gantt-chart": [Gantt, "Plan tasks, milestones and dependencies."],
  "gauge-chart": [Gauge, "Position a reading within a range."],
  "globe-chart": [Globe, "Explore locations on a globe or a flat map."],
  "heatmap-chart": [Heatmap, "Find patterns in daily activity."],
  "line-chart": [Line, "Follow one or more series across time."],
  "live-line-chart": [Live, "Watch a series update as data arrives."],
  "particle-line": [Particle, "Reveal a new series with moving particles."],
  "pie-chart": [Pie, "Compare each category’s share of a total."],
  "profit-loss-line": [
    ProfitLoss,
    "Separate gains and losses at the zero line.",
  ],
  "radar-chart": [Radar, "Compare profiles across several metrics."],
  "radial-chart": [Radial, "Show patterns across a repeating cycle."],
  "ring-chart": [Ring, "Compare progress toward several goals."],
  "sankey-chart": [Sankey, "Trace how quantities split and merge."],
  "scatter-chart": [Scatter, "Spot clusters, gaps and unusual points."],
  sparkline: [Sparkline, "Fit a trend into a table row or metric."],
  "sunburst-chart": [
    Sunburst,
    "Drill into nested categories and their shares.",
  ],
  "treemap-chart": [Treemap, "Compare the parts of nested totals by area."],
  "violin-chart": [Violin, "See the shape of a distribution."],
  "waterfall-chart": [
    Waterfall,
    "See how each change adds to a running total.",
  ],
} as const;

export function getPlate(slug: string) {
  return Object.hasOwn(plates, slug)
    ? plates[slug as keyof typeof plates]
    : undefined;
}

export function Diagram({
  Drawing,
}: {
  Drawing: (typeof plates)[keyof typeof plates][0];
}) {
  return (
    <svg
      aria-hidden="true"
      className="w-full text-foreground/90 transition-colors duration-200 group-hover:text-chart-1 group-focus-visible:text-chart-1"
      data-plotter="component"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeWidth="1"
      viewBox="24 12 512 416"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Drawing />
    </svg>
  );
}
