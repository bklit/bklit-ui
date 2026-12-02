"use client";

import {
  GanttAxis,
  GanttBars,
  GanttChart,
  type GanttConnection,
  GanttDeadline,
  GanttDependencies,
  GanttGrid,
  GanttLabel,
  GanttLabelDescription,
  GanttLabels,
  GanttLegendMarker,
  type GanttScaleName,
  GanttToday,
  GanttTooltip,
  GanttWeekends,
  ganttLegendItems,
  Legend,
  LegendItemComponent as LegendItem,
  LegendLabel,
  useStaticChartPreview,
} from "@bklitui/ui/charts";
import { useEffect, useState } from "react";
import { StudioChartShell } from "@/components/charts/studio-chart-shell";
import { studioWeekendDays } from "@/components/charts/studio-date-highlight-layers";
import { studioPreviewChartKey } from "@/lib/chart-animation";
import {
  ganttGridFade,
  ganttGridTiers,
  ganttLabelTitle,
} from "@/lib/gantt-studio";
import {
  GANTT_STUDIO_DATASETS,
  GANTT_STUDIO_TODAY,
  type GanttStudioRow,
  ganttStudioDeadlineDate,
} from "@/lib/gantt-studio-data";
import type { StudioRenderContext } from "@/lib/render-context";
import { isStudioComponentVisible } from "@/lib/studio-component-visibility";
import type { StudioUrlState } from "@/lib/studio-parsers";

const depId = (d: NonNullable<GanttStudioRow["dependencies"]>[number]) =>
  typeof d === "string" ? d : d.id;

function addDependency(
  rows: GanttStudioRow[],
  { source, target }: GanttConnection
): GanttStudioRow[] {
  return rows.map((r) => {
    if (r.id !== target) {
      return r;
    }
    const deps = r.dependencies ?? [];
    return deps.some((d) => depId(d) === source)
      ? r
      : { ...r, dependencies: [...deps, source] };
  });
}

function removeDependency(
  rows: GanttStudioRow[],
  { source, target }: GanttConnection
): GanttStudioRow[] {
  return rows.map((r) =>
    r.id === target
      ? {
          ...r,
          dependencies: (r.dependencies ?? []).filter(
            (d) => depId(d) !== source
          ),
        }
      : r
  );
}

/** A URL-driven value the chart can also change (scale toggle, Today chip). */
function useSyncedState<T>(value: T) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  return [local, setLocal] as const;
}

export function GanttStudioPreview({
  state,
  ctx,
}: {
  state: StudioUrlState;
  ctx: StudioRenderContext;
}) {
  const isStatic = useStaticChartPreview();
  const dataset = GANTT_STUDIO_DATASETS[state.ganttData];
  // Local copy so drag-to-connect / remove edit the preview's links.
  const [rows, setRows] = useSyncedState(dataset.rows);
  // Controlled from the URL, but the chart's own UI can move them too:
  // changing them in the panel animates instead of remounting.
  const [scale, setScale] = useSyncedState<GanttScaleName>(state.ganttScale);
  const [revealed, setRevealed] = useSyncedState(state.ganttRevealed);
  const [highlighted, setHighlighted] = useState<string | null>(null);

  const visible = (layer: string) =>
    isStudioComponentVisible(state, `gantt.${layer}`);
  const labels = visible("labels") && ctx.frame.width >= 480;
  const legendItems = ganttLegendItems(dataset.config);

  return (
    <StudioChartShell
      legendComponentId="gantt.legend"
      renderLegend={() => (
        <Legend
          className="flex-row flex-wrap gap-0.5"
          items={legendItems}
          onHoverChange={(i) =>
            setHighlighted(i === null ? null : (legendItems[i]?.kind ?? null))
          }
        >
          <LegendItem className="flex items-center gap-1.5 px-1.5 py-1 text-[12px] text-muted-foreground">
            <GanttLegendMarker config={dataset.config} />
            <LegendLabel className="text-[12px]" />
          </LegendItem>
        </Legend>
      )}
      state={state}
    >
      <div className="size-full min-h-0 overflow-auto">
        <GanttChart
          animate={!isStatic}
          barHeight={state.ganttBarHeight}
          bodyHeight={
            state.ganttBodyHeight > 0 ? state.ganttBodyHeight : undefined
          }
          className="w-full"
          config={dataset.config}
          data={rows}
          highlightedKind={highlighted}
          // Remount on replay / dataset so the intro plays again.
          key={`${studioPreviewChartKey(ctx)}-${state.ganttData}`}
          onRevealedChange={setRevealed}
          onScaleChange={setScale}
          pannable={state.ganttPannable}
          revealed={revealed}
          rowHeight={state.ganttRowHeight}
          scale={scale}
          selectable={state.ganttSelectable}
          today={GANTT_STUDIO_TODAY}
        >
          {ganttChromeLayers(state, visible, labels)}
          {ganttDataLayers(state, visible, setRows)}
        </GanttChart>
      </div>
    </StudioChartShell>
  );
}

type Visible = (layer: string) => boolean;

/**
 * Labels, axes, Today, weekends, grid and deadline. An array (not a fragment)
 * so each part reaches `GanttChart` as its own child and lands in its slot.
 */
function ganttChromeLayers(
  state: StudioUrlState,
  visible: Visible,
  labels: boolean
) {
  return [
    labels ? (
      <GanttLabels<GanttStudioRow>
        key="labels"
        title={ganttLabelTitle(state)}
        width={state.ganttLabelWidth}
      >
        {(row) => (
          <>
            <GanttLabel>{row.name}</GanttLabel>
            <GanttLabelDescription>{row.datum.meta}</GanttLabelDescription>
          </>
        )}
      </GanttLabels>
    ) : null,
    visible("axis-top") ? <GanttAxis key="axis-top" position="top" /> : null,
    visible("today") ? (
      <GanttToday
        key="today"
        label={state.ganttTodayLabel}
        showDate={state.ganttTodayShowDate}
      />
    ) : null,
    visible("weekend-bands") ? (
      <GanttWeekends
        fill={state.weekendsColor}
        fillOpacity={state.weekendsOpacity}
        fillType={state.weekendsFillType}
        key="weekends"
        patternScale={state.weekendsPatternScale}
        weekendDays={studioWeekendDays(state)}
      />
    ) : null,
    visible("grid") ? (
      <GanttGrid
        fadeVertical={ganttGridFade(state)}
        horizontal={state.ganttGridHorizontal}
        key="grid"
        strokeDasharray={state.ganttGridDashed ? "3 3" : undefined}
        tiers={ganttGridTiers(state)}
      />
    ) : null,
    visible("deadline-marker") ? (
      <GanttDeadline
        color={state.deadlineColor}
        date={ganttStudioDeadlineDate(state.deadlinePosition)}
        fade={state.deadlineFade}
        fadeLength={state.deadlineFadeLength}
        fillOpacity={state.deadlineOpacity}
        fillType={state.deadlineFillType}
        key="deadline"
        label={state.deadlineLabel || undefined}
        patternScale={state.deadlinePatternScale}
        showLine={state.deadlineShowLine}
        strokeDasharray={
          state.deadlineStrokeStyle === "dashed" ? "4 4" : undefined
        }
        strokeWidth={state.deadlineStrokeWidth}
      />
    ) : null,
  ];
}

/** Links, bars, bottom axis and tooltip. */
function ganttDataLayers(
  state: StudioUrlState,
  visible: Visible,
  setRows: (update: (rows: GanttStudioRow[]) => GanttStudioRow[]) => void
) {
  return [
    visible("dependencies") ? (
      <GanttDependencies
        corner={state.ganttDepCorner}
        cornerRadius={state.ganttDepCornerRadius}
        curve={state.ganttDepCurve}
        flow={state.ganttDepFlow}
        gap={state.ganttGap}
        key="dependencies"
        markerEnd={state.ganttDepArrow ? "arrow" : "none"}
        markerStart={state.ganttDepStartDot ? "dot" : "none"}
        onConnect={
          state.ganttDepConnect
            ? (c) => setRows((prev) => addDependency(prev, c))
            : undefined
        }
        onDisconnect={
          state.ganttDepDisconnect
            ? (c) => setRows((prev) => removeDependency(prev, c))
            : undefined
        }
        strokeDasharray={state.ganttDepDashed ? "4 4" : undefined}
        strokeOpacity={state.ganttDepOpacity}
        strokeWidth={state.ganttDepStrokeWidth}
      />
    ) : null,
    visible("bars") ? (
      <GanttBars
        dimOnHover={state.ganttDimOnHover}
        gap={state.ganttGap}
        key="bars"
        progressRemainingOpacity={state.ganttProgressOpacity}
        radius={state.ganttRadius}
        showProgress={state.ganttShowProgress}
        startLabel={state.ganttStartLabel}
        track={state.ganttTrack}
        trackPadding={state.ganttTrackPadding}
      />
    ) : null,
    visible("axis-bottom") ? (
      <GanttAxis
        hoverEffect={state.ganttAxisHover}
        key="axis-bottom"
        position="bottom"
      />
    ) : null,
    visible("tooltip") ? (
      <GanttTooltip
        animate={state.ganttTooltipAnimate}
        key="tooltip"
        showBubble={state.ganttTooltipBubble}
        showCrosshair={state.ganttTooltipCrosshair}
        showDatePill={state.ganttTooltipPill}
      />
    ) : null,
  ];
}
