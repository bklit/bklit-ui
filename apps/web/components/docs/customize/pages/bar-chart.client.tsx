"use client";

import {
  Bar,
  BarChart,
  BarLollipop,
  BarSquares,
  BarXAxis,
  BarYAxis,
  ChartTooltip,
  Grid,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { varyRows } from "@/components/docs/customize/data-variants";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import { Button } from "@/components/ui/button";

const chartData = [
  { month: "Jan", revenue: 12_000, profit: 4500 },
  { month: "Feb", revenue: 15_500, profit: 5200 },
  { month: "Mar", revenue: 11_000, profit: 3800 },
  { month: "Apr", revenue: 18_500, profit: 7100 },
  { month: "May", revenue: 16_800, profit: 5400 },
  { month: "Jun", revenue: 21_200, profit: 8800 },
];

const SECONDARY = "var(--chart-line-secondary)";

const DEFAULTS = {
  barVariant: "classic",
  fill: "var(--chart-line-primary)",
  barOrientation: "vertical",
  barSeriesMode: "grouped",
  barLineCap: "round",
  barSquareGap: 3,
  barLollipopRadius: 6,
  barLollipopDashed: true,
  barGap: 0.2,
  barFadedOpacity: 0.3,
  barShowValue: false,
  gridHorizontal: true,
  barShowCrosshair: false,
  showTooltipDatePill: true,
  animationDuration: 1100,
  yDomainTween: true,
  yDomainTweenDuration: 500,
  dataset: 0,
};

type Values = typeof DEFAULTS;

/** Squares and lollipops only draw vertical, side-by-side bars. */
function layout(values: Values) {
  const classic = values.barVariant === "classic";
  return {
    classic,
    horizontal: classic && values.barOrientation === "horizontal",
    stacked: classic && values.barSeriesMode === "stacked",
  };
}

function series(values: Values) {
  return [
    { dataKey: "revenue", fill: values.fill },
    { dataKey: "profit", fill: SECONDARY },
  ];
}

export function BarChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const data = useMemo(
    () => varyRows(chartData, ["revenue", "profit"], values.dataset),
    [values.dataset]
  );
  const { horizontal, stacked } = layout(values);
  const squares = values.barVariant === "squares";
  const lollipop = values.barVariant === "lollipop";
  return (
    <div className="w-full">
      <BarChart
        animationDuration={values.animationDuration}
        barGap={values.barGap}
        data={data}
        key={replay}
        orientation={horizontal ? "horizontal" : "vertical"}
        squareSnap={
          squares ? { squareGap: values.barSquareGap, groupGap: 4 } : undefined
        }
        stacked={stacked}
        xDataKey="month"
        yDomainTween={values.yDomainTween}
        yDomainTweenDuration={values.yDomainTweenDuration}
      >
        {values.gridHorizontal ? <Grid horizontal /> : null}
        {series(values).map(({ dataKey, fill }) => {
          if (squares) {
            return (
              <BarSquares
                dataKey={dataKey}
                fadedOpacity={values.barFadedOpacity}
                fill={fill}
                key={dataKey}
                squareGap={values.barSquareGap}
              />
            );
          }
          if (lollipop) {
            return (
              <BarLollipop
                dataKey={dataKey}
                fadedOpacity={values.barFadedOpacity}
                fill={fill}
                key={dataKey}
                radius={values.barLollipopRadius}
                stemDasharray={values.barLollipopDashed ? "4,4" : ""}
              />
            );
          }
          return (
            <Bar
              dataKey={dataKey}
              fadedOpacity={values.barFadedOpacity}
              fill={fill}
              key={dataKey}
              lineCap={values.barLineCap as "round" | "butt"}
              showValue={values.barShowValue}
            />
          );
        })}
        {horizontal ? <BarYAxis /> : null}
        <BarXAxis />
        <ChartTooltip
          showCrosshair={values.barShowCrosshair}
          showDatePill={values.showTooltipDatePill}
          showDots={lollipop ? false : undefined}
        />
      </BarChart>
    </div>
  );
}

function barSeriesSnippet(values: Values, dataKey: string, fill: string) {
  const common = [prop("dataKey", dataKey), prop("fill", fill)];
  if (values.barVariant === "squares") {
    return jsx("BarSquares", [
      ...common,
      prop("squareGap", values.barSquareGap, 3),
      prop("fadedOpacity", values.barFadedOpacity, 0.3),
    ]);
  }
  if (values.barVariant === "lollipop") {
    return jsx("BarLollipop", [
      ...common,
      prop("radius", values.barLollipopRadius, 6),
      values.barLollipopDashed ? null : 'stemDasharray=""',
      prop("fadedOpacity", values.barFadedOpacity, 1),
    ]);
  }
  return jsx("Bar", [
    ...common,
    prop("lineCap", values.barLineCap, "round"),
    prop("fadedOpacity", values.barFadedOpacity, 0.3),
    prop("showValue", values.barShowValue, false),
  ]);
}

function barChartSnippet(values: Values) {
  const { horizontal, stacked } = layout(values);
  const squares = values.barVariant === "squares";
  const lollipop = values.barVariant === "lollipop";
  const seriesTag = {
    classic: "Bar",
    squares: "BarSquares",
    lollipop: "BarLollipop",
  }[values.barVariant];
  const body = jsx(
    "BarChart",
    [
      "data={data}",
      'xDataKey="month"',
      horizontal ? 'orientation="horizontal"' : null,
      prop("stacked", stacked, false),
      prop("barGap", values.barGap, 0.2),
      squares
        ? `squareSnap={{ squareGap: ${values.barSquareGap}, groupGap: 4 }}`
        : null,
      prop("animationDuration", values.animationDuration, 1100),
      prop("yDomainTween", values.yDomainTween, true),
      prop("yDomainTweenDuration", values.yDomainTweenDuration, 500),
    ],
    [
      values.gridHorizontal && "<Grid horizontal />",
      ...series(values).map(({ dataKey, fill }) =>
        barSeriesSnippet(values, dataKey, fill)
      ),
      horizontal && "<BarYAxis />",
      "<BarXAxis />",
      jsx("ChartTooltip", [
        prop("showCrosshair", values.barShowCrosshair, false),
        prop("showDatePill", values.showTooltipDatePill, true),
        lollipop ? "showDots={false}" : null,
      ]),
    ]
  );
  return snippet(
    [
      "BarChart",
      values.gridHorizontal && "Grid",
      seriesTag,
      horizontal && "BarYAxis",
      "BarXAxis",
      "ChartTooltip",
    ],
    body
  );
}

export function BarChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      actions={({ set, values: current }) => (
        <Button
          onClick={() => set("dataset", current.dataset + 1)}
          size="xs"
          variant="outline"
        >
          New data
        </Button>
      )}
      code={barChartSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}
