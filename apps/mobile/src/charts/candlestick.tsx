import {
  Candlestick,
  CandlestickChart,
  ChartTooltip,
  Grid,
  XAxis,
} from "@bklitui/native/charts";
import { useMemo } from "react";
import { ohlcData } from "../demo/data-candlestick";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage, useChartHaptics } from "../demo/ui";

const price = (v: number) =>
  `$${v.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function CandlestickPage() {
  return (
    <DemoPage
      subtitle="Daily OHLC candles. Drag to scrub; the tooltip lists open, high, low and close."
      title="Candlestick"
    >
      <BasicExample />
      <CustomColorsExample />
      <DenseExample />
    </DemoPage>
  );
}

function BasicExample() {
  const { days, seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => ohlcData(days, seed), [days, seed]);
  return (
    <ChartCard note="Docs: Candlestick chart; follows Range" title="Price">
      <CandlestickChart
        aspectRatio={1.3}
        data={data}
        key={replayKey}
        {...haptics}
      >
        <Grid horizontal />
        <Candlestick fadedOpacity={0.25} />
        <XAxis />
        <ChartTooltip
          formatValue={price}
          indicatorDasharray={indicatorDasharray}
          showDots={false}
        />
      </CandlestickChart>
    </ChartCard>
  );
}

function CustomColorsExample() {
  const { seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => ohlcData(14, seed + 5, 96), [seed]);
  return (
    <ChartCard
      note="positiveFill / negativeFill, candleGap={0.45}"
      title="Custom colours"
    >
      <CandlestickChart
        aspectRatio={1.5}
        candleGap={0.45}
        data={data}
        key={replayKey}
        {...haptics}
      >
        <Grid horizontal />
        <Candlestick negativeFill="#f59e0b" positiveFill="#6366f1" />
        <XAxis />
        <ChartTooltip
          formatValue={price}
          indicatorDasharray={indicatorDasharray}
          showDots={false}
        />
      </CandlestickChart>
    </ChartCard>
  );
}

function DenseExample() {
  const { seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => ohlcData(90, seed + 9, 140), [seed]);
  return (
    <ChartCard note="90 candles, candleWidth={2}" title="Quarter">
      <CandlestickChart
        aspectRatio={1.5}
        candleWidth={2}
        data={data}
        key={replayKey}
        {...haptics}
      >
        <Grid horizontal />
        <Candlestick showHoverFade={false} />
        <XAxis />
        <ChartTooltip
          formatValue={price}
          indicatorDasharray={indicatorDasharray}
          showDots={false}
        />
      </CandlestickChart>
    </ChartCard>
  );
}
