"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  BarXAxis,
  ChartShaderReveal,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  PieChart,
  PieSlice,
  RadarArea,
  RadarAxis,
  RadarChart,
  RadarGrid,
  RadarLabels,
  ShaderReveal,
  type ShaderRevealEffect,
  type ShaderRevealLightProps,
  ShaderStage,
  XAxis,
} from "@bklitui/ui/charts";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** The chart types shader reveal is tested on. */
export type ShaderChartKind =
  | "area"
  | "line"
  | "bar"
  | "pie"
  | "donut"
  | "radar";

export const SHADER_CHART_KINDS: readonly {
  value: ShaderChartKind;
  label: string;
}[] = [
  { value: "area", label: "Area" },
  { value: "line", label: "Line" },
  { value: "bar", label: "Bar" },
  { value: "pie", label: "Pie" },
  { value: "donut", label: "Donut" },
  { value: "radar", label: "Radar" },
];

/** Deterministic 0–1 noise, so server and client render the same data. */
function seeded(seed: number) {
  let n = seed;
  return () => {
    n += 1;
    const v = Math.sin(n * 12.9898 + seed * 78.233) * 43_758.5453;
    return v - Math.floor(v);
  };
}

export const SHADER_DEMO_SERIES = (() => {
  const rand = seeded(7);
  const start = Date.UTC(2026, 0, 5);
  let desktop = 120;
  let mobile = 70;
  return Array.from({ length: 36 }, (_, i) => {
    desktop = Math.max(30, desktop + (rand() - 0.42) * 22);
    mobile = Math.max(15, mobile + (rand() - 0.45) * 16);
    return {
      date: new Date(start + i * 7 * 86_400_000),
      desktop: Math.round(desktop),
      mobile: Math.round(mobile),
    };
  });
})();

const bars = (() => {
  const rand = seeded(108);
  return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"].map(
    (month) => ({
      month,
      desktop: Math.round(60 + rand() * 140),
      mobile: Math.round(30 + rand() * 110),
    })
  );
})();

const pie = [
  { label: "Direct", value: 38 },
  { label: "Search", value: 27 },
  { label: "Social", value: 17 },
  { label: "Email", value: 11 },
  { label: "Referral", value: 7 },
];

const radarMetrics = [
  { key: "speed", label: "Speed" },
  { key: "power", label: "Power" },
  { key: "range", label: "Range" },
  { key: "comfort", label: "Comfort" },
  { key: "safety", label: "Safety" },
  { key: "value", label: "Value" },
];

const radar = [
  {
    label: "Model A",
    values: {
      speed: 82,
      power: 64,
      range: 48,
      comfort: 76,
      safety: 88,
      value: 58,
    },
  },
  {
    label: "Model B",
    values: {
      speed: 54,
      power: 86,
      range: 78,
      comfort: 52,
      safety: 62,
      value: 80,
    },
  },
];

/**
 * Per-effect demo settings, applied wherever an effect is shown (docs
 * Customize panel, /effects cards). Electric: a restrained ember — the
 * global `intensity` default stays 1, so it lives here, not in the library.
 * (`bloom` 0.65 is electric's library default.)
 */
export const SHADER_EFFECT_PRESETS: Partial<
  Record<
    ShaderRevealEffect,
    Pick<ShaderRevealLightProps, "palette" | "intensity" | "fx">
  >
> = {
  electric: { palette: "ember", intensity: 0.45 },
};

/**
 * Additive light on dark surfaces, plain alpha on light ones (additive light
 * on white is invisible). Decided after mount so SSR and hydration agree.
 */
export function useShaderRevealBlend(): "plus-lighter" | "normal" {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && resolvedTheme === "light" ? "normal" : "plus-lighter";
}

/** Same policy as the components' `mode="auto"`: capture only for glitch. */
function wantsCapture(light: ShaderRevealLightProps) {
  if (light.capture === false || light.mode === "overlay") {
    return false;
  }
  if (light.mode === "capture") {
    return true;
  }
  return light.effect === "glitch" && (light.distort ?? 1) > 0;
}

/** Donut hole in px (PieChart takes px), sized to the preview width. */
function donutInner(kind: ShaderChartKind, compact: boolean) {
  if (kind !== "donut") {
    return 0;
  }
  return compact ? 62 : 86;
}

function renderChart(
  kind: ShaderChartKind,
  light: ShaderRevealLightProps,
  compact: boolean
) {
  const aspectRatio = compact ? "16 / 10" : "2 / 1";
  const polarWidth = compact ? "max-w-[240px]" : "max-w-[320px]";
  switch (kind) {
    case "line":
      return (
        <LineChart
          aspectRatio={aspectRatio}
          className="w-full"
          data={SHADER_DEMO_SERIES}
        >
          <Grid horizontal />
          <Line dataKey="desktop" />
          <Line dataKey="mobile" stroke="var(--chart-line-secondary)" />
          <XAxis />
          <ChartTooltip />
          <ChartShaderReveal {...light} fill={false} />
        </LineChart>
      );
    case "bar":
      return (
        <BarChart
          aspectRatio={aspectRatio}
          className="w-full"
          data={bars}
          xDataKey="month"
        >
          <Grid horizontal />
          <Bar dataKey="desktop" />
          <Bar dataKey="mobile" fill="var(--chart-line-secondary)" />
          <BarXAxis />
          <ChartTooltip />
          <ShaderReveal {...light} />
        </BarChart>
      );
    case "pie":
    case "donut":
      return (
        <div className={cn("mx-auto w-full", polarWidth)}>
          <PieChart data={pie} innerRadius={donutInner(kind, compact)}>
            {pie.map((item, index) => (
              <PieSlice index={index} key={item.label} />
            ))}
            <ShaderReveal {...light} />
          </PieChart>
        </div>
      );
    case "radar":
      return (
        <div className={cn("mx-auto w-full", polarWidth)}>
          <RadarChart data={radar} margin={36} metrics={radarMetrics}>
            <RadarGrid />
            <RadarAxis />
            <RadarLabels fontSize={10} offset={14} />
            {radar.map((item, index) => (
              <RadarArea index={index} key={item.label} />
            ))}
            <ShaderReveal {...light} />
          </RadarChart>
        </div>
      );
    default:
      return (
        <AreaChart
          aspectRatio={aspectRatio}
          className="w-full"
          data={SHADER_DEMO_SERIES}
        >
          <Grid horizontal />
          <Area dataKey="desktop" fadeBottom={100} fillOpacity={0.18} />
          <XAxis />
          <ChartTooltip />
          <ChartShaderReveal {...light} />
        </AreaChart>
      );
  }
}

/**
 * A sample chart of `kind` with a shader reveal. Change `replayKey` to run
 * the reveal again. Wrapped in a `ShaderStage` only when the effect needs
 * capture (glitch), as the components recommend.
 */
export function ShaderRevealChart({
  kind,
  light,
  replayKey = 0,
  compact = false,
}: {
  kind: ShaderChartKind;
  light: ShaderRevealLightProps;
  replayKey?: number | string;
  compact?: boolean;
}) {
  const blend = useShaderRevealBlend();
  const props: ShaderRevealLightProps = { blend, ...light };
  const capture = wantsCapture(props);
  return (
    <ShaderStage
      className="w-full"
      disabled={!capture}
      key={`${kind}-${replayKey}-${capture}`}
    >
      {renderChart(kind, props, compact)}
    </ShaderStage>
  );
}
