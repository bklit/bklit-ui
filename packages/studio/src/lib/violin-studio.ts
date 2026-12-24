import { getStudioCssRevealProps } from "./chart-animation";
import { getLineYAxisNumTicks } from "./line-y-axis-settings";
import { barCollapsibleGroup } from "./sidebar-control-templates";
import { gridPropsFromState } from "./studio-cartesian-layers";
import {
  isStudioComponentVisible,
  parseHiddenStudioComponents,
  serializeHiddenStudioComponents,
  setStudioComponentHidden,
} from "./studio-component-visibility";
import { defaultStudioState, type StudioUrlState } from "./studio-parsers";
import type { StudioControl, StudioControlGroup } from "./types";
import {
  printViolinChart,
  printViolinData,
  printViolinFormat,
  printViolinRows,
  VIOLIN_DEFAULTS,
  type ViolinChartSpec,
  type ViolinLayer,
  type ViolinSettings,
  violinChartSpec,
  violinImports,
  violinLayoutMarks,
} from "./violin-chart-spec";
import { VIOLIN_DATASETS } from "./violin-datasets";

/* ---- Controls ------------------------------------------------------------ */

const WHEN_TWO = {
  key: "violinLayout",
  equals: ["split", "grouped"],
} as const;
const WHEN_ONE = {
  key: "violinLayout",
  equals: ["full", "half", "raincloud"],
} as const;

const inkOptions = (auto: string) => [
  { value: "auto", label: auto },
  { value: "foreground", label: "Foreground" },
  { value: "muted", label: "Muted" },
  { value: "background", label: "Background" },
];

const toggle = (key: keyof ViolinSettings, label: string): StudioControl => ({
  type: "boolean",
  key,
  label,
});

/** `<BarChart>` and `violinData`: samples, layout and density. */
export const violinChartControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Data",
    [
      {
        type: "select",
        key: "violinDataset",
        label: "Samples",
        options: VIOLIN_DATASETS.map(({ id, label }) => ({ value: id, label })),
      },
    ],
    true
  ),
  barCollapsibleGroup(
    "Layout",
    [
      {
        type: "select",
        key: "violinLayout",
        label: "Layout",
        options: [
          { value: "full", label: "Full" },
          { value: "half", label: "Half" },
          { value: "split", label: "Split" },
          { value: "raincloud", label: "Raincloud" },
          { value: "grouped", label: "Grouped" },
        ],
      },
      { type: "orientation", key: "barOrientation", label: "Orientation" },
      {
        type: "boolean",
        key: "violinMirror",
        label: "Face the other way",
        visibleWhen: {
          key: "violinLayout",
          equals: ["half", "split", "raincloud"],
        },
      },
      {
        type: "select",
        key: "violinForm",
        label: "Show as",
        options: [
          { value: "violin", label: "Violin" },
          { value: "box", label: "Box plot" },
        ],
      },
      {
        type: "number",
        key: "violinGap",
        label: "Gap",
        min: 0,
        max: 0.8,
        step: 0.05,
      },
      {
        type: "number",
        key: "violinGroupGap",
        label: "Series gap",
        min: 0,
        max: 16,
        step: 1,
        unit: "px",
        visibleWhen: WHEN_TWO,
      },
      toggle("violinFitAxis", "Fit axis to the data"),
    ],
    true
  ),
  barCollapsibleGroup("Density", [
    {
      type: "select",
      key: "violinBandwidth",
      label: "Bandwidth rule",
      options: [
        { value: "silverman", label: "Silverman" },
        { value: "scott", label: "Scott" },
      ],
    },
    {
      type: "number",
      key: "violinAdjust",
      label: "Smoothing",
      min: 0.2,
      max: 3,
      step: 0.1,
      unit: "×",
    },
    {
      type: "number",
      key: "violinCut",
      label: "Tail past the data",
      min: 0,
      max: 3,
      step: 0.25,
    },
    {
      type: "select",
      key: "violinScale",
      label: "Widths",
      options: [
        { value: "width", label: "Equal width" },
        { value: "area", label: "Equal area" },
        { value: "count", label: "By sample count" },
      ],
    },
    {
      type: "select",
      key: "violinKernel",
      label: "Kernel",
      options: [
        { value: "gaussian", label: "Gaussian" },
        { value: "epanechnikov", label: "Epanechnikov" },
      ],
    },
    toggle("violinBounded", "Stop at the data's limits"),
    {
      type: "number",
      key: "violinMinSamples",
      label: "Fewest samples",
      min: 2,
      max: 40,
      step: 1,
    },
    {
      type: "number",
      key: "violinResolution",
      label: "Outline points",
      min: 16,
      max: 256,
      step: 16,
    },
  ]),
];

/** `<Violin>`. */
export const violinShapeControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Shape",
    [
      {
        type: "color",
        key: "violinFill",
        label: "Fill",
      },
      {
        type: "color",
        key: "violinCompareFill",
        label: "Compared fill",
        visibleWhen: WHEN_TWO,
      },
      {
        type: "boolean",
        key: "violinRowColors",
        label: "Row colours",
        visibleWhen: WHEN_ONE,
      },
      {
        type: "number",
        key: "violinFillOpacity",
        label: "Fill opacity",
        min: 0,
        max: 1,
        step: 0.05,
      },
      { type: "pattern", key: "violinPattern", label: "Pattern" },
      {
        type: "select",
        key: "violinStroke",
        label: "Outline",
        options: inkOptions("Same as fill"),
      },
      {
        type: "number",
        key: "violinStrokeWidth",
        label: "Outline width",
        min: 0,
        max: 4,
        step: 0.5,
        unit: "px",
      },
    ],
    true
  ),
  barCollapsibleGroup("Marks", [
    toggle("violinQuartiles", "Quartile lines"),
    toggle("violinMedianDot", "Median dot"),
    {
      type: "select",
      key: "violinMarkColor",
      label: "Mark colour",
      options: inkOptions("Same as outline"),
    },
    toggle("violinSparseDots", "Dots for small samples"),
  ]),
  barCollapsibleGroup("Motion", [
    {
      type: "select",
      key: "violinAnimationType",
      label: "Entrance",
      options: [
        { value: "swell", label: "Swell" },
        { value: "draw", label: "Draw, then swell" },
        { value: "bloom", label: "From the median" },
        { value: "fade", label: "Fade" },
      ],
    },
    {
      type: "number",
      key: "violinMorph",
      label: "Data change",
      min: 0,
      max: 2000,
      step: 50,
      unit: "ms",
    },
    toggle("violinAnimate", "Animate"),
    {
      type: "number",
      key: "violinFadedOpacity",
      label: "Other rows on hover",
      min: 0,
      max: 1,
      step: 0.05,
    },
  ]),
];

/** `<ViolinBox>`. */
export const violinBoxControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Box",
    [
      {
        type: "select",
        key: "violinBoxFill",
        label: "Colour",
        options: inkOptions("Same as violin"),
      },
      {
        type: "number",
        key: "violinBoxWidth",
        label: "Width",
        min: 0.5,
        max: 3,
        step: 0.1,
        unit: "×",
      },
      {
        type: "select",
        key: "violinBoxMedian",
        label: "Median",
        options: [
          { value: "tick", label: "Line" },
          { value: "dot", label: "Dot" },
        ],
      },
      {
        type: "select",
        key: "violinWhisker",
        label: "Whisker reach",
        options: [
          { value: "iqr", label: "1.5 × IQR" },
          { value: "minmax", label: "Min / max" },
        ],
      },
      {
        type: "select",
        key: "violinWhiskerColor",
        label: "Whisker colour",
        options: inkOptions("Default"),
      },
      toggle("violinBoxOutlined", "Ring around the box"),
      toggle("violinBoxOutliers", "Outliers"),
    ],
    true
  ),
];

/** `<ViolinPoints>`. */
export const violinPointsControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Points",
    [
      {
        type: "select",
        key: "violinPointStyle",
        label: "Style",
        options: [
          { value: "points", label: "Points" },
          { value: "sticks", label: "Sticks" },
        ],
      },
      {
        type: "select",
        key: "violinPointColor",
        label: "Colour",
        options: inkOptions("Same as fill"),
      },
      {
        type: "number",
        key: "violinPointRadius",
        label: "Radius",
        min: 0.5,
        max: 4,
        step: 0.25,
        unit: "px",
        visibleWhen: { key: "violinPointStyle", equals: "points" },
      },
      {
        type: "number",
        key: "violinPointOpacity",
        label: "Opacity",
        min: 0.1,
        max: 1,
        step: 0.05,
      },
    ],
    true
  ),
];

/** `<ViolinTooltip>`. */
export const violinTooltipControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Tooltip",
    [
      {
        type: "boolean",
        key: "violinCrosshair",
        label: "Crosshair",
        visibleWhen: { key: "violinForm", equals: "violin" },
      },
      {
        type: "boolean",
        key: "violinCategoryPill",
        label: "Category pill",
        visibleWhen: { key: "barOrientation", equals: "vertical" },
      },
      {
        type: "select",
        key: "violinStats",
        label: "Panel",
        options: [
          { value: "default", label: "Summary" },
          { value: "all", label: "Everything" },
          { value: "median", label: "Median only" },
        ],
      },
    ],
    true
  ),
];

/* ---- Preview and code ---------------------------------------------------- */

const settingKeys = Object.keys(VIOLIN_DEFAULTS) as (keyof ViolinSettings)[];

/** Studio layer behind each part, for the parts the spec always describes. */
const LAYER_IDS: Record<string, string> = {
  PatternPreset: "violin.shape",
  Violin: "violin.shape",
  YAxis: "violin.yaxis.left",
  BarYAxis: "violin.baryaxis",
  BarXAxis: "violin.xaxis",
  ViolinTooltip: "violin.tooltip",
};

/** Studio's own grid and axis settings, leaving out what's already default. */
function sharedPropsFor(
  name: string,
  state: StudioUrlState
): ViolinLayer["props"] {
  const labels = (showAll: boolean, max: number) => ({
    showAllLabels: showAll || undefined,
    maxLabels: showAll || max === 12 ? undefined : max,
  });
  switch (name) {
    case "Grid": {
      const defaults = gridPropsFromState(defaultStudioState());
      const changed = Object.entries(gridPropsFromState(state)).filter(
        ([key, value]) => value !== defaults[key as keyof typeof defaults]
      );
      return Object.fromEntries([
        ["horizontal", state.gridHorizontal],
        ...changed,
      ]);
    }
    case "YAxis": {
      const ticks = getLineYAxisNumTicks(state, "left");
      return { numTicks: ticks === 5 ? undefined : ticks };
    }
    case "BarYAxis":
      return labels(state.barYAxisShowAllLabels, state.barYAxisMaxLabels);
    case "BarXAxis":
      return state.barOrientation === "vertical"
        ? labels(state.barXAxisShowAllLabels, state.barXAxisMaxLabels)
        : {};
    default:
      return {};
  }
}

/** The chart Studio's state describes, for both the preview and the code. */
export function violinSpecFromState(
  state: StudioUrlState,
  { seed = 0, patternId }: { seed?: number; patternId?: string } = {}
): ViolinChartSpec {
  const isVisible = (layer: string) => isStudioComponentVisible(state, layer);
  const spec = violinChartSpec({
    ...(Object.fromEntries(
      settingKeys.map((key) => [key, state[key]])
    ) as unknown as ViolinSettings),
    orientation: state.barOrientation,
    box: isVisible("violin.box"),
    points: isVisible("violin.violin-points"),
    grid: isVisible("violin.grid"),
    seed,
    ...(patternId ? { patternId } : {}),
  });
  return {
    ...spec,
    layers: spec.layers
      .filter(({ name }) => isVisible(LAYER_IDS[name] ?? name))
      .map((layer) => ({
        ...layer,
        props: { ...layer.props, ...sharedPropsFor(layer.name, state) },
      })),
  };
}

export function violinCodegen(state: StudioUrlState) {
  const spec = violinSpecFromState(state);
  const { animationDuration, animationEasing } = getStudioCssRevealProps(state);
  const chart = { ...spec.chart, animationDuration, animationEasing };
  return {
    code: `import { ${violinImports(spec).join(", ")} } from "@bklitui/ui/charts";

${printViolinFormat(spec)}

${printViolinChart({ ...spec, chart })}`,
    data: `${printViolinRows(spec)}

${printViolinData(spec)}`,
  };
}

/**
 * Picking a layout brings the marks that suit it, and turning the chart on its
 * side turns the grid with it.
 */
export function expandViolinUpdate(
  prev: StudioUrlState,
  update: Partial<StudioUrlState>
): Partial<StudioUrlState> {
  const next: Partial<StudioUrlState> = {};
  if (update.violinLayout && update.violinLayout !== prev.violinLayout) {
    const marks = violinLayoutMarks(update.violinLayout);
    const hidden = parseHiddenStudioComponents(
      update.hiddenComponents ?? prev.hiddenComponents
    );
    setStudioComponentHidden(hidden, "violin.box", !marks.box);
    setStudioComponentHidden(hidden, "violin.violin-points", !marks.points);
    next.hiddenComponents = serializeHiddenStudioComponents(hidden);
    next.violinQuartiles = marks.quartiles;
  }
  if (update.barOrientation && update.barOrientation !== prev.barOrientation) {
    next.gridHorizontal = prev.gridVertical;
    next.gridVertical = prev.gridHorizontal;
  }
  return next;
}
