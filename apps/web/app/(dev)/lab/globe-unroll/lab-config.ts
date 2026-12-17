import type { PatternPresetKey } from "@bklitui/ui/charts";
import type { DotLattice } from "./dot-globe";
import type { EasingId, FlatId, MorphMode } from "./projections";
import type { SurfaceStyle } from "./surface-pattern";

export type PatternTarget = "none" | "noData" | "topBucket" | "all";
/**
 * - `screen`: SVG pattern tiles fixed to the frame (the map slides under them).
 * - `follow`: tiles move with each country's projected centre.
 * - `surface`: hatching built in lon/lat and projected — it lives on the globe.
 */
export type PatternAnchor = "screen" | "follow" | "surface";
export type DotSizing = "fixed" | "users";
export type DotLabels = "off" | "hover" | "top";
export type DotPulse = "none" | "always" | "onChange";
export type DotColor = "foreground" | "chart1" | "chart2" | "chart3" | "chart5";
export type Palette = "scale" | "single";
/** `fill`: country shapes. `dots`: a dot grid on the sphere (ChoroplethDotGrid). */
export type RenderMode = "fill" | "dots";
export type GridColor = "choropleth" | "single" | "regions";

export interface LabConfig {
  // Morph
  mode: MorphMode;
  flat: FlatId;
  durationMs: number;
  easing: EasingId;
  recentre: boolean;
  straightenFirst: boolean;
  // Globe
  spin: boolean;
  spinDegPerSec: number;
  globeSize: number;
  // Click to zoom
  clickToZoom: boolean;
  maxZoom: number;
  cityZoom: number;
  zoomPadding: number;
  zoomDurationMs: number;
  zoomEasing: EasingId;
  /** 0 = straight zoom, 1 = zoom right out mid-flight. */
  flyArc: number;
  dimOthers: boolean;
  // Fill
  render: RenderMode;
  palette: Palette;
  buckets: number;
  patternTarget: PatternTarget;
  patternPreset: PatternPresetKey;
  patternScale: number;
  patternStroke: number;
  patternTint: boolean;
  patternAnchor: PatternAnchor;
  /** Follow: scale tiles with the zoom camera. */
  followScale: boolean;
  surfaceStyle: SurfaceStyle;
  /** Surface lattice spacing in degrees. */
  surfaceSpacing: number;
  surfaceStroke: number;
  /** Surface: densify the lattice as the camera zooms in. */
  surfaceRefine: boolean;
  /** Opacity of the other countries while one is hovered or focused. */
  fadedOpacity: number;
  // Dot grid (render: dots)
  gridLattice: DotLattice;
  /** Distance between dot centres, in degrees of arc. */
  gridGap: number;
  /** Dot diameter as a fraction of the gap. */
  gridDotSize: number;
  /** Dot diameter (fraction of gap) at max zoom. */
  gridZoomDotSize: number;
  gridColor: GridColor;
  /** Squash dots into ellipses toward the globe's horizon. */
  gridForeshorten: boolean;
  gridOcean: boolean;
  gridOceanOpacity: number;
  gridOceanScale: number;
  gridHideOceanOnFocus: boolean;
  /** Fade the dots toward the frame edges, % per side. */
  gridEdgeFade: number;
  sphereFill: boolean;
  // City dots
  dots: boolean;
  dotSizing: DotSizing;
  dotRadius: number;
  dotColor: DotColor;
  dotLabels: DotLabels;
  topLabels: number;
  dotPulse: DotPulse;
  liveJitter: boolean;
  // Layers
  graticule: boolean;
  outline: boolean;
  legend: boolean;
  borderWidth: number;
}

export const DEFAULT_CONFIG: LabConfig = {
  mode: "blend",
  flat: "naturalEarth",
  durationMs: 1400,
  easing: "inOutCubic",
  recentre: true,
  straightenFirst: true,
  spin: true,
  spinDegPerSec: 8,
  globeSize: 0.92,
  clickToZoom: true,
  maxZoom: 6,
  cityZoom: 4,
  zoomPadding: 0.2,
  zoomDurationMs: 1100,
  zoomEasing: "inOutCubic",
  flyArc: 0.35,
  dimOthers: true,
  render: "fill",
  palette: "scale",
  buckets: 5,
  patternTarget: "noData",
  patternPreset: "diagonal-up",
  patternScale: 1,
  patternStroke: 1,
  patternTint: true,
  patternAnchor: "surface",
  followScale: true,
  surfaceStyle: "diagonal",
  surfaceSpacing: 3,
  surfaceStroke: 0.75,
  surfaceRefine: true,
  fadedOpacity: 0.4,
  gridLattice: "hex",
  gridGap: 1.6,
  gridDotSize: 0.7,
  gridZoomDotSize: 0.9,
  gridColor: "choropleth",
  gridForeshorten: true,
  gridOcean: true,
  gridOceanOpacity: 0.55,
  gridOceanScale: 0.55,
  gridHideOceanOnFocus: true,
  gridEdgeFade: 0,
  sphereFill: true,
  dots: true,
  dotSizing: "users",
  dotRadius: 3,
  dotColor: "foreground",
  dotLabels: "hover",
  topLabels: 5,
  dotPulse: "onChange",
  liveJitter: true,
  graticule: true,
  outline: true,
  legend: true,
  borderWidth: 0.5,
};

export const PATTERN_ANCHOR_LABELS: Record<PatternAnchor, string> = {
  screen: "Screen (static)",
  follow: "Follow country",
  surface: "On surface",
};

export const PATTERN_ANCHOR_NOTES: Record<PatternAnchor, string> = {
  screen: "SVG pattern tiles in screen space — the map slides underneath them.",
  follow:
    "Each country's tile is moved to its projected centre every frame. Any preset works; no foreshortening.",
  surface:
    "Hatching built in lon/lat and projected with the map: it curves over the globe, compresses at the horizon and unrolls with the morph.",
};

export const PATTERN_TARGET_LABELS: Record<PatternTarget, string> = {
  none: "None",
  noData: "No data",
  topBucket: "Top bucket",
  all: "All buckets",
};

/** A readable subset of the production presets (one or two per family). */
export const LAB_PATTERN_PRESETS: readonly PatternPresetKey[] = [
  "diagonal-up",
  "diagonal-down-sparse",
  "vertical",
  "horizontal-dense",
  "grid",
  "grid-dotted",
  "dots",
  "diagonal-dots-up",
  "circles",
  "checkerboard-sm",
];

export const DOT_COLOR_VARS: Record<DotColor, string> = {
  foreground: "var(--foreground)",
  chart1: "var(--chart-1)",
  chart2: "var(--chart-2)",
  chart3: "var(--chart-3)",
  chart5: "var(--chart-5)",
};

export const DOT_COLOR_LABELS: Record<DotColor, string> = {
  foreground: "Ink",
  chart1: "Chart 1",
  chart2: "Chart 2",
  chart3: "Chart 3",
  chart5: "Chart 5",
};

export const DOT_LABEL_LABELS: Record<DotLabels, string> = {
  off: "Off",
  hover: "On hover",
  top: "Top N",
};

export const DOT_PULSE_LABELS: Record<DotPulse, string> = {
  none: "None",
  always: "Always",
  onChange: "On new user",
};

export const GRID_COLOR_LABELS: Record<GridColor, string> = {
  choropleth: "Choropleth",
  single: "Single",
  regions: "Regions",
};

export const PALETTE_LABELS: Record<Palette, string> = {
  scale: "Chart scale",
  single: "Single hue",
};
