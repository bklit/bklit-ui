"use client";

import {
  Legend,
  LegendItemComponent,
  LegendLabel,
  LegendMarker,
  LegendProgress,
  LegendValue,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const PALETTES: Record<string, readonly string[]> = {
  brand: ["#0ea5e9", "#a855f7", "#f59e0b", "#10b981"],
  chart: [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
  ],
  status: [
    "var(--chart-positive)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-negative)",
  ],
  mono: [
    "var(--foreground)",
    "color-mix(in oklch, var(--foreground) 70%, transparent)",
    "color-mix(in oklch, var(--foreground) 45%, transparent)",
    "color-mix(in oklch, var(--foreground) 25%, transparent)",
  ],
};

const ROWS = [
  { label: "Organic", value: 4250, maxValue: 5000 },
  { label: "Paid", value: 3120, maxValue: 5000 },
  { label: "Email", value: 2100, maxValue: 5000 },
  { label: "Social", value: 1580, maxValue: 5000 },
];

const DEFAULTS = {
  legendLayout: "vertical",
  showTitle: true,
  palette: "brand",
  legendShowMarker: true,
  markerShape: "circle",
  labelSize: "sm",
  legendShowValue: true,
  showPercentage: true,
  legendShowProgress: true,
  progressHeight: "h-1.5",
};

type Values = typeof DEFAULTS;

const TITLE = "Sessions by Channel";

/** Literal class strings so Tailwind generates them. */
const COLUMNS: Record<string, string> = {
  "marker+value": "grid-cols-[auto_1fr_auto]",
  marker: "grid-cols-[auto_1fr]",
  value: "grid-cols-[1fr_auto]",
  "": "grid-cols-1",
};

const LABEL_SIZE: Record<string, string> = {
  xs: "text-xs font-medium",
  sm: "text-sm font-medium",
  base: "text-base font-medium",
};

const MARKER_CLASS: Record<string, string> = {
  circle: "h-2.5 w-2.5",
  square: "h-2.5 w-2.5 rounded-[2px]",
  bar: "h-3.5 w-1 rounded-full",
};

function legendParts(values: Values) {
  const colors = PALETTES[values.palette] ?? [];
  const horizontal = values.legendLayout === "horizontal";
  const columns =
    COLUMNS[
      [values.legendShowMarker && "marker", values.legendShowValue && "value"]
        .filter(Boolean)
        .join("+")
    ];
  return {
    items: ROWS.map((row, i) => ({ ...row, color: colors[i] ?? "" })),
    title: values.showTitle ? TITLE : undefined,
    containerClassName: horizontal ? "flex-row flex-wrap gap-x-6 gap-y-3" : "",
    itemClassName: `grid ${columns} items-center gap-x-3 gap-y-1${horizontal ? " min-w-36 flex-1" : ""}`,
    markerClassName: MARKER_CLASS[values.markerShape],
    labelClassName: LABEL_SIZE[values.labelSize],
  };
}

export function LegendCustomizePreview() {
  const { values } = useCustomize(DEFAULTS);
  const p = legendParts(values);
  return (
    <div
      className={
        values.legendLayout === "horizontal" ? "w-full" : "w-full max-w-sm"
      }
    >
      <Legend className={p.containerClassName} items={p.items} title={p.title}>
        <LegendItemComponent className={p.itemClassName}>
          {values.legendShowMarker ? (
            <LegendMarker className={p.markerClassName} />
          ) : null}
          <LegendLabel className={p.labelClassName} />
          {values.legendShowValue ? (
            <LegendValue showPercentage={values.showPercentage} />
          ) : null}
          {values.legendShowProgress ? (
            <div className="col-span-full">
              <LegendProgress height={values.progressHeight} />
            </div>
          ) : null}
        </LegendItemComponent>
      </Legend>
    </div>
  );
}

function legendSnippet(values: Values) {
  const p = legendParts(values);
  const colors = PALETTES[values.palette] ?? [];
  const data = `const data = [\n${ROWS.map(
    (row, i) =>
      `  { label: "${row.label}", value: ${row.value}, maxValue: ${row.maxValue}, color: "${colors[i]}" },`
  ).join("\n")}\n];`;
  const body = jsx(
    "Legend",
    [
      "items={data}",
      prop("title", p.title),
      prop("className", p.containerClassName, ""),
    ],
    [
      jsx(
        "LegendItemComponent",
        [prop("className", p.itemClassName)],
        [
          values.legendShowMarker &&
            jsx("LegendMarker", [
              prop("className", p.markerClassName, "h-2.5 w-2.5"),
            ]),
          jsx("LegendLabel", [
            prop("className", p.labelClassName, "text-sm font-medium"),
          ]),
          values.legendShowValue &&
            jsx("LegendValue", [prop("showPercentage", values.showPercentage)]),
          values.legendShowProgress &&
            jsx(
              "div",
              ['className="col-span-full"'],
              [
                jsx("LegendProgress", [
                  prop("height", values.progressHeight, "h-1.5"),
                ]),
              ]
            ),
        ]
      ),
    ]
  );
  return `${snippet(
    [
      "Legend",
      "LegendItemComponent",
      values.legendShowMarker && "LegendMarker",
      "LegendLabel",
      values.legendShowValue && "LegendValue",
      values.legendShowProgress && "LegendProgress",
    ],
    `${data}\n\n${body}`
  )}`;
}

export function LegendCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={legendSnippet}
      controls={controls}
      defaults={DEFAULTS}
      replay={false}
    />
  );
}
