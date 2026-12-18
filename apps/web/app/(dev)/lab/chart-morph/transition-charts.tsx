import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  ParticleLine,
  Scatter,
  ScatterChart,
  ShaderReveal,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { traffic } from "@/components/design/hero-charts";
import { PARTICLE_LINE_TONES } from "@/components/docs/particle-line-demo";
import { useShaderRevealBlend } from "@/components/effects/shader-reveal-chart";
import { ShowcasePieChart } from "@/components/home-components";
import { homeTooltipPanelStyle } from "@/lib/home-tooltip-style";
import {
  formatLoc,
  formatPrMonth,
  PrLocTooltip,
  prLocData,
  prLocSeries,
} from "@/lib/scatter-pr-demo-data";

interface SceneProps {
  animate: boolean;
  compact: boolean;
  webgl: boolean;
}

export function ParticleLines({ animate, compact, webgl }: SceneProps) {
  const { primary, secondary } = PARTICLE_LINE_TONES.assemble;
  const particles = animate && webgl;
  return (
    <LineChart
      animationDuration={animate ? 1400 : 0}
      aspectRatio="auto"
      className="size-full"
      data={traffic}
      margin={{ top: 32, right: 24, bottom: 36, left: 24 }}
    >
      {particles ? (
        <ParticleLine
          colors={secondary.colors}
          dataKey="mobile"
          density={3}
          effect="assemble"
          spread={110}
          stroke={secondary.stroke}
          strokeWidth={1.5}
        />
      ) : (
        <Line
          animate={animate}
          dataKey="mobile"
          stroke="var(--chart-2)"
          strokeWidth={1.5}
        />
      )}
      {particles ? (
        <ParticleLine
          colors={primary.colors}
          dataKey="desktop"
          effect="assemble"
          stroke={primary.stroke}
        />
      ) : (
        <Line animate={animate} dataKey="desktop" stroke="var(--chart-1)" />
      )}
      <XAxis numTicks={compact ? 4 : 8} />
      <ChartTooltip panelStyle={homeTooltipPanelStyle} />
    </LineChart>
  );
}

export function AuroraDonut({ animate, compact, webgl }: SceneProps) {
  const blend = useShaderRevealBlend();
  return (
    <ShowcasePieChart animate={animate} compact={compact}>
      {animate && webgl && (
        <ShaderReveal blend={blend} effect="aurora" palette="aurora" />
      )}
    </ShowcasePieChart>
  );
}

export function JitterScatter({ animate, compact }: SceneProps) {
  return (
    <ScatterChart
      animationDuration={animate ? 1100 : 0}
      aspectRatio="auto"
      className="size-full"
      data={prLocData}
      formatXLabel={formatPrMonth}
      jitter={{ x: 0.6 }}
      margin={{ top: 24, right: 18, bottom: 36, left: 42 }}
    >
      <Grid
        highlightRowStrokeDasharray="4,4"
        highlightRowValues={[500]}
        horizontal
      />
      <Scatter
        animate={animate}
        dataKey="fastlane"
        fill={prLocSeries.fastlane.color}
        radius={compact ? 2 : 3}
      />
      <Scatter
        animate={animate}
        dataKey="human"
        fill={prLocSeries.human.color}
        radius={compact ? 2 : 3}
      />
      <YAxis formatValue={formatLoc} />
      <XAxis numTicks={compact ? 6 : 12} />
      <ChartTooltip content={({ point }) => <PrLocTooltip point={point} />} />
    </ScatterChart>
  );
}
