"use client";

import {
  TreemapBreadcrumb,
  TreemapCells,
  TreemapChart,
  TreemapContours,
  TreemapGroups,
  TreemapLabels,
  type TreemapNode,
  TreemapTooltip,
  useChartLegendHover,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import { StudioCartesianFill } from "@/components/charts/studio-chart-layout";
import { StudioChartShell } from "@/components/charts/studio-chart-shell";
import { studioPreviewChartKey } from "@/lib/chart-animation";
import type { StudioRenderContext } from "@/lib/render-context";
import { isStudioComponentVisible } from "@/lib/studio-component-visibility";
import type { StudioUrlState } from "@/lib/studio-parsers";
import {
  getTreemapStudioData,
  treemapChartPropsFromState,
  treemapGroupPropsFromState,
  treemapStudioLegendItems,
  treemapStudioPatterns,
} from "@/lib/treemap-studio";

function TreemapStudioChart({
  state,
  data,
  legendIds,
}: {
  state: StudioUrlState;
  data: TreemapNode;
  legendIds: readonly string[];
}) {
  const { hoveredIndex, setHoveredIndex } = useChartLegendHover();
  const visible = (layer: string) =>
    isStudioComponentVisible(state, `treemap.${layer}`);

  return (
    <TreemapChart
      {...treemapChartPropsFromState(state)}
      aspectRatio="auto"
      className="size-full"
      data={data}
      hoveredId={hoveredIndex === null ? null : legendIds[hoveredIndex]}
      onHoverChange={(id) => {
        const group = legendIds.findIndex(
          (legendId) => id === legendId || id?.startsWith(`${legendId} / `)
        );
        setHoveredIndex(group < 0 ? null : group);
      }}
    >
      {visible("breadcrumb") ? (
        <TreemapBreadcrumb showValue={state.treemapBreadcrumbValue} />
      ) : null}
      {visible("groups") ? (
        <TreemapGroups {...treemapGroupPropsFromState(state)} />
      ) : null}
      {visible("cells") ? (
        <TreemapCells
          fill={state.treemapFill}
          patterns={treemapStudioPatterns(state)}
          radius={state.treemapRadius}
          strokeWidth={state.treemapStrokeWidth}
        />
      ) : null}
      {visible("contours") ? (
        <TreemapContours
          by={state.treemapContourBy}
          lines={state.treemapContourLines}
        />
      ) : null}
      {visible("labels") ? (
        <TreemapLabels
          maxSize={state.treemapLabelMaxSize}
          minSize={state.treemapLabelMinSize}
          showValue={state.treemapShowValue}
        />
      ) : null}
      {visible("tooltip") ? <TreemapTooltip /> : null}
    </TreemapChart>
  );
}

export function TreemapStudioPreview({
  state,
  ctx,
}: {
  state: StudioUrlState;
  ctx: StudioRenderContext;
}) {
  const data = useMemo(
    () => getTreemapStudioData(state, ctx.dataSeed),
    [state, ctx.dataSeed]
  );
  const legendItems = useMemo(
    () => treemapStudioLegendItems(state, ctx.dataSeed),
    [state, ctx.dataSeed]
  );
  const legendIds = useMemo(
    () => legendItems.map(({ id }) => id),
    [legendItems]
  );

  return (
    <StudioChartShell
      legendComponentId="treemap.legend"
      legendItems={legendItems}
      state={ctx.chromeState}
    >
      <StudioCartesianFill>
        <TreemapStudioChart
          data={data}
          key={studioPreviewChartKey(ctx)}
          legendIds={legendIds}
          state={state}
        />
      </StudioCartesianFill>
    </StudioChartShell>
  );
}
