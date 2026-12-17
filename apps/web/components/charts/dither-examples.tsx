"use client";

import {
  DitherPattern,
  type DitherPatternProps,
  RadialAxis,
  RadialBar,
  RadialChart,
  type RadialSeries,
  useRadialChart,
} from "@bklitui/ui/charts";
import {
  usAgeBands,
  usStateAgeData,
} from "@/components/charts/radial/us-state-age-data";

/**
 * Radial `DitherPattern` sized to the radial chart's band. RadialChart draws
 * around (0, 0) but has no polar frame context, so read the radii here.
 */
function RadialDither(
  props: Omit<DitherPatternProps, "kind" | "radius" | "innerRadius">
) {
  const { innerRadius, outerRadius } = useRadialChart();
  return (
    <DitherPattern
      {...props}
      innerRadius={innerRadius}
      kind="radial"
      radius={outerRadius}
    />
  );
}

const RADIAL_DITHER_COLORS = usAgeBands.map(
  (_, i) => `var(--chart-${(i % 5) + 1})`
);

const radialDitherSeries: RadialSeries[] = usAgeBands.map((band, i) => ({
  ...band,
  color: `url(#radial-ex-dither-${i})`,
}));

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const formatPopulation = (value: number) => compact.format(value);

export function RadialDitherExample() {
  return (
    <RadialChart
      angleType="band"
      data={usStateAgeData}
      maxValue="stacked"
      series={radialDitherSeries}
      xDataKey="state"
    >
      <RadialDither
        colors={RADIAL_DITHER_COLORS}
        from={0.2}
        id="radial-ex-dither"
        to={1}
      />
      <RadialBar fadedOpacity={0.3} />
      <RadialAxis
        showCircle={false}
        valueTickFormat={formatPopulation}
        valueTicks={[10_000_000, 20_000_000, 30_000_000, 40_000_000]}
      />
    </RadialChart>
  );
}

export const radialDitherCode = `import { DitherPattern } from "@/components/charts/dither";
import { useRadialChart } from "@/components/charts/radial-chart";

// RadialChart draws around (0, 0): pass its radii to the pattern.
function RadialDither(props) {
  const { innerRadius, outerRadius } = useRadialChart();
  return (
    <DitherPattern
      {...props}
      innerRadius={innerRadius}
      kind="radial"
      radius={outerRadius}
    />
  );
}

const series = [
  { dataKey: "under14", label: "Under 14", color: "url(#radial-dither-0)" },
  { dataKey: "age14to24", label: "14–24", color: "url(#radial-dither-1)" },
  { dataKey: "age25to44", label: "25–44", color: "url(#radial-dither-2)" },
  { dataKey: "age45to64", label: "45–64", color: "url(#radial-dither-3)" },
  { dataKey: "age65plus", label: "65+", color: "url(#radial-dither-4)" },
];

<RadialChart
  angleType="band"
  data={states}
  xDataKey="state"
  series={series}
  maxValue="stacked"
>
  <RadialDither
    colors={["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]}
    from={0.2}
    id="radial-dither"
    to={1}
  />
  <RadialBar fadedOpacity={0.3} />
  <RadialAxis
    showCircle={false}
    valueTicks={[10e6, 20e6, 30e6, 40e6]}
    valueTickFormat={(v) => compact.format(v)}
  />
</RadialChart>`;
