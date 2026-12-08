// biome-ignore-all lint/performance/noBarrelFile: package public API for @bklitui/studio consumers
export { type ChartSlug, isChartSlug, validChartSlugs } from "./chart-slugs";
export {
  ChartPaletteEditor,
  ChartPaletteStrip,
} from "./components/chart-palette/chart-palette-editor";
export { LineProfitLossStudioChart } from "./components/charts/line-profit-loss-studio";
export {
  StudioCartesianFill,
  studioFitAspectSize,
  studioRadialSize,
  studioSunburstSize,
} from "./components/charts/studio-chart-layout";
export {
  StudioChartShell,
  StudioVisibleLayer,
} from "./components/charts/studio-chart-shell";
export {
  fadeEdgesCodegen,
  fadeEdgesPropValue,
} from "./components/controls/fade-edges-picker";
export { MotionControl } from "./components/controls/motion-control";
export { MotionResetButton } from "./components/controls/motion-reset-button";
export { StudioColorPicker } from "./components/controls/studio-color-picker";
export {
  EditorChartFrame,
  STUDIO_EXPORT_ROOT_ATTR,
} from "./components/studio-chart-frame";
export { StudioCodeSheetTrigger } from "./components/studio-code-sheet-trigger";
export { StudioControlGroup } from "./components/studio-control-group";
export { StudioControlGroups } from "./components/studio-control-groups";
export { StudioDisplayShell } from "./components/studio-display-shell";
export { StudioEmbedShell } from "./components/studio-embed-shell";
export { StudioOgPreview } from "./components/studio-og-preview";
export {
  StudioFrameProvider,
  StudioScenesProvider,
  useStudioFrame,
  useStudioScenes,
} from "./components/studio-scenes-provider";
export { StudioSharePopover } from "./components/studio-share-popover";
export { StudioShell } from "./components/studio-shell";
export {
  StudioMemoryStateProvider,
  StudioStateProvider,
  useStudioDisplayState,
  useStudioShellState,
  useStudioState,
} from "./components/studio-state-provider";
export { useStudioMotionRemountKey } from "./components/use-studio-motion-remount";
export {
  EDITOR_MOBILE_CHART_ASPECT_RATIO,
  fitSizeToAspectRatio,
} from "./editor/editor-aspect-ratio";
export type { EditorCamera } from "./editor/editor-camera";
export { EditorShell } from "./editor/editor-shell";
export { FpsCounter } from "./editor/fps-counter";
export { StudioComponentSelectionProvider } from "./editor/studio-component-selection";
export {
  resolveViewportSize,
  VIEWPORT_PRESETS,
  type ViewportPreset,
} from "./editor/viewport-presets";
export { getStudioCssRevealPropsForPreview } from "./lib/chart-animation";
export {
  BKLIT_REGISTRY_NAMESPACE,
  isChartInRegistry,
  openInV0Href,
  REGISTRY_ORIGIN,
  REGISTRY_UNRELEASED_CHARTS,
  registryItemForChart,
  registryJsonUrlForName,
  registryV0ExampleJsonUrl,
  STUDIO_EMBED_PATH,
  shadcnAddItem,
  studioChartDocsHref,
  studioChartHref,
  studioEmbedHref,
  studioEmbedIframeMarkup,
  studioOpenInV0Href,
  studioShareEmbedUrl,
  studioShareStudioUrl,
  studioStateHref,
} from "./lib/chart-links";
export {
  CHART_PALETTE_VAR_LABELS,
  CHART_PALETTE_VAR_NAMES,
  CHART_PALETTES,
  type ChartPalette,
  type ChartPaletteColors,
  type ChartPaletteMode,
  type ChartPaletteVarName,
  CUSTOM_CHART_PALETTE_ID,
  chartPaletteColors,
  chartPaletteToCss,
  DEFAULT_CHART_PALETTE_ID,
  getChartPalette,
  isChartPaletteId,
  parseChartPaletteColors,
} from "./lib/chart-palettes";
export { generateStudioCode } from "./lib/codegen";
export { resolveCurve } from "./lib/curves";
export {
  clampStudioSeriesCount,
  generateStudioCartesianData,
  generateStudioProfitLossData,
  STUDIO_PROFIT_LOSS_DATA_KEY,
  STUDIO_SERIES_COLORS,
  STUDIO_SERIES_KEYS,
} from "./lib/demo-data";
export {
  downloadBlob,
  resetSaveBlobHandler,
  type SaveBlobHandler,
  setSaveBlobHandler,
} from "./lib/download-blob";
export { getStudioConfig } from "./lib/registry";
export {
  areaChartControlGroups,
  barChartControlGroups,
  candlestickChartControlGroups,
  choroplethChartControlGroups,
  composedChartControlGroups,
  funnelChartControlGroups,
  gaugeControlGroups,
  lineChartControlGroups,
  liveLineChartControlGroups,
  pieChartControlGroups,
  profitLossLineChartControlGroups,
  radarChartControlGroups,
  ringChartControlGroups,
  sankeyChartControlGroups,
  scatterChartControlGroups,
} from "./lib/registry-control-groups";
export type { StudioRenderContext } from "./lib/render-context";
export { seriesStrokePropsFromState } from "./lib/series-stroke-props";
export { chartTooltipPropsFromState } from "./lib/studio-chart-overlays";
export { STUDIO_EMBED_DEFAULT_HEIGHT } from "./lib/studio-embed";
export { studioCartesianLegendItems } from "./lib/studio-legend-items";
export {
  lineReferenceProjectionStudioState,
  studioLineReferenceProjectionHref,
} from "./lib/studio-line-presets";
export {
  STUDIO_OG_CAPTURE_ROOT_ATTR,
  STUDIO_OG_CHART_PERSPECTIVE_PX,
  STUDIO_OG_CHART_ROTATE_X_DEG,
  STUDIO_OG_CHART_ROTATE_Y_DEG,
  STUDIO_OG_CHART_ROTATE_Z_DEG,
  STUDIO_OG_SURFACE_HEX,
  studioOgChartTransform,
} from "./lib/studio-og-capture";
export { normalizeStudioStateForOg } from "./lib/studio-og-state";
export type { StudioUrlState } from "./lib/studio-parsers";
export {
  defaultStudioState,
  defaultsForChart,
  studioSearchParams,
} from "./lib/studio-parsers";
export {
  decodeStudioUrlState,
  encodeStudioUrlState,
  hasCompressedStudioParam,
  hasLegacyStudioParams,
  STUDIO_URL_PARAM,
  studioCompressedSearch,
} from "./lib/studio-url-codec";
export {
  loadStudioSearchParams,
  loadStudioStateFromRequest,
  studioSerializedParam,
} from "./lib/studio-url-loader";
export { processStudioUrlSearchParams } from "./lib/studio-url-nuqs";
export type {
  StudioChartConfig,
  StudioControl,
  StudioControlGroup as StudioControlGroupConfig,
} from "./lib/types";
export { chartLabels } from "./lib/types";
export type { StudioAnalytics } from "./providers/studio-analytics-context";
export { StudioAnalyticsProvider } from "./providers/studio-analytics-context";
export {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "./ui/dialog";
