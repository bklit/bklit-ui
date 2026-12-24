/**
 * Plain-data view of each chart's Studio controls for the docs "Customize"
 * panels. Mirrors the `controlGroups` / `resolveComponents` pairs in
 * `registry.tsx` without its render code, so a server component can read it
 * and ship only the few controls a docs page picks.
 */
import type { ChartSlug } from "@/chart-slugs";
import { boxPlotChartControlGroups } from "./box-plot-studio";
import { CURVE_OPTIONS } from "./curves";
import {
  ganttChartControlGroups,
  resolveGanttComponents,
} from "./gantt-studio";
import { lineChartProfitLossDefaults } from "./line-chart-mode";
import {
  areaChartControlGroups,
  barChartControlGroups,
  candlestickChartControlGroups,
  choroplethChartControlGroups,
  composedChartControlGroups,
  funnelChartControlGroups,
  gaugeControlGroups,
  getLineChartControlGroups,
  heatmapChartControlGroups,
  liveLineChartControlGroups,
  pieChartControlGroups,
  radarChartControlGroups,
  radialChartControlGroups,
  ringChartControlGroups,
  sankeyChartControlGroups,
  scatterChartControlGroups,
  sparklineControlGroups,
  sunburstChartControlGroups,
} from "./registry-control-groups";
import {
  resolveAreaComponents,
  resolveBarComponents,
  resolveBoxPlotComponents,
  resolveCandlestickComponents,
  resolveChoroplethComponents,
  resolveComposedComponents,
  resolveFunnelComponents,
  resolveGaugeComponents,
  resolveHeatmapComponents,
  resolveLineComponents,
  resolveLiveLineComponents,
  resolvePieComponents,
  resolveRadarComponents,
  resolveRadialComponents,
  resolveRingComponents,
  resolveSankeyComponents,
  resolveScatterComponents,
  resolveSparklineComponents,
  resolveSunburstComponents,
  resolveTreemapComponents,
  resolveViolinComponents,
  resolveWaterfallComponents,
} from "./studio-components";
import { defaultStudioState, type StudioUrlState } from "./studio-parsers";
import { treemapChartControlGroups } from "./treemap-studio";
import type {
  StudioComponentDefinition,
  StudioControl,
  StudioControlGroup,
} from "./types";
import { violinChartControlGroups } from "./violin-studio";
import { waterfallChartControlGroups } from "./waterfall-studio";

interface DocsChartSource {
  groups: (state: StudioUrlState) => StudioControlGroup[];
  components?: (state: StudioUrlState) => StudioComponentDefinition[];
  state?: Partial<StudioUrlState>;
}

const SOURCES: Record<ChartSlug, DocsChartSource> = {
  "area-chart": {
    groups: () => areaChartControlGroups,
    components: resolveAreaComponents,
  },
  "bar-chart": {
    groups: () => barChartControlGroups,
    components: resolveBarComponents,
  },
  "box-plot-chart": {
    groups: () => boxPlotChartControlGroups,
    components: resolveBoxPlotComponents,
  },
  "candlestick-chart": {
    groups: () => candlestickChartControlGroups,
    components: resolveCandlestickComponents,
  },
  "choropleth-chart": {
    groups: () => choroplethChartControlGroups,
    components: resolveChoroplethComponents,
  },
  "composed-chart": {
    groups: () => composedChartControlGroups,
    components: resolveComposedComponents,
  },
  "funnel-chart": {
    groups: () => funnelChartControlGroups,
    components: resolveFunnelComponents,
  },
  "gantt-chart": {
    groups: () => ganttChartControlGroups,
    components: () => resolveGanttComponents(),
  },
  "gauge-chart": {
    groups: () => gaugeControlGroups,
    components: resolveGaugeComponents,
  },
  "heatmap-chart": {
    groups: () => heatmapChartControlGroups,
    components: resolveHeatmapComponents,
  },
  "line-chart": {
    groups: () => getLineChartControlGroups({ lineChartMode: "standard" }),
    components: resolveLineComponents,
  },
  "profit-loss-line": {
    groups: () => getLineChartControlGroups({ lineChartMode: "profitLoss" }),
    components: resolveLineComponents,
    state: lineChartProfitLossDefaults,
  },
  "live-line-chart": {
    groups: () => liveLineChartControlGroups,
    components: () => resolveLiveLineComponents(),
  },
  "pie-chart": {
    groups: () => pieChartControlGroups,
    components: resolvePieComponents,
  },
  "radar-chart": {
    groups: () => radarChartControlGroups,
    components: resolveRadarComponents,
  },
  "radial-chart": {
    groups: () => radialChartControlGroups,
    components: resolveRadialComponents,
  },
  "ring-chart": {
    groups: () => ringChartControlGroups,
    components: resolveRingComponents,
  },
  "sankey-chart": {
    groups: () => sankeyChartControlGroups,
    components: () => resolveSankeyComponents(),
  },
  "scatter-chart": {
    groups: () => scatterChartControlGroups,
    components: resolveScatterComponents,
  },
  sparkline: {
    groups: () => sparklineControlGroups,
    components: resolveSparklineComponents,
  },
  "sunburst-chart": {
    groups: () => sunburstChartControlGroups,
    components: resolveSunburstComponents,
  },
  "violin-chart": {
    groups: () => violinChartControlGroups,
    components: resolveViolinComponents,
  },
  "waterfall-chart": {
    groups: () => waterfallChartControlGroups,
    components: () => resolveWaterfallComponents(),
  },
  "treemap-chart": {
    groups: () => treemapChartControlGroups,
    components: resolveTreemapComponents,
  },
};

/** A Studio control and where it lives in the Studio sidebar. */
export interface StudioDocsControl {
  control: StudioControl;
  /** Layer id in the components tree (e.g. `line.grid`), or `chart`. */
  componentId: string;
  /** Sidebar group title (e.g. "Tooltip", "Design"). */
  group: string;
}

/**
 * Every control Studio shows for `slug` — chart-level groups first, then each
 * layer's groups — in sidebar order. A key can repeat (per-series controls).
 */
export function studioDocsControls(slug: ChartSlug): StudioDocsControl[] {
  const source = SOURCES[slug];
  const state = defaultStudioState({ chart: slug, ...source.state });
  const out: StudioDocsControl[] = [];
  for (const group of source.groups(state)) {
    for (const control of group.controls) {
      out.push({ control, componentId: "chart", group: group.title });
    }
  }
  let components: StudioComponentDefinition[] = [];
  try {
    components = source.components?.(state) ?? [];
  } catch {
    // A resolver that needs client-only chart helpers: chart groups only.
  }
  for (const component of components) {
    for (const group of component.controlGroups) {
      for (const control of group.controls) {
        out.push({ control, componentId: component.id, group: group.title });
      }
    }
  }
  return out;
}

/** Studio's default value for a URL state key. */
export function studioDocsDefault<K extends keyof StudioUrlState>(
  slug: ChartSlug,
  key: K
): StudioUrlState[K] {
  return defaultStudioState({ chart: slug, ...SOURCES[slug].state })[key];
}

/**
 * Options for Studio's custom pickers (their components are client-only, so
 * the option lists are repeated here as data).
 */
export const STUDIO_DOCS_PICKER_OPTIONS: Partial<
  Record<StudioControl["type"], readonly { value: string; label: string }[]>
> = {
  curve: CURVE_OPTIONS.map(({ value, label }) => ({ value, label })),
  projectionCurve: CURVE_OPTIONS.map(({ value, label }) => ({ value, label })),
  fadeEdges: [
    { value: "none", label: "None" },
    { value: "left", label: "Left" },
    { value: "right", label: "Right" },
    { value: "both", label: "Both" },
  ],
  crosshairFade: [
    { value: "top", label: "Top" },
    { value: "both", label: "Both" },
    { value: "bottom", label: "Bottom" },
    { value: "none", label: "None" },
  ],
  strokeStyle: [
    { value: "solid", label: "Solid" },
    { value: "dashed", label: "Dashed" },
    { value: "gradient", label: "Gradient" },
  ],
  orientation: [
    { value: "vertical", label: "Vertical" },
    { value: "horizontal", label: "Horizontal" },
  ],
  trendDirection: [
    { value: "up", label: "Up" },
    { value: "down", label: "Down" },
  ],
  lineCap: [
    { value: "round", label: "Round" },
    { value: "butt", label: "Butt" },
  ],
  barShape: [
    { value: "classic", label: "Classic" },
    { value: "shape", label: "Shape" },
    { value: "squares", label: "Squares" },
    { value: "lollipop", label: "Lollipop" },
  ],
  tooltipDotVariant: [
    { value: "dot", label: "Dot" },
    { value: "ring", label: "Ring" },
  ],
  tooltipDotColorMode: [
    { value: "match", label: "Match" },
    { value: "custom", label: "Custom" },
  ],
  pieHoverEffect: [
    { value: "translate", label: "Translate" },
    { value: "grow", label: "Grow" },
    { value: "none", label: "None" },
  ],
  funnelEdges: [
    { value: "curved", label: "Curved" },
    { value: "straight", label: "Straight" },
  ],
  markerShape: [
    { value: "circle", label: "Circle" },
    { value: "triangle", label: "Triangle" },
    { value: "square", label: "Square" },
    { value: "diamond", label: "Diamond" },
    { value: "pin", label: "Pin" },
  ],
};
