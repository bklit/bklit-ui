"use client";

import {
  Candlestick,
  CandlestickChart,
  ChartTooltip,
  Grid,
  LinearGradient,
  XAxis,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import { CandlestickTooltipDemo } from "@/components/docs/candlestick-tooltip-demo";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { varyRows } from "@/components/docs/customize/data-variants";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import { Button } from "@/components/ui/button";

const chartData = [
  { date: new Date(2024, 0, 1), open: 100, high: 108, low: 96, close: 104 },
  { date: new Date(2024, 0, 2), open: 104, high: 112, low: 101, close: 109 },
  { date: new Date(2024, 0, 3), open: 109, high: 115, low: 105, close: 108 },
  { date: new Date(2024, 0, 4), open: 108, high: 114, low: 102, close: 110 },
  { date: new Date(2024, 0, 5), open: 110, high: 118, low: 108, close: 115 },
  { date: new Date(2024, 0, 6), open: 115, high: 120, low: 111, close: 113 },
  { date: new Date(2024, 0, 7), open: 113, high: 119, low: 110, close: 117 },
  { date: new Date(2024, 0, 8), open: 117, high: 124, low: 115, close: 121 },
  { date: new Date(2024, 0, 9), open: 121, high: 126, low: 118, close: 120 },
  { date: new Date(2024, 0, 10), open: 120, high: 128, low: 117, close: 125 },
];

const DEFAULT_UP = "url(#candlestick-positive)";
const DEFAULT_DOWN = "url(#candlestick-negative)";

const DEFAULTS = {
  positiveFill: DEFAULT_UP,
  negativeFill: DEFAULT_DOWN,
  candleUseGradient: false,
  candleGap: 0.2,
  candleInsideStrokeWidth: 0,
  candleShowHoverFade: true,
  candleFadedOpacity: 0.25,
  gridHorizontal: false,
  gridVertical: false,
  showTooltipDatePill: true,
  showCrosshair: true,
  candleShowDots: true,
  animationDuration: 1100,
  yDomainTween: true,
  yDomainTweenDuration: 500,
  dataset: 0,
};

type Values = typeof DEFAULTS;

/** Two-stop gradients used when "Gradient fills" is on. */
const GRADIENTS = [
  { id: "candle-up", from: "var(--chart-1)", to: "var(--chart-3)" },
  { id: "candle-down", from: "var(--chart-4)", to: "var(--chart-5)" },
];

function fills(values: Values) {
  return values.candleUseGradient
    ? { positiveFill: "url(#candle-up)", negativeFill: "url(#candle-down)" }
    : { positiveFill: values.positiveFill, negativeFill: values.negativeFill };
}

const MARGIN = { top: 16, right: 16, bottom: 40, left: 16 };

export function CandlestickChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const data = useMemo(
    () => varyRows(chartData, ["open", "high", "low", "close"], values.dataset),
    [values.dataset]
  );
  return (
    <div className="w-full">
      <CandlestickChart
        animationDuration={values.animationDuration}
        candleGap={values.candleGap}
        data={data}
        key={replay}
        margin={MARGIN}
        style={{ height: 320 }}
        yDomainTween={values.yDomainTween}
        yDomainTweenDuration={values.yDomainTweenDuration}
      >
        {values.candleUseGradient
          ? GRADIENTS.map((g) => <LinearGradient key={g.id} {...g} />)
          : null}
        {values.gridHorizontal || values.gridVertical ? (
          <Grid
            horizontal={values.gridHorizontal}
            vertical={values.gridVertical}
          />
        ) : null}
        <Candlestick
          fadedOpacity={values.candleFadedOpacity}
          insideStrokeWidth={values.candleInsideStrokeWidth}
          showHoverFade={values.candleShowHoverFade}
          {...fills(values)}
        />
        <ChartTooltip
          content={CandlestickTooltipDemo}
          showCrosshair={values.showCrosshair}
          showDatePill={values.showTooltipDatePill}
          showDots={values.candleShowDots}
        />
        <XAxis />
      </CandlestickChart>
    </div>
  );
}

function candlestickSnippet(values: Values) {
  const { positiveFill, negativeFill } = fills(values);
  const grid = values.gridHorizontal || values.gridVertical;
  const body = jsx(
    "CandlestickChart",
    [
      "data={data}",
      prop("candleGap", values.candleGap, 0.2),
      prop("animationDuration", values.animationDuration, 1100),
      prop("yDomainTween", values.yDomainTween, true),
      prop("yDomainTweenDuration", values.yDomainTweenDuration, 500),
    ],
    [
      ...(values.candleUseGradient
        ? GRADIENTS.map((g) =>
            jsx("LinearGradient", [
              prop("id", g.id),
              prop("from", g.from),
              prop("to", g.to),
            ])
          )
        : []),
      grid &&
        jsx("Grid", [
          prop("horizontal", values.gridHorizontal),
          prop("vertical", values.gridVertical, false),
        ]),
      jsx("Candlestick", [
        prop("positiveFill", positiveFill, DEFAULT_UP),
        prop("negativeFill", negativeFill, DEFAULT_DOWN),
        prop("insideStrokeWidth", values.candleInsideStrokeWidth, 0),
        prop("showHoverFade", values.candleShowHoverFade, true),
        values.candleShowHoverFade
          ? prop("fadedOpacity", values.candleFadedOpacity, 0.3)
          : null,
      ]),
      jsx("ChartTooltip", [
        prop("showDatePill", values.showTooltipDatePill, true),
        prop("showCrosshair", values.showCrosshair, true),
        prop("showDots", values.candleShowDots, true),
      ]),
      "<XAxis />",
    ]
  );
  return snippet(
    [
      "CandlestickChart",
      values.candleUseGradient && "LinearGradient",
      grid && "Grid",
      "Candlestick",
      "ChartTooltip",
      "XAxis",
    ],
    body
  );
}

export function CandlestickChartCustomizeControls({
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
      code={candlestickSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}
