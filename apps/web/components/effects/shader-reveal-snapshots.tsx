"use client";

import {
  Area,
  AreaChart,
  ChartShaderReveal,
  type ChartShaderRevealProps,
  Grid,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";
import {
  SHADER_DEMO_SERIES,
  useShaderRevealBlend,
} from "@/components/effects/shader-reveal-chart";
import { SHADER_EFFECT_PRESETS } from "@/components/effects/shader-reveal-options";

/**
 * Small, non-interactive shader reveal charts: the docs sidebar preview card
 * (reveal plays on open) and the OG cards (`still`: one frozen, lit frame,
 * since the capture runs with reduced motion and screenshots a single frame).
 */

type Light = Omit<ChartShaderRevealProps, "fill">;

function TwoLines({ light }: { light: Light }) {
  return (
    <LineChart aspectRatio="2 / 1" className="w-full" data={SHADER_DEMO_SERIES}>
      <Grid horizontal />
      <Line dataKey="desktop" />
      <Line dataKey="mobile" stroke="var(--chart-line-secondary)" />
      <XAxis />
      <ChartShaderReveal hover={false} {...light} fill={false} />
    </LineChart>
  );
}

function FilledArea({ light }: { light: Light }) {
  return (
    <AreaChart aspectRatio="2 / 1" className="w-full" data={SHADER_DEMO_SERIES}>
      <Grid horizontal />
      <Area dataKey="desktop" fadeBottom={100} fillOpacity={0.18} />
      <XAxis />
      <ChartShaderReveal hover={false} {...light} />
    </AreaChart>
  );
}

/**
 * Docs sidebar card: two lines, aurora in each series' colour, played each
 * time the card opens. Drawn at card size (no axis, tight margins) rather
 * than scaled down: the light is placed from the chart's measured position.
 */
export function ShaderRevealSidebarPreview() {
  const blend = useShaderRevealBlend();
  return (
    <LineChart
      aspectRatio="16 / 10"
      className="w-full"
      data={SHADER_DEMO_SERIES}
      margin={{ top: 16, right: 12, bottom: 16, left: 12 }}
    >
      <Grid horizontal />
      <Line dataKey="desktop" />
      <Line dataKey="mobile" stroke="var(--chart-line-secondary)" />
      <ChartShaderReveal
        blend={blend}
        effect="aurora"
        fill={false}
        hover={false}
        palette="series"
      />
    </LineChart>
  );
}

/** OG: the featured tile, two lines lit in their own colours. */
export function ShaderRevealOgLines() {
  return (
    <TwoLines light={{ effect: "aurora", palette: "series", still: true }} />
  );
}

export function ShaderRevealOgArea() {
  return (
    <FilledArea light={{ effect: "aurora", palette: "siri", still: true }} />
  );
}

export function ShaderRevealOgStrings() {
  return (
    <TwoLines light={{ effect: "strings", palette: "aurora", still: true }} />
  );
}

export function ShaderRevealOgElectric() {
  return (
    <TwoLines
      light={{
        effect: "electric",
        ...SHADER_EFFECT_PRESETS.electric,
        still: 0.8,
      }}
    />
  );
}

export function ShaderRevealOgMatrix() {
  return (
    <FilledArea light={{ effect: "matrix", palette: "aurora", still: true }} />
  );
}
