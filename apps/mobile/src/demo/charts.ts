import type { Stack } from "expo-router";
import type { ComponentProps, ComponentType } from "react";
import { AreaPage } from "../charts/area";
import { BarPage } from "../charts/bar";
import { CandlestickPage } from "../charts/candlestick";
import { ComposedPage } from "../charts/composed";
import { GaugePage } from "../charts/gauge";
import { HeatmapPage } from "../charts/heatmap";
import { LinePage } from "../charts/line";
import { LivePage } from "../charts/live";
import { RadarPage } from "../charts/radar";
import { RadialPage } from "../charts/radial";
import { RingPage } from "../charts/ring";
import { ScatterPage } from "../charts/scatter";

/** SF Symbol name, typed from expo-router's toolbar icon. */
export type SFSymbol = Extract<
  ComponentProps<typeof Stack.Toolbar.Icon>,
  { sf: unknown }
>["sf"];

export interface DemoChart {
  slug: string;
  title: string;
  /** SF Symbol for the chart picker. */
  icon: SFSymbol;
  Page: ComponentType;
}

/** Charts in the picker, in menu order. Add new charts here. */
export const DEMO_CHARTS: DemoChart[] = [
  { slug: "line", title: "Line", icon: "chart.xyaxis.line", Page: LinePage },
  { slug: "area", title: "Area", icon: "mountain.2.fill", Page: AreaPage },
  { slug: "bar", title: "Bar", icon: "chart.bar.fill", Page: BarPage },
  {
    slug: "candlestick",
    title: "Candlestick",
    icon: "chart.line.uptrend.xyaxis",
    Page: CandlestickPage,
  },
  {
    slug: "composed",
    title: "Composed",
    icon: "chart.bar.xaxis",
    Page: ComposedPage,
  },
  {
    slug: "gauge",
    title: "Gauge",
    icon: "gauge.with.dots.needle.50percent",
    Page: GaugePage,
  },
  {
    slug: "heatmap",
    title: "Heatmap",
    icon: "square.grid.3x3.fill",
    Page: HeatmapPage,
  },
  {
    slug: "live",
    title: "Live line",
    icon: "waveform.path.ecg",
    Page: LivePage,
  },
  { slug: "radar", title: "Radar", icon: "hexagon", Page: RadarPage },
  {
    slug: "radial",
    title: "Radial",
    icon: "circle.dashed",
    Page: RadialPage,
  },
  { slug: "ring", title: "Ring", icon: "circle.circle", Page: RingPage },
  {
    slug: "scatter",
    title: "Scatter",
    icon: "chart.dots.scatter",
    Page: ScatterPage,
  },
];

export function findDemoChart(slug: string | undefined): DemoChart {
  return (
    DEMO_CHARTS.find((c) => c.slug === slug) ?? (DEMO_CHARTS[0] as DemoChart)
  );
}
