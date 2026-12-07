import type { WaterfallKind } from "@bklitui/ui/charts";
import { motionSliceFromState } from "./chart-animation";
import {
  barValueLabelCodegen,
  barXAxisPropsCodegen,
  gridPropsCodegen,
} from "./codegen-helpers";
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

export interface WaterfallStudioRow extends Record<string, unknown> {
  label: string;
  amount?: number;
  total?: boolean;
}

/** One month of a P&L: an opening total, changes, a subtotal and a closing total. */
export const WATERFALL_STUDIO_ROWS: readonly WaterfallStudioRow[] = [
  { label: "Revenue", amount: 420, total: true },
  { label: "Services", amount: 130 },
  { label: "COGS", amount: -180 },
  { label: "Gross profit", total: true },
  { label: "Payroll", amount: -140 },
  { label: "Marketing", amount: -60 },
  { label: "Tax", amount: -35 },
  { label: "Net", total: true },
];

/** Scramble multiplier per row (`1` for the committed demo data). */
function scrambleFactor(index: number, seed: number): number {
  if (seed === 0) {
    return 1;
  }
  return 0.6 + (((index + seed * 13) * 17) % 80) / 100;
}

/** Demo rows, scaled per row when the scramble button bumps `seed`. */
export function getWaterfallStudioRows(seed = 0): WaterfallStudioRow[] {
  return WATERFALL_STUDIO_ROWS.map((row, index) =>
    row.amount === undefined
      ? { ...row }
      : {
          ...row,
          amount: Math.round(row.amount * scrambleFactor(index, seed)),
        }
  );
}

/* ---- Colours ------------------------------------------------------------- */

/** Studio defaults (match `WATERFALL_COLORS` without their fallbacks). */
export const WATERFALL_STUDIO_DEFAULT_COLORS: Record<WaterfallKind, string> = {
  increase: "var(--chart-positive)",
  decrease: "var(--chart-negative)",
  total: "var(--chart-line-primary)",
};

const COLOR_STATE_KEYS = {
  increase: "waterfallIncreaseColor",
  decrease: "waterfallDecreaseColor",
  total: "waterfallTotalColor",
} as const satisfies Record<WaterfallKind, keyof StudioUrlState>;

const WATERFALL_KINDS: readonly WaterfallKind[] = [
  "increase",
  "decrease",
  "total",
];

/** Colours changed from the defaults — passed to `waterfallData({ colors })`. */
export function waterfallColorOverrides(
  state: Pick<StudioUrlState, (typeof COLOR_STATE_KEYS)[WaterfallKind]>
): Partial<Record<WaterfallKind, string>> {
  const overrides: Partial<Record<WaterfallKind, string>> = {};
  for (const kind of WATERFALL_KINDS) {
    const value = state[COLOR_STATE_KEYS[kind]];
    if (value && value !== WATERFALL_STUDIO_DEFAULT_COLORS[kind]) {
      overrides[kind] = value;
    }
  }
  return overrides;
}

/* ---- Tooltip ------------------------------------------------------------- */

/** One tooltip row: the running total for totals, the signed change otherwise. */
export function waterfallTooltipRows(point: Record<string, unknown>) {
  const total = point.waterfallKind === "total";
  const change = Number(point.waterfallEnd) - Number(point.waterfallStart);
  return [
    {
      color: String(point.waterfallColor),
      label: total ? "Total" : "Change",
      value: total
        ? Number(point.waterfallEnd)
        : `${change > 0 ? "+" : ""}${change}`,
    },
  ];
}

/* ---- Controls ------------------------------------------------------------ */

/** WaterfallChart root (layer "BarChart"). */
export const waterfallChartControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Layout",
    [
      {
        type: "number",
        key: "barGap",
        label: "Gap",
        min: 0,
        max: 0.6,
        step: 0.05,
      },
    ],
    true
  ),
];

/** The `<Bar>` layer: colours per kind, cap and value labels. */
export const waterfallBarsControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Colors",
    [
      { type: "color", key: "waterfallIncreaseColor", label: "Increase" },
      { type: "color", key: "waterfallDecreaseColor", label: "Decrease" },
      { type: "color", key: "waterfallTotalColor", label: "Total" },
    ],
    true
  ),
  barCollapsibleGroup("Shape", [
    { type: "lineCap", key: "barLineCap", label: "Line cap" },
  ]),
  barCollapsibleGroup("Value labels", [
    { type: "boolean", key: "barShowValue", label: "Show values" },
    {
      type: "select",
      key: "barValueLabelPosition",
      label: "Position",
      options: [
        { value: "top", label: "Top" },
        { value: "center", label: "Center" },
        { value: "bottom", label: "Bottom" },
      ],
      visibleWhen: { key: "barShowValue", truthy: true },
    },
    {
      type: "color",
      key: "barValueLabelColor",
      label: "Text color",
      visibleWhen: { key: "barShowValue", truthy: true },
    },
  ]),
];

/* ---- Codegen ------------------------------------------------------------- */

function waterfallDataSnippet(state: StudioUrlState): string {
  const rows = WATERFALL_STUDIO_ROWS.map((row) => {
    const parts = [`label: ${JSON.stringify(row.label)}`];
    if (row.amount !== undefined) {
      parts.push(`amount: ${row.amount}`);
    }
    if (row.total) {
      parts.push("total: true");
    }
    return `  { ${parts.join(", ")} },`;
  });
  const overrides = waterfallColorOverrides(state);
  const colorEntries = Object.entries(overrides).map(
    ([kind, color]) => `${kind}: ${JSON.stringify(color)}`
  );
  const options = [
    'valueKey: "amount"',
    colorEntries.length > 0 ? `colors: { ${colorEntries.join(", ")} }` : "",
  ]
    .filter(Boolean)
    .join(", ");
  return `const rows = [
${rows.join("\n")}
];

const chartData = waterfallData(rows, { ${options} });`;
}

function yAxisCodegen(state: StudioUrlState): string {
  return `\n  <YAxis numTicks={${getLineYAxisNumTicks(state, "left")}} formatLargeNumbers={${getLineYAxisFormatLargeNumbers(state, "left")}} />`;
}

const TOOLTIP_CODE = `
  <ChartTooltip
    dotColor={(point) => String(point.waterfallColor)}
    rows={(point) => {
      const total = point.waterfallKind === "total";
      const change = Number(point.waterfallEnd) - Number(point.waterfallStart);
      return [
        {
          color: String(point.waterfallColor),
          label: total ? "Total" : "Change",
          value: total ? Number(point.waterfallEnd) : \`\${change > 0 ? "+" : ""}\${change}\`,
        },
      ];
    }}{{crosshair}}
  />`;

export function waterfallCodegen(state: StudioUrlState) {
  const visible = (layer: string) =>
    isStudioComponentVisible(state, `waterfall.${layer}`);

  const chartProps = [
    "data={chartData}",
    'xDataKey="label"',
    cssRevealAnimationCodegen(
      state.animationDuration,
      motionSliceFromState(state)
    ),
    `barGap={${state.barGap}}`,
  ].join(" ");

  const imports = [
    "BarChart",
    visible("grid") ? "Grid" : "",
    visible("bars") ? "Bar" : "",
    visible("xaxis") ? "BarXAxis" : "",
    visible("yaxis.left") ? "YAxis" : "",
    visible("tooltip") ? "ChartTooltip" : "",
    "waterfallData",
  ].filter(Boolean);

  const children = [
    visible("grid")
      ? `\n  <Grid${gridPropsCodegen(state)} highlightRowValues={[0]} />`
      : "",
    visible("bars")
      ? `\n  <Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" lineCap="${state.barLineCap}"${barValueLabelCodegen(state)} />`
      : "",
    visible("xaxis") ? `\n  <BarXAxis${barXAxisPropsCodegen(state)} />` : "",
    visible("yaxis.left") ? yAxisCodegen(state) : "",
    visible("tooltip")
      ? TOOLTIP_CODE.replace(
          "{{crosshair}}",
          state.barShowCrosshair ? "\n    showCrosshair" : ""
        )
      : "",
  ].join("");

  return {
    code: `import { ${imports.join(", ")} } from "@bklitui/ui/charts";

<BarChart ${chartProps}>${children}
</BarChart>`,
    data: waterfallDataSnippet(state),
  };
}
