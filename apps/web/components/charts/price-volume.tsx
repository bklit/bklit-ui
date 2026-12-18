"use client";
import {
  Candlestick,
  ChartTooltip,
  ComposedChart,
  Grid,
  Line,
  SeriesBar,
  XAxis,
  YAxis,
  type YDomainOverride,
} from "@bklitui/ui/charts";
import { curveMonotoneX } from "d3-shape";
import { recipeMarketData } from "@/components/recipes/recipe-data";

const PRICE_MARGIN = { top: 8, right: 52, bottom: 40, left: 8 };

const formatPrice = (value: number) => `$${Math.round(value)}`;

/** Volume in the bottom quarter; the price axis floor drops so candles sit above it. */
const VOLUME_DOMAIN: Record<string, YDomainOverride> = {
  volume: ([, max]) => [0, max * 4],
  right: ([min, max]) => [min - (max - min) * 0.45, max],
};

export function PriceVolume({ className }: { className?: string }) {
  return (
    <ComposedChart
      className={className}
      data={recipeMarketData}
      margin={PRICE_MARGIN}
      maxBarSize={9}
      yDomains={VOLUME_DOMAIN}
    >
      <Grid horizontal />
      <SeriesBar
        dataKey="volume"
        fadedOpacity={0.5}
        fill="color-mix(in oklch, var(--muted-foreground) 35%, transparent)"
        yAxisId="volume"
      />
      <Candlestick widthRatio={0.55} yAxisId="right" />
      <Line
        curve={curveMonotoneX}
        dataKey="average"
        stroke="var(--chart-1)"
        strokeWidth={1.5}
        yAxisId="right"
      />
      <YAxis formatValue={formatPrice} orientation="right" yAxisId="right" />
      <XAxis />
      <ChartTooltip />
    </ComposedChart>
  );
}
