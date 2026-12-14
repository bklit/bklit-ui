"use client";

import {
  Area,
  AreaChart,
  type AreaDitherOptions,
  ChartTooltip,
  Grid,
  XAxis,
} from "@bklitui/ui/charts";
import { curveMonotoneX } from "d3-shape";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

/** Monthly deployments (millions), Jan 2024 – Dec 2026 (same as the dither demos). */
const deploymentData = Array.from({ length: 36 }, (_, i) => {
  const growth = 6 * 1.11 ** i;
  const wobble = 1 + 0.07 * Math.sin(i * 1.3);
  return {
    date: new Date(2024, i, 1),
    deployments: Math.round(growth * wobble * 10) / 10,
  };
});

/** `cell={2}` → `cell: 2` */
const JSX_VALUE = /=\{(.*)\}$/;

const AREA_MARGIN = { top: 24, right: 24, bottom: 32, left: 24 };

const DEFAULTS = {
  color: "var(--chart-1)",
  dither: true,
  ditherCell: 3,
  ditherGap: 0,
  ditherGamma: 1,
  ditherTint: 0.1,
  ditherRelative: 0.35,
  ditherMatrix: "8",
};

type Values = typeof DEFAULTS;

function ditherOptions(values: Values): AreaDitherOptions {
  return {
    cell: values.ditherCell,
    gap: values.ditherGap,
    gamma: values.ditherGamma,
    tint: values.ditherTint,
    relative: values.ditherRelative,
    matrix: values.ditherMatrix === "4" ? 4 : 8,
  };
}

export function DitherCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full text-foreground">
      <AreaChart data={deploymentData} key={replay} margin={AREA_MARGIN}>
        <Grid horizontal />
        <Area
          curve={curveMonotoneX}
          dataKey="deployments"
          dither={values.dither ? ditherOptions(values) : false}
          fill={values.color}
          stroke={values.color}
        />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

function ditherSnippet(values: Values) {
  const o = ditherOptions(values);
  const fields = [
    prop("cell", o.cell, 3),
    prop("gap", o.gap, 0),
    prop("gamma", o.gamma, 1),
    prop("matrix", o.matrix, 8),
    prop("tint", o.tint, 0.1),
    prop("relative", o.relative, 0.35),
  ]
    .filter(Boolean)
    // prop() gives `cell={2}`; object fields want `cell: 2`.
    .map((attr) => (attr as string).replace(JSX_VALUE, ": $1"));
  let dither: string | null = null;
  if (values.dither) {
    dither = fields.length > 0 ? `dither={{ ${fields.join(", ")} }}` : "dither";
  }
  return snippet(
    ["AreaChart", "Grid", "Area", "XAxis", "ChartTooltip"],
    jsx(
      "AreaChart",
      ["data={data}", "margin={{ top: 24, right: 24, bottom: 32, left: 24 }}"],
      [
        "<Grid horizontal />",
        jsx("Area", [
          "curve={curveMonotoneX}",
          'dataKey="deployments"',
          dither,
          prop("fill", values.color),
          prop("stroke", values.color),
        ]),
        "<XAxis />",
        "<ChartTooltip />",
      ]
    ),
    { extraImports: ['import { curveMonotoneX } from "d3-shape";'] }
  );
}

export function DitherCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={ditherSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}
