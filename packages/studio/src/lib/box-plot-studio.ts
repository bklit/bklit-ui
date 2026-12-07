import { motionSliceFromState } from "./chart-animation";
import { barXAxisPropsCodegen, gridPropsCodegen } from "./codegen-helpers";
import {
  getLineYAxisFormatLargeNumbers,
  getLineYAxisNumTicks,
} from "./line-y-axis-settings";
import { cssRevealAnimationCodegen } from "./motion-codegen";
import { barCollapsibleGroup } from "./sidebar-control-templates";
import { isStudioComponentVisible } from "./studio-component-visibility";
import type { StudioUrlState } from "./studio-parsers";
import type { StudioControlGroup } from "./types";

/* ---- Data ---------------------------------------------------------------- */

export interface BoxPlotStudioRow extends Record<string, unknown> {
  endpoint: string;
  values: number[];
  color?: string;
}

/** Response-time profile per endpoint (mean / spread in ms). */
const BOX_PLOT_ENDPOINTS = [
  { endpoint: "/login", mean: 120, spread: 40 },
  { endpoint: "/search", mean: 260, spread: 90 },
  { endpoint: "/feed", mean: 190, spread: 60 },
  { endpoint: "/upload", mean: 420, spread: 120 },
  { endpoint: "/export", mean: 340, spread: 160 },
  { endpoint: "/billing", mean: 160, spread: 45 },
] as const;

/** Per-row colours used when "Row colours" is on (`colorKey="color"`). */
const BOX_PLOT_ROW_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-1)",
] as const;

/** Park–Miller PRNG: deterministic samples for a given seed. */
function rng(seed: number) {
  let a = seed * 7919 + 1;
  return () => {
    a = (a * 16_807) % 2_147_483_647;
    return (a - 1) / 2_147_483_646;
  };
}

/** Roughly normal samples (sum of uniforms), rounded to whole ms. */
function samples(seed: number, mean: number, spread: number, n = 60) {
  const next = rng(seed);
  return Array.from({ length: n }, () => {
    const z = next() + next() + next() + next() - 2;
    return Math.round(mean + z * spread);
  });
}

/**
 * Latency samples per endpoint (~60 each plus two slow outliers). `seed`
 * comes from the scramble button; `0` is the committed demo data.
 */
export function getBoxPlotStudioRows(
  seed = 0,
  rowColors = false
): BoxPlotStudioRow[] {
  return BOX_PLOT_ENDPOINTS.map((row, index) => ({
    endpoint: row.endpoint,
    values: [
      ...samples(index + 1 + seed * 31, row.mean, row.spread),
      Math.round(row.mean + row.spread * 3.2),
      Math.round(row.mean + row.spread * 4),
    ],
    ...(rowColors
      ? { color: BOX_PLOT_ROW_COLORS[index % BOX_PLOT_ROW_COLORS.length] }
      : {}),
  }));
}

/** `boxPlotData` `whisker` option for the selected rule. */
export function boxPlotWhiskerOption(
  rule: StudioUrlState["boxPlotWhiskerRule"]
): number | "minmax" {
  return rule === "minmax" ? "minmax" : 1.5;
}

/** Pattern definition id used by the box `Bar`. */
export const BOX_PLOT_PATTERN_ID = "box-pattern";

/** Dash pattern for the dashed whisker / median toggles. */
export const BOX_PLOT_DASH = "4 3";

/* ---- Tooltip ------------------------------------------------------------- */

const formatMs = (value: unknown) => `${Math.round(Number(value))} ms`;

/** Five-number summary (plus outlier count) for the hovered row. */
export function boxPlotTooltipRows(
  point: Record<string, unknown>,
  fallbackColor = "var(--chart-1)"
) {
  const color = typeof point.color === "string" ? point.color : fallbackColor;
  const outliers = Array.isArray(point.boxOutliers) ? point.boxOutliers : [];
  return [
    { color, label: "Max", value: formatMs(point.boxMax) },
    { color, label: "Q3", value: formatMs(point.boxQ3) },
    { color, label: "Median", value: formatMs(point.boxMedian) },
    { color, label: "Q1", value: formatMs(point.boxQ1) },
    { color, label: "Min", value: formatMs(point.boxMin) },
    ...(outliers.length > 0
      ? [{ color, label: "Outliers", value: outliers.length }]
      : []),
  ];
}

/* ---- Controls ------------------------------------------------------------ */

/** BarChart root (layer "BarChart"): orientation + gap. */
export const boxPlotChartControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Layout",
    [
      { type: "orientation", key: "barOrientation", label: "Orientation" },
      {
        type: "number",
        key: "barGap",
        label: "Gap",
        min: 0,
        max: 0.8,
        step: 0.05,
      },
    ],
    true
  ),
];

/** The box `<Bar>` (Q1 → Q3). */
export const boxPlotBoxControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Fill",
    [
      { type: "color", key: "boxPlotFill", label: "Fill" },
      { type: "boolean", key: "boxPlotRowColors", label: "Row colours" },
    ],
    true
  ),
  barCollapsibleGroup("Pattern", [
    { type: "pattern", key: "boxPlotPattern", label: "Style" },
    {
      type: "color",
      key: "boxPlotPatternColor",
      label: "Color",
      visibleWhen: { key: "boxPlotPattern", not: "none" },
    },
  ]),
  barCollapsibleGroup("Shape", [
    {
      type: "number",
      key: "boxPlotRadius",
      label: "Corner radius",
      min: 0,
      max: 16,
      step: 1,
    },
    {
      type: "number",
      key: "boxPlotInsideStrokeWidth",
      label: "Inside stroke",
      min: 0,
      max: 4,
      step: 0.5,
    },
  ]),
];

/** `<BarWhisker>`: whisker rule, line, caps and outliers. */
export const boxPlotWhiskerControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Whiskers",
    [
      {
        type: "select",
        key: "boxPlotWhiskerRule",
        label: "Reach",
        options: [
          { value: "iqr", label: "1.5 × IQR" },
          { value: "minmax", label: "Min / max" },
        ],
      },
      { type: "color", key: "boxPlotWhiskerColor", label: "Color" },
      {
        type: "number",
        key: "boxPlotWhiskerStrokeWidth",
        label: "Stroke width",
        min: 0.5,
        max: 4,
        step: 0.5,
      },
      {
        type: "number",
        key: "boxPlotWhiskerCapWidth",
        label: "Cap width",
        min: 0,
        max: 1,
        step: 0.05,
      },
      { type: "boolean", key: "boxPlotWhiskerDashed", label: "Dashed" },
    ],
    true
  ),
  barCollapsibleGroup("Outliers", [
    { type: "boolean", key: "boxPlotShowOutliers", label: "Show outliers" },
    {
      type: "number",
      key: "boxPlotOutlierRadius",
      label: "Radius",
      min: 1,
      max: 8,
      step: 0.5,
      visibleWhen: { key: "boxPlotShowOutliers", truthy: true },
    },
    {
      type: "boolean",
      key: "boxPlotOutliersFilled",
      label: "Filled",
      visibleWhen: { key: "boxPlotShowOutliers", truthy: true },
    },
  ]),
];

/** Median `<BarTick>`. */
export const boxPlotMedianControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Median",
    [
      { type: "color", key: "boxPlotMedianColor", label: "Color" },
      {
        type: "number",
        key: "boxPlotMedianStrokeWidth",
        label: "Stroke width",
        min: 0.5,
        max: 6,
        step: 0.5,
      },
      {
        type: "number",
        key: "boxPlotMedianWidth",
        label: "Width",
        min: 0.1,
        max: 1.5,
        step: 0.05,
      },
      { type: "boolean", key: "boxPlotMedianDashed", label: "Dashed" },
    ],
    true
  ),
];

/* ---- Codegen ------------------------------------------------------------- */

const BAR_WHISKER_DEFAULTS = {
  stroke: "var(--chart-foreground)",
  strokeWidth: 1.5,
  capWidth: 0.5,
  outlierRadius: 3,
} as const;

const BAR_TICK_DEFAULTS = {
  stroke: "var(--chart-background)",
  strokeWidth: 2,
  width: 1,
} as const;

function boxPlotDataSnippet(state: StudioUrlState): string {
  const rows = getBoxPlotStudioRows(0, state.boxPlotRowColors).map((row) => {
    const parts = [
      `endpoint: ${JSON.stringify(row.endpoint)}`,
      `values: [${row.values.join(", ")}]`,
    ];
    if (row.color) {
      parts.push(`color: ${JSON.stringify(row.color)}`);
    }
    return `  { ${parts.join(", ")} },`;
  });
  const options =
    state.boxPlotWhiskerRule === "minmax" ? ', { whisker: "minmax" }' : "";
  return `const rows = [
${rows.join("\n")}
];

const chartData = boxPlotData(rows${options});`;
}

/** ` name={value}` / ` name="value"` when `value` differs from `fallback`. */
function prop(
  name: string,
  value: string | number,
  fallback?: string | number
) {
  if (value === fallback) {
    return "";
  }
  return typeof value === "number"
    ? ` ${name}={${value}}`
    : ` ${name}=${JSON.stringify(value)}`;
}

function whiskerCodegen(state: StudioUrlState): string {
  const colorKey = state.boxPlotRowColors ? ' colorKey="color"' : "";
  const outliers = state.boxPlotShowOutliers
    ? [
        ' outliersKey="boxOutliers"',
        prop(
          "outlierRadius",
          state.boxPlotOutlierRadius,
          BAR_WHISKER_DEFAULTS.outlierRadius
        ),
        state.boxPlotOutliersFilled ? prop("outlierFill", "currentColor") : "",
      ].join("")
    : "";
  return `\n  <BarWhisker lowKey="boxMin" highKey="boxMax"${outliers}${colorKey}${prop(
    "stroke",
    state.boxPlotWhiskerColor,
    BAR_WHISKER_DEFAULTS.stroke
  )}${prop(
    "strokeWidth",
    state.boxPlotWhiskerStrokeWidth,
    BAR_WHISKER_DEFAULTS.strokeWidth
  )}${prop(
    "capWidth",
    state.boxPlotWhiskerCapWidth,
    BAR_WHISKER_DEFAULTS.capWidth
  )}${state.boxPlotWhiskerDashed ? prop("strokeDasharray", BOX_PLOT_DASH) : ""} />`;
}

function boxCodegen(state: StudioUrlState): string {
  const colorKey = state.boxPlotRowColors ? ' colorKey="color"' : "";
  const pattern =
    state.boxPlotPattern === "none"
      ? ""
      : ` pattern="url(#${BOX_PLOT_PATTERN_ID})"`;
  const inside =
    state.boxPlotInsideStrokeWidth > 0
      ? ` insideStrokeWidth={${state.boxPlotInsideStrokeWidth}}`
      : "";
  return `\n  <Bar baseKey="boxQ1" dataKey="boxQ3"${prop(
    "fill",
    state.boxPlotFill
  )}${colorKey} lineCap={${state.boxPlotRadius}}${pattern}${inside} />`;
}

function medianCodegen(state: StudioUrlState): string {
  return `\n  <BarTick valueKey="boxMedian"${prop(
    "stroke",
    state.boxPlotMedianColor,
    BAR_TICK_DEFAULTS.stroke
  )}${prop(
    "strokeWidth",
    state.boxPlotMedianStrokeWidth,
    BAR_TICK_DEFAULTS.strokeWidth
  )}${prop("width", state.boxPlotMedianWidth, BAR_TICK_DEFAULTS.width)}${
    state.boxPlotMedianDashed ? prop("strokeDasharray", BOX_PLOT_DASH) : ""
  } />`;
}

const TOOLTIP_CODE = `
  <ChartTooltip
    rows={(point) => {
      const color = typeof point.color === "string" ? point.color : {{fill}};
      const ms = (value: unknown) => \`\${Math.round(Number(value))} ms\`;
      const outliers = (point.boxOutliers as number[]) ?? [];
      return [
        { color, label: "Max", value: ms(point.boxMax) },
        { color, label: "Q3", value: ms(point.boxQ3) },
        { color, label: "Median", value: ms(point.boxMedian) },
        { color, label: "Q1", value: ms(point.boxQ1) },
        { color, label: "Min", value: ms(point.boxMin) },
        ...(outliers.length > 0
          ? [{ color, label: "Outliers", value: outliers.length }]
          : []),
      ];
    }}{{crosshair}}
  />`;

/** One child element: the import it needs and its JSX (empty when hidden). */
interface CodegenLayer {
  name: string;
  code: string;
}

function boxPlotLayers(state: StudioUrlState): CodegenLayer[] {
  const visible = (layer: string) =>
    isStudioComponentVisible(state, `box-plot.${layer}`);
  const horizontal = state.barOrientation === "horizontal";
  const when = (show: boolean, name: string, code: () => string) => ({
    name,
    code: show ? code() : "",
  });
  return [
    when(
      visible("box") && state.boxPlotPattern !== "none",
      "PatternPreset",
      () =>
        `\n  <PatternPreset id="${BOX_PLOT_PATTERN_ID}" preset="${state.boxPlotPattern}" color=${JSON.stringify(state.boxPlotPatternColor)} scale={1.5} />`
    ),
    when(
      visible("grid"),
      "Grid",
      () => `\n  <Grid${gridPropsCodegen(state)} />`
    ),
    when(visible("whiskers"), "BarWhisker", () => whiskerCodegen(state)),
    when(visible("box"), "Bar", () => boxCodegen(state)),
    when(visible("median"), "BarTick", () => medianCodegen(state)),
    when(
      horizontal && visible("baryaxis"),
      "BarYAxis",
      () => "\n  <BarYAxis />"
    ),
    when(
      !horizontal && visible("yaxis.left"),
      "YAxis",
      () =>
        `\n  <YAxis numTicks={${getLineYAxisNumTicks(state, "left")}} formatLargeNumbers={${getLineYAxisFormatLargeNumbers(state, "left")}} />`
    ),
    when(
      visible("xaxis"),
      "BarXAxis",
      () => `\n  <BarXAxis${barXAxisPropsCodegen(state)} />`
    ),
    when(visible("tooltip"), "ChartTooltip", () =>
      TOOLTIP_CODE.replace(
        "{{fill}}",
        JSON.stringify(state.boxPlotFill)
      ).replace(
        "{{crosshair}}",
        state.barShowCrosshair ? "\n    showCrosshair" : ""
      )
    ),
  ];
}

export function boxPlotCodegen(state: StudioUrlState) {
  const horizontal = state.barOrientation === "horizontal";
  const chartProps = [
    "data={chartData}",
    'xDataKey="endpoint"',
    horizontal ? 'orientation="horizontal"' : "",
    horizontal ? "margin={{ left: 72 }}" : "",
    cssRevealAnimationCodegen(
      state.animationDuration,
      motionSliceFromState(state)
    ),
    `barGap={${state.barGap}}`,
  ]
    .filter(Boolean)
    .join(" ");

  const layers = boxPlotLayers(state).filter((layer) => layer.code);
  const imports = [
    "BarChart",
    ...layers.map((layer) => layer.name),
    "boxPlotData",
  ];
  const children = layers.map((layer) => layer.code).join("");

  return {
    code: `import { ${imports.join(", ")} } from "@bklitui/ui/charts";

<BarChart ${chartProps}>${children}
</BarChart>`,
    data: boxPlotDataSnippet(state),
  };
}
