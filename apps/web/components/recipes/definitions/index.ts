import type { Recipe, RecipeCategory } from "@/lib/recipes/types";
import {
  choroplethPointerPinMap,
  choroplethTiltedDotMap,
  choroplethVisitorMap,
} from "./choropleth-recipes";
import {
  contextBars,
  forecastHandoff,
  priceVolume,
  signalNoise,
} from "./composed-recipes";
import { customIndicators } from "./custom-indicators";
import { axisSpotlight, glassDatePill } from "./date-pill-recipes";
import { diamondMarkers } from "./diamond-markers";
import {
  cometRings,
  ditherBars,
  ditheredDeployments,
  pixelDonut,
} from "./dither-recipes";
import { dotMatrix } from "./dot-matrix";
import { eventMarkers } from "./event-markers";
import {
  ganttGradientRoadmap,
  ganttLargeTimeline,
  ganttPatternedSchedule,
  ganttProjectPlan,
  ganttSubscriptionTimeline,
} from "./gantt-recipes";
import { gapFill } from "./gap-fill";
import {
  gaugeConicKpi,
  gaugeDashboardDial,
  gaugeFanDuty,
  gaugeLiveLoad,
  gaugeSpeedometer,
  gaugeUptimeDots,
} from "./gauge-recipes";
import {
  globeCustomerLocations,
  globeLiveVisitorsCard,
  globeUnrollToMap,
} from "./globe-recipes";
import { gradientGlow } from "./gradient-glow";
import { hatchedBackdrop } from "./hatched-backdrop";
import { heatmapDotCalendar, heatmapWorkweek } from "./heatmaps";
import { kpiSparklines } from "./kpi-sparklines";
import { lollipopPnl } from "./lollipop-pnl";
import { monochrome } from "./monochrome";
import { particleReveal } from "./particle-reveal";
import { linkedLegend, patternedSlices, tickRing } from "./pie-recipes";
import { projectionArea } from "./projection-area";
import { projectionLine } from "./projection-line";
import { quietSparkline } from "./quiet-sparkline";
import {
  activityClockCard,
  seasonalTemperatureCard,
  storageUsageCard,
} from "./radial-recipes";
import { rangeBand } from "./range-band";
import {
  auroraSweep,
  electricLine,
  glitchIncidents,
  halftoneEmber,
  matrixRings,
  radarStrings,
} from "./shader-reveal-recipes";
import { skyAurora, skySunset } from "./sky-glow";
import { squircleBars } from "./squircle-bars";
import { treemapBundleSize, treemapMarketMap } from "./treemap-recipes";
import { trendLine } from "./trend-line";
import { valueLabels } from "./value-labels";
import { passMarkRaincloud, releaseSplit } from "./violin-recipes";
import { weekendStripes } from "./weekend-stripes";
import { yearOverYear } from "./year-over-year";

/** Every recipe on /recipes, in display order. Add new recipes here. */
export const recipes: Recipe[] = [
  hatchedBackdrop,
  weekendStripes,
  dotMatrix,
  skySunset,
  skyAurora,
  gradientGlow,
  particleReveal,
  auroraSweep,
  electricLine,
  halftoneEmber,
  glitchIncidents,
  matrixRings,
  radarStrings,
  monochrome,
  ditheredDeployments,
  ditherBars,
  squircleBars,
  passMarkRaincloud,
  lollipopPnl,
  quietSparkline,
  customIndicators,
  eventMarkers,
  diamondMarkers,
  valueLabels,
  glassDatePill,
  axisSpotlight,
  kpiSparklines,
  projectionLine,
  projectionArea,
  trendLine,
  rangeBand,
  releaseSplit,
  gapFill,
  yearOverYear,
  forecastHandoff,
  priceVolume,
  signalNoise,
  contextBars,
  heatmapDotCalendar,
  heatmapWorkweek,
  patternedSlices,
  linkedLegend,
  tickRing,
  pixelDonut,
  cometRings,
  activityClockCard,
  storageUsageCard,
  seasonalTemperatureCard,
  gaugeDashboardDial,
  gaugeSpeedometer,
  gaugeConicKpi,
  gaugeFanDuty,
  gaugeUptimeDots,
  gaugeLiveLoad,
  choroplethVisitorMap,
  choroplethTiltedDotMap,
  choroplethPointerPinMap,
  globeLiveVisitorsCard,
  globeUnrollToMap,
  globeCustomerLocations,
  ganttProjectPlan,
  ganttSubscriptionTimeline,
  ganttGradientRoadmap,
  ganttPatternedSchedule,
  ganttLargeTimeline,
  treemapBundleSize,
  treemapMarketMap,
];

/** Gallery sections, in display order. */
export const recipeCategories: {
  id: RecipeCategory;
  title: string;
  description: string;
}[] = [
  {
    id: "backgrounds",
    title: "Backgrounds",
    description: "Textures that replace grid lines behind the series.",
  },
  {
    id: "skies",
    title: "Skies",
    description: "Atmospheric glows clipped to the sky above the line.",
  },
  {
    id: "shaders",
    title: "Shader reveals",
    description:
      "WebGL light that rides each chart's entrance, then wakes under the pointer.",
  },
  {
    id: "color-shape",
    title: "Colour & shape",
    description: "Fills, palettes, bar shapes and chrome.",
  },
  {
    id: "hover-annotations",
    title: "Hover & annotations",
    description: "Custom indicators, event markers and value labels.",
  },
  {
    id: "forecasts-ranges",
    title: "Forecasts & ranges",
    description: "Projections, trend lines, range bands and distributions.",
  },
  {
    id: "combos",
    title: "Combos",
    description:
      "Composed charts that mix bars, lines, candles, points and bands on one time axis.",
  },
  {
    id: "heatmaps",
    title: "Heatmaps",
    description: "Contribution-calendar looks.",
  },
  {
    id: "pie-ring",
    title: "Pie & ring",
    description: "Donuts, rings and linked legends.",
  },
  {
    id: "radial",
    title: "Radial cards",
    description:
      "Dashboard cards built on RadialChart — clocks, gauges and yearly loops.",
  },
  {
    id: "gauges",
    title: "Gauges",
    description:
      "Dials built on Gauge — rulers, needles, zones, sectors, progress rings and dots.",
  },
  {
    id: "maps",
    title: "Maps",
    description:
      "Choropleth maps and globes — dot grids, markers, a globe that unrolls into a map, and a camera that flies to what you click.",
  },
  {
    id: "timelines",
    title: "Timelines",
    description:
      "Gantt charts — subscription phases, gradient roadmaps and patterned schedules.",
  },
  {
    id: "treemaps",
    title: "Treemaps",
    description: "Nested totals by area, with a switch that moves every cell.",
  },
];
