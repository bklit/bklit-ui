"use client";

import {
  printViolinChart,
  printViolinData,
  printViolinFormat,
  printViolinRows,
  VIOLIN_DEFAULTS,
  type ViolinChartOptions,
  ViolinDemoChart,
  type ViolinLayout,
  violinChartSpec,
  violinImports,
  violinLayoutMarks,
} from "@bklitui/studio/violin";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { snippet } from "@/components/docs/customize/snippet";
import type {
  CustomizeControl,
  CustomizeValues,
} from "@/components/docs/customize/types";
import { Button } from "@/components/ui/button";

const DEFAULTS = {
  ...VIOLIN_DEFAULTS,
  violinFill: "var(--chart-line-primary)",
  barOrientation: "vertical",
  violinShowBox: true,
  violinShowPoints: false,
  violinShowGrid: true,
  animationDuration: 1100,
  seed: 0,
} satisfies CustomizeValues;

type Values = typeof DEFAULTS;

const optionsOf = ({
  barOrientation,
  violinShowBox,
  violinShowPoints,
  violinShowGrid,
  ...values
}: Values): Partial<ViolinChartOptions> => ({
  ...values,
  orientation: barOrientation as ViolinChartOptions["orientation"],
  box: violinShowBox,
  points: violinShowPoints,
  grid: violinShowGrid,
});

export function ViolinChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <ViolinDemoChart
        aspectRatio="auto"
        className="h-[360px] sm:h-[400px]"
        key={replay}
        options={optionsOf(values)}
      />
    </div>
  );
}

function violinSnippet(values: Values) {
  const spec = violinChartSpec(optionsOf(values));
  return snippet(
    violinImports(spec),
    [
      printViolinFormat(spec),
      printViolinRows(spec),
      printViolinData(spec),
      printViolinChart(spec),
    ].join("\n\n")
  );
}

export function ViolinChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      actions={({ set, values }) => (
        <Button
          onClick={() => set("seed", values.seed + 1)}
          size="xs"
          variant="outline"
        >
          New data
        </Button>
      )}
      code={violinSnippet}
      controls={controls}
      defaults={DEFAULTS}
      onChange={(key, value, set) => {
        set(key, value);
        if (key === "violinLayout") {
          // Each variant brings the marks that suit it.
          const marks = violinLayoutMarks(value as ViolinLayout);
          set("violinShowBox", marks.box);
          set("violinShowPoints", marks.points);
          set("violinQuartiles", marks.quartiles);
        }
      }}
    />
  );
}
