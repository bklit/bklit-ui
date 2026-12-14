"use client";

import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  type PatternPresetId,
  Weekends,
  XAxis,
} from "@bklitui/ui/charts";
import { curveCatmullRom } from "d3-shape";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type {
  CustomizeControl,
  CustomizeValue,
} from "@/components/docs/customize/types";
import { projectProgressData } from "@/components/docs/date-highlights-demo";

const smooth = curveCatmullRom.alpha(0.5);

/** `Weekends`' own `fillOpacity` default per fill type. */
const OPACITY_DEFAULT: Record<string, number> = { pattern: 0.22, solid: 0.04 };

const SAT_SUN = [6, 0] as const;
const WEEKEND_DAYS: Record<string, readonly number[]> = {
  "sat-sun": [6, 0],
  "fri-sat": [5, 6],
  sun: [0],
};

const DEFAULTS = {
  weekendsDays: "sat-sun",
  weekendsAlign: "auto",
  weekendsFillType: "pattern",
  weekendsColor: "var(--chart-foreground-muted)",
  weekendsOpacity: 0.22,
  weekendsPattern: "diagonal-up",
  weekendsPatternScale: 1.5,
  weekendsPatternStrokeWidth: 1,
};

type Values = typeof DEFAULTS;

function weekendsProps(values: Values) {
  return {
    weekendDays: WEEKEND_DAYS[values.weekendsDays] ?? SAT_SUN,
    align: values.weekendsAlign as "auto" | "centered",
    fillType: values.weekendsFillType as "pattern" | "solid",
    fill: values.weekendsColor,
    fillOpacity: values.weekendsOpacity,
    pattern: values.weekendsPattern as PatternPresetId,
    patternScale: values.weekendsPatternScale,
    patternStrokeWidth: values.weekendsPatternStrokeWidth,
  };
}

export function WeekendsCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={projectProgressData} key={replay}>
        <Grid horizontal />
        <Weekends {...weekendsProps(values)} />
        <Line curve={smooth} dataKey="scope" stroke="var(--chart-4)" />
        <Line curve={smooth} dataKey="started" stroke="var(--chart-2)" />
        <Line curve={smooth} dataKey="completed" stroke="var(--chart-1)" />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function weekendsSnippet(values: Values) {
  const p = weekendsProps(values);
  const pattern = p.fillType === "pattern";
  const weekends = jsx("Weekends", [
    values.weekendsDays === "sat-sun"
      ? null
      : `weekendDays={[${p.weekendDays.join(", ")}]}`,
    prop("align", p.align, "auto"),
    prop("fillType", p.fillType, "pattern"),
    prop("fill", p.fill, "var(--chart-foreground-muted)"),
    prop("fillOpacity", p.fillOpacity, OPACITY_DEFAULT[p.fillType]),
    pattern ? prop("pattern", p.pattern, "diagonal-up") : null,
    pattern ? prop("patternScale", p.patternScale, 1.5) : null,
    pattern ? prop("patternStrokeWidth", p.patternStrokeWidth, 1) : null,
  ]);
  const line = (key: string, color: string) =>
    jsx("Line", [
      "curve={curveCatmullRom.alpha(0.5)}",
      prop("dataKey", key),
      prop("stroke", color),
    ]);
  return snippet(
    ["LineChart", "Grid", "Weekends", "Line", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [
        "<Grid horizontal />",
        weekends,
        line("scope", "var(--chart-4)"),
        line("started", "var(--chart-2)"),
        line("completed", "var(--chart-1)"),
        "<XAxis />",
        "<ChartTooltip />",
      ]
    ),
    {
      extraImports: ['import { curveCatmullRom } from "d3-shape";'],
    }
  );
}

/** Switching fill type moves an untouched opacity to that type's default. */
function onChange(
  key: string,
  value: CustomizeValue,
  set: (key: string, value: CustomizeValue) => void,
  values: Values
) {
  if (
    key === "weekendsFillType" &&
    values.weekendsOpacity === OPACITY_DEFAULT[values.weekendsFillType]
  ) {
    set("weekendsOpacity", OPACITY_DEFAULT[String(value)] ?? 0.22);
  }
  set(key, value);
}

export function WeekendsCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={weekendsSnippet}
      controls={controls}
      defaults={DEFAULTS}
      onChange={onChange}
    />
  );
}
