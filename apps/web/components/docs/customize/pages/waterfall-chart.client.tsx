"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  Grid,
  waterfallData,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import {
  waterfallPnlRows,
  waterfallTooltipRows,
} from "@/components/charts/waterfall/waterfall-examples";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const formatUsd = (value: number) => usd.format(value);

/** Room for the y-axis labels; the bottom fits the category axis. */
const MARGIN_WITH_AXIS = { top: 8, right: 8, bottom: 40, left: 56 };
const MARGIN_NO_AXIS = { top: 8, right: 8, bottom: 40, left: 8 };

/** `waterfallData`'s own colours, written as the swatch values. */
const COLOR_DEFAULTS = {
  increase: "var(--chart-positive)",
  decrease: "var(--chart-negative)",
  total: "var(--chart-line-primary)",
};

const DEFAULTS = {
  waterfallIncreaseColor: COLOR_DEFAULTS.increase,
  waterfallDecreaseColor: COLOR_DEFAULTS.decrease,
  waterfallTotalColor: COLOR_DEFAULTS.total,
  barRadius: 4,
  barGap: 0.2,
  barShowValue: false,
  barValueLabelPosition: "center",
  gridHorizontal: true,
  showYAxis: true,
  showTooltipDatePill: true,
  barShowCrosshair: false,
  showTooltipDots: true,
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

function colors(values: Values) {
  return {
    increase: values.waterfallIncreaseColor,
    decrease: values.waterfallDecreaseColor,
    total: values.waterfallTotalColor,
  };
}

const dotColor = (point: Record<string, unknown>) =>
  String(point.waterfallColor);

export function WaterfallChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const { increase, decrease, total } = colors(values);
  const data = useMemo(
    () =>
      waterfallData(waterfallPnlRows, {
        colors: { increase, decrease, total },
      }),
    [increase, decrease, total]
  );
  return (
    <div className="w-full">
      <BarChart
        animationDuration={values.animationDuration}
        barGap={values.barGap}
        data={data}
        key={replay}
        margin={values.showYAxis ? MARGIN_WITH_AXIS : MARGIN_NO_AXIS}
        xDataKey="label"
      >
        {values.gridHorizontal ? <Grid horizontal /> : null}
        <Bar
          baseKey="waterfallStart"
          colorKey="waterfallColor"
          dataKey="waterfallEnd"
          lineCap={values.barRadius}
          showValue={values.barShowValue}
          valueLabelPosition={
            values.barValueLabelPosition as "top" | "center" | "bottom"
          }
        />
        {values.showYAxis ? <YAxis formatValue={formatUsd} /> : null}
        <BarXAxis />
        <ChartTooltip
          dotColor={dotColor}
          rows={waterfallTooltipRows}
          showCrosshair={values.barShowCrosshair}
          showDatePill={values.showTooltipDatePill}
          showDots={values.showTooltipDots}
        />
      </BarChart>
    </div>
  );
}

function waterfallSnippet(values: Values) {
  const custom = Object.entries(colors(values)).filter(
    ([kind, color]) =>
      COLOR_DEFAULTS[kind as keyof typeof COLOR_DEFAULTS] !== color
  );
  const dataLine =
    custom.length > 0
      ? `const data = waterfallData(rows, {\n  colors: { ${custom
          .map(([kind, color]) => `${kind}: "${color}"`)
          .join(", ")} },\n});`
      : "const data = waterfallData(rows);";
  const margin = values.showYAxis ? MARGIN_WITH_AXIS : MARGIN_NO_AXIS;
  const body = jsx(
    "BarChart",
    [
      "data={data}",
      'xDataKey="label"',
      `margin={{ top: ${margin.top}, right: ${margin.right}, bottom: ${margin.bottom}, left: ${margin.left} }}`,
      prop("barGap", values.barGap, 0.2),
      prop("animationDuration", values.animationDuration, 1100),
    ],
    [
      values.gridHorizontal && "<Grid horizontal />",
      jsx("Bar", [
        'baseKey="waterfallStart"',
        'colorKey="waterfallColor"',
        'dataKey="waterfallEnd"',
        prop("lineCap", values.barRadius),
        prop("showValue", values.barShowValue, false),
        values.barShowValue
          ? prop("valueLabelPosition", values.barValueLabelPosition, "center")
          : null,
      ]),
      values.showYAxis && "<YAxis formatValue={(v) => `$${v}`} />",
      "<BarXAxis />",
      jsx("ChartTooltip", [
        "dotColor={(p) => String(p.waterfallColor)}",
        prop("showDatePill", values.showTooltipDatePill, true),
        prop("showCrosshair", values.barShowCrosshair, false),
        prop("showDots", values.showTooltipDots, true),
      ]),
    ]
  );
  return snippet(
    [
      "BarChart",
      "waterfallData",
      values.gridHorizontal && "Grid",
      "Bar",
      values.showYAxis && "YAxis",
      "BarXAxis",
      "ChartTooltip",
    ],
    `${dataLine}\n\n${body}`
  );
}

export function WaterfallChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={waterfallSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}
