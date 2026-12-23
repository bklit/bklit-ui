"use client";

import { BarChart, violinData } from "@bklitui/ui/charts";
import { useId, useMemo } from "react";
import { StudioCartesianFill } from "@/components/charts/studio-chart-layout";
import { StudioChartShell } from "@/components/charts/studio-chart-shell";
import {
  renderViolinLayers,
  violinLayerProps,
} from "@/components/charts/violin-chart-layers";
import {
  getStudioCssRevealPropsForPreview,
  studioPreviewChartKey,
} from "@/lib/chart-animation";
import type { StudioRenderContext } from "@/lib/render-context";
import type { StudioUrlState } from "@/lib/studio-parsers";
import { violinSpecFromState } from "@/lib/violin-studio";

export function ViolinStudioPreview({
  state,
  ctx,
}: {
  state: StudioUrlState;
  ctx: StudioRenderContext;
}) {
  const id = useId().replaceAll(":", "");
  const spec = violinSpecFromState(state, {
    seed: ctx.dataSeed,
    patternId: `violin-${id}`,
  });
  // The density only changes with the samples and its own options.
  const dataKey = JSON.stringify([spec.rows, spec.dataOptions]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed by content
  const data = useMemo(
    () => violinData(spec.rows, spec.dataOptions),
    [dataKey]
  );
  return (
    <StudioChartShell legendComponentId="violin.legend" state={ctx.chromeState}>
      <StudioCartesianFill>
        <BarChart
          {...violinLayerProps(spec.chart)}
          {...getStudioCssRevealPropsForPreview(state, ctx)}
          className="size-full"
          data={data}
          key={studioPreviewChartKey(ctx)}
          onPhaseChange={ctx.reportOgPhase}
        >
          {renderViolinLayers(spec.layers)}
        </BarChart>
      </StudioCartesianFill>
    </StudioChartShell>
  );
}
