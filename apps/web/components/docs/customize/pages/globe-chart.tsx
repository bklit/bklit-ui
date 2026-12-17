import { chartColorControl } from "@/components/docs/customize/color-options";
import type {
  CustomizeColorControl,
  CustomizeControl,
} from "@/components/docs/customize/types";
import { GlobeChartCustomizeControls } from "./globe-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { GlobeChartCustomizePreview } from "./globe-chart.client";

const swatch = (value: string, label: string) => ({
  value,
  label,
  colors: [value],
});

const GLOBE_FILL_OPTIONS: CustomizeColorControl["options"] = [
  swatch("var(--chart-scale-03)", "Scale 3"),
  swatch("var(--chart-scale-05)", "Scale 5"),
  swatch("var(--chart-1)", "Chart 1"),
  swatch("var(--chart-2)", "Chart 2"),
  swatch("var(--chart-3)", "Chart 3"),
];

const ANALYTICS_OFF = [{ key: "visitorScale", truthy: false }] as const;
const MARKERS_ON = [{ key: "showMarkers", truthy: true }] as const;

/**
 * Globe Chart has no Studio chart yet, so the controls are hand-written
 * (README: "Pages with no Studio equivalent").
 */
const GLOBE_CONTROLS: CustomizeControl[] = [
  {
    type: "segmented",
    key: "view",
    label: "View",
    options: [
      { value: "globe", label: "Globe" },
      { value: "flat", label: "Map" },
    ],
  },
  {
    type: "select",
    key: "flatProjection",
    label: "Flat projection",
    options: [
      { value: "equirectangular", label: "Equirectangular" },
      { value: "naturalEarth", label: "Natural Earth" },
      { value: "equalEarth", label: "Equal Earth" },
      { value: "mercator", label: "Mercator" },
    ],
  },
  {
    type: "segmented",
    key: "morph",
    label: "Morph",
    options: [
      { value: "blend", label: "Blend" },
      { value: "unroll", label: "Unroll" },
    ],
  },
  {
    type: "slider",
    key: "autoRotate",
    label: "Auto-rotate",
    min: 0,
    max: 20,
    step: 1,
    suffix: "°/s",
  },
  {
    type: "slider",
    key: "globeSize",
    label: "Globe size",
    min: 0.5,
    max: 1,
    step: 0.05,
  },
  { type: "toggle", key: "draggable", label: "Drag to rotate" },
  { type: "toggle", key: "clickToZoom", label: "Click to zoom" },
  { type: "toggle", key: "zoomEnabled", label: "Wheel & pinch zoom" },
  { type: "toggle", key: "showViewToggle", label: "View toggle" },
  { type: "toggle", key: "showZoomControls", label: "Zoom buttons" },
  { type: "toggle", key: "visitorScale", label: "Visitors scale" },
  {
    ...chartColorControl("fill", "Fill", GLOBE_FILL_OPTIONS),
    visibleWhen: ANALYTICS_OFF,
  },
  {
    type: "select",
    key: "pattern",
    label: "No-data pattern",
    disabledWhen: ANALYTICS_OFF,
    options: [
      { value: "none", label: "None" },
      { value: "diagonal", label: "Diagonal" },
      { value: "diagonalDown", label: "Diagonal down" },
      { value: "parallels", label: "Parallels" },
      { value: "meridians", label: "Meridians" },
      { value: "grid", label: "Grid" },
      { value: "dots", label: "Dots" },
    ],
  },
  {
    type: "slider",
    key: "patternSpacing",
    label: "Pattern spacing",
    min: 0.5,
    max: 6,
    step: 0.5,
    suffix: "°",
    disabledWhen: ANALYTICS_OFF,
    visibleWhen: [{ key: "pattern", not: "none" }],
  },
  {
    type: "slider",
    key: "strokeWidth",
    label: "Border width",
    min: 0,
    max: 2,
    step: 0.25,
    suffix: "px",
  },
  {
    type: "slider",
    key: "fadedOpacity",
    label: "Faded on hover",
    min: 0,
    max: 1,
    step: 0.05,
  },
  { type: "toggle", key: "showMarkers", label: "Markers" },
  {
    type: "slider",
    key: "markerSize",
    label: "Marker size",
    min: 3,
    max: 14,
    step: 1,
    suffix: "px",
    visibleWhen: MARKERS_ON,
  },
  {
    type: "segmented",
    key: "markerPulse",
    label: "Marker pulse",
    visibleWhen: MARKERS_ON,
    options: [
      { value: "none", label: "None" },
      { value: "hover", label: "Hover" },
      { value: "always", label: "Always" },
      { value: "onChange", label: "Live" },
    ],
  },
  {
    type: "toggle",
    key: "markerLabels",
    label: "Marker labels",
    visibleWhen: MARKERS_ON,
  },
  { type: "toggle", key: "showSphere", label: "Ocean sphere" },
  { type: "toggle", key: "showGraticule", label: "Graticule" },
];

export function GlobeChartCustomize() {
  return <GlobeChartCustomizeControls controls={GLOBE_CONTROLS} />;
}
