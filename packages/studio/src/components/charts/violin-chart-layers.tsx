"use client";

import {
  BarChart,
  type BarChartProps,
  BarXAxis,
  BarYAxis,
  Grid,
  PatternPreset,
  Violin,
  ViolinBox,
  ViolinPoints,
  ViolinTooltip,
  violinData,
  YAxis,
} from "@bklitui/ui/charts";
import { type ComponentType, createElement, useId, useMemo } from "react";
import {
  type ViolinChartOptions,
  type ViolinLayer,
  violinChartSpec,
} from "@/lib/violin-chart-spec";

const COMPONENTS: Record<string, ComponentType<never>> = {
  BarXAxis,
  BarYAxis,
  Grid,
  PatternPreset,
  Violin,
  ViolinBox,
  ViolinPoints,
  ViolinTooltip,
  YAxis,
};

/** Props as values, for elements made by hand. */
export function violinLayerProps(props: ViolinLayer["props"]) {
  return Object.fromEntries(
    Object.entries(props).flatMap(([name, value]) => {
      if (value === undefined) {
        return [];
      }
      return [[name, typeof value === "object" ? value.value : value]];
    })
  );
}

/** Renders described layers. Called, not rendered: `BarChart` reads its direct
 * children. */
export function renderViolinLayers(layers: readonly ViolinLayer[]) {
  return layers.map(({ name, key, props }) => {
    const component = COMPONENTS[name];
    return component
      ? createElement(component, { key, ...violinLayerProps(props) } as never)
      : null;
  });
}

export interface ViolinDemoChartProps
  extends Partial<Omit<BarChartProps, "children" | "data">> {
  options: Partial<ViolinChartOptions>;
}

/** The chart `violinChartSpec(options)` describes. Other props go to
 * `BarChart`. */
export function ViolinDemoChart({ options, ...chart }: ViolinDemoChartProps) {
  const id = useId().replaceAll(":", "");
  // Options are flat, so an inline object doesn't redo the density.
  const signature = JSON.stringify(options);
  const { spec, data } = useMemo(() => {
    const described = violinChartSpec({
      ...(JSON.parse(signature) as Partial<ViolinChartOptions>),
      patternId: `violin-${id}`,
    });
    return {
      spec: described,
      data: violinData(described.rows, described.dataOptions),
    };
  }, [signature, id]);
  return (
    <BarChart {...violinLayerProps(spec.chart)} {...chart} data={data}>
      {renderViolinLayers(spec.layers)}
    </BarChart>
  );
}
