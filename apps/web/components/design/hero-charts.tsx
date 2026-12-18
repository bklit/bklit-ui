"use client";

import {
  Area,
  AreaChart,
  Background,
  BarChart,
  BarSquares,
  Candlestick,
  CandlestickChart,
  ChartTooltip,
  Grid,
} from "@bklitui/ui/charts";
import { curveNatural } from "d3-shape";
import { MotionConfig } from "motion/react";
import { homeTooltipPanelStyle } from "@/lib/home-tooltip-style";

export const traffic = (
  [
    [28, 16],
    [34, 19],
    [32, 18],
    [42, 24],
    [45, 31],
    [39, 30],
    [41, 34],
    [58, 36],
    [63, 43],
    [52, 37],
    [49, 30],
    [54, 32],
    [48, 24],
    [40, 27],
    [46, 22],
    [61, 34],
    [66, 47],
    [82, 52],
    [78, 49],
    [65, 39],
    [68, 43],
    [62, 40],
    [69, 45],
    [87, 50],
    [91, 64],
    [84, 59],
    [88, 60],
    [96, 67],
    [86, 52],
    [89, 58],
  ] as const
).map(([desktop, mobile], i) => ({
  date: new Date(2026, 3, i + 1),
  desktop: desktop * 100,
  mobile: mobile * 100,
}));

function price(day: number) {
  return (
    128 +
    day * 0.47 +
    6 * Math.sin(day / 4) +
    3 * Math.sin(day / 1.8) +
    2 * Math.cos(day * 2.4)
  );
}

// Above 60 dates ChartTooltip uses discrete (non-spring) crosshair positioning.
const candles = Array.from({ length: 72 }, (_, i) => {
  const open = price(i);
  const close = price(i + 1);
  return {
    date: new Date(2026, 0, i + 1),
    open,
    close,
    high: Math.max(open, close) + 2 + Math.sin(i),
    low: Math.min(open, close) - 2 - Math.cos(i),
  };
});

const requests = Array.from({ length: 40 }, (_, i) => ({
  name: `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`,
  requests: Math.round(
    640 +
      220 * Math.sin(i / 2.3) +
      130 * Math.cos(i * 1.7) +
      150 * Math.sin(i / 4)
  ),
}));

const frame = {
  aspectRatio: "auto",
  className: "size-full",
  margin: { top: 12, bottom: 34, left: 6, right: 6 },
};

export function StandardChart({ animate }: { animate: boolean }) {
  return (
    <AreaChart {...frame} animationDuration={animate ? 640 : 0} data={traffic}>
      <Background pattern="dots" />
      <Area
        animate={animate}
        curve={curveNatural}
        dataKey="desktop"
        fadeEdges
        fill="var(--chart-1)"
        fillOpacity={0.5}
        strokeWidth={2.5}
      />
      <Area
        animate={animate}
        curve={curveNatural}
        dataKey="mobile"
        fadeEdges
        fill="var(--chart-2)"
        fillOpacity={0.45}
        strokeWidth={2.5}
      />
      <ChartTooltip panelStyle={homeTooltipPanelStyle} />
    </AreaChart>
  );
}

export function FinancialChart({ animate }: { animate: boolean }) {
  return (
    <MotionConfig reducedMotion="always">
      <CandlestickChart
        {...frame}
        animationDuration={animate ? 480 : 0}
        data={candles}
      >
        <Grid horizontal vertical />
        <Candlestick
          animate={animate}
          negativeFill="var(--chart-negative)"
          positiveFill="var(--chart-positive)"
        />
        <ChartTooltip
          animateSize={false}
          damping={0}
          datePillAnimation="static"
          exit={false}
          panelStyle={homeTooltipPanelStyle}
          rows={(point) =>
            ["Open", "High", "Low", "Close"].map((label) => ({
              label,
              color:
                Number(point.close) >= Number(point.open)
                  ? "var(--chart-positive)"
                  : "var(--chart-negative)",
              value: `$${Number(point[label.toLowerCase()]).toFixed(2)}`,
            }))
          }
          showDots={false}
        />
      </CandlestickChart>
    </MotionConfig>
  );
}

export function TechChart({ animate }: { animate: boolean }) {
  return (
    <BarChart
      {...frame}
      animationDuration={animate ? 480 : 0}
      barGap={0.2}
      data={requests}
      squareSnap={{ squareGap: 2 }}
    >
      <BarSquares
        animate={animate}
        dataKey="requests"
        fill="var(--chart-1)"
        gradientStops={[
          { offset: 0, color: "var(--chart-3)" },
          { offset: 58, color: "var(--chart-1)" },
          {
            offset: 100,
            color: "color-mix(in oklch, var(--chart-1) 42%, var(--background))",
          },
        ]}
        squareGap={2}
        squareRadius={0.15}
        useGradient
      />
      <ChartTooltip dotVariant="ring" panelStyle={homeTooltipPanelStyle} />
    </BarChart>
  );
}
