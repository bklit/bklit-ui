"use client";

import {
  GanttAxis,
  type GanttAxisHoverEffect,
  GanttBars,
  type GanttBarsProps,
  GanttChart,
  type GanttChartProps,
  type GanttConfig,
  type GanttConnection,
  GanttDeadline,
  GanttDependencies,
  GanttGrid,
  type GanttGridProps,
  GanttLabel,
  GanttLabelDescription,
  GanttLabels,
  GanttLegendMarker,
  type GanttLinkCorner,
  type GanttLinkCurve,
  type GanttScaleName,
  GanttScaleToggle,
  GanttToday,
  type GanttTodayProps,
  GanttTooltip,
  type GanttTooltipProps,
  GanttWeekends,
  type GanttWeekendsProps,
  ganttKind,
  ganttKindColor,
  ganttLegendItems,
  Legend,
  LegendItemComponent as LegendItem,
  LegendLabel,
  TooltipHeader,
} from "@bklitui/ui/charts";
import { useVirtualizer } from "@tanstack/react-virtual";
import { type ReactNode, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  GANTT_DEMO_TODAY,
  makeLargeProjectData,
  PROJECT_FREEZE,
  type ProjectTask,
  projectConfig,
  projectData,
  renewalsOf,
  roadmapConfig,
  roadmapData,
  type SubscriptionRow,
  scheduleConfig,
  scheduleData,
  subscriptionConfig,
  subscriptionData,
} from "./gantt-data";

const fmtDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

/** bklit `Legend`, laid out in a row, linked to the chart's highlight. */
function KindLegend({
  config,
  onHighlight,
}: {
  config: GanttConfig;
  onHighlight: (kind: string | null) => void;
}) {
  const items = ganttLegendItems(config);
  return (
    <Legend
      className="flex-row flex-wrap gap-0.5"
      items={items}
      onHoverChange={(i) =>
        onHighlight(i === null ? null : (items[i]?.kind ?? null))
      }
    >
      <LegendItem className="flex items-center gap-1.5 px-1.5 py-1 text-[12px] text-muted-foreground">
        <GanttLegendMarker config={config} />
        <LegendLabel className="text-[12px]" />
      </LegendItem>
    </Legend>
  );
}

/**
 * Muted header bar (scale toggle + legend) flush on top of the chart. The
 * host panel supplies the surface and no padding: Gantts run edge to edge.
 * `--chart-toolbar-end` lets a host reserve room for its own corner controls.
 */
function GanttFrame({
  actions,
  aside,
  className,
  children,
}: {
  actions?: ReactNode;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("w-full", className)}>
      {actions || aside ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b bg-muted/40 py-2.5 ps-4 pe-[var(--chart-toolbar-end,1rem)]">
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
          {aside}
        </div>
      ) : null}
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Subscriptions — the full recipe                                        */
/* ---------------------------------------------------------------------- */

interface ExampleProps {
  className?: string;
  /** Fewer, shorter rows for small frames (recipe previews). */
  compact?: boolean;
}

/** Optional overrides for the docs Customize panel; omit for the recipe look. */
export interface SubscriptionsGanttOptions {
  chart?: Pick<
    GanttChartProps<SubscriptionRow>,
    "barHeight" | "onRevealedChange" | "pannable" | "revealed" | "rowHeight"
  >;
  bars?: Pick<
    GanttBarsProps<SubscriptionRow>,
    "dimOnHover" | "radius" | "showProgress" | "track"
  >;
  grid?: GanttGridProps;
  today?: GanttTodayProps;
  tooltip?: Pick<
    GanttTooltipProps,
    "showBubble" | "showCrosshair" | "showDatePill"
  >;
  axisHoverEffect?: GanttAxisHoverEffect;
  /** Weekend bands; `undefined` = none. */
  weekends?: GanttWeekendsProps;
}

export function SubscriptionsGantt({
  className,
  compact,
  options,
}: ExampleProps & { options?: SubscriptionsGanttOptions }) {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [scale, setScale] = useState<GanttScaleName>("month");
  return (
    <GanttFrame
      actions={<GanttScaleToggle onValueChange={setScale} value={scale} />}
      aside={
        <KindLegend config={subscriptionConfig} onHighlight={setHighlighted} />
      }
      className={className}
    >
      <GanttChart
        barHeight={compact ? 16 : 20}
        config={subscriptionConfig}
        data={compact ? subscriptionData.slice(0, 7) : subscriptionData}
        highlightedKind={highlighted}
        onScaleChange={setScale}
        rowHeight={compact ? 36 : 44}
        scale={scale}
        today={GANTT_DEMO_TODAY}
        {...options?.chart}
      >
        <GanttLabels<SubscriptionRow>
          title="Customer"
          width={compact ? 180 : 232}
        >
          {(row) => (
            <>
              <GanttLabel>{row.name}</GanttLabel>
              <GanttLabelDescription>
                {row.datum.plan} · {row.datum.price}
                <span className="opacity-70">/{row.datum.interval}</span>
              </GanttLabelDescription>
            </>
          )}
        </GanttLabels>
        <GanttAxis position="top" />
        {options?.weekends ? <GanttWeekends {...options.weekends} /> : null}
        <GanttToday {...options?.today} />
        <GanttGrid {...options?.grid} />
        <GanttBars<SubscriptionRow>
          {...options?.bars}
          endLabel={({ datum }) =>
            datum.endsAt
              ? `${datum.endsAt < GANTT_DEMO_TODAY ? "Ended" : "Ends"} ${fmtDay.format(datum.endsAt)}`
              : null
          }
          notches={({ datum }) => renewalsOf(datum)}
          segmentLabel={(segment) =>
            segment.kind === "scheduled"
              ? `Starts ${fmtDay.format(segment.start)}`
              : null
          }
        />
        <GanttAxis hoverEffect={options?.axisHoverEffect} position="bottom" />
        <GanttTooltip<SubscriptionRow>
          {...options?.tooltip}
          content={({ row, segment, date }) => {
            const look = segment
              ? ganttKind(subscriptionConfig, segment.kind)
              : undefined;
            const paying =
              segment &&
              segment.kind !== "trial" &&
              segment.kind !== "scheduled";
            return (
              <div className="min-w-[200px]">
                <TooltipHeader>
                  <div className="flex items-baseline justify-between gap-4">
                    <span>{row.datum.name}</span>
                    <span className="font-normal text-chart-tooltip-muted text-xs">
                      {row.datum.plan}
                    </span>
                  </div>
                </TooltipHeader>
                <div className="space-y-2 px-3.5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-6">
                    <span className="flex items-center gap-2 font-medium text-chart-tooltip-foreground">
                      <span
                        className="size-2 rounded-full"
                        style={{
                          backgroundColor: look
                            ? ganttKindColor(look)
                            : "var(--color-border)",
                        }}
                      />
                      {look?.label ?? "Not active"}
                    </span>
                    <span className="text-chart-tooltip-muted tabular-nums">
                      {fmtDay.format(date)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-6">
                    <span className="pl-4 text-chart-tooltip-muted">MRR</span>
                    <span className="font-medium text-chart-tooltip-foreground tabular-nums">
                      ${paying ? row.datum.mrr : 0}
                    </span>
                  </div>
                </div>
              </div>
            );
          }}
        />
      </GanttChart>
    </GanttFrame>
  );
}

/* ---------------------------------------------------------------------- */
/* Roadmap — gradient fills, week scale                                   */
/* ---------------------------------------------------------------------- */

export function RoadmapGantt({ className, compact }: ExampleProps) {
  const [scale, setScale] = useState<GanttScaleName>("month");
  return (
    <GanttFrame
      actions={<GanttScaleToggle onValueChange={setScale} value={scale} />}
      className={className}
    >
      <GanttChart
        barHeight={compact ? 18 : 22}
        config={roadmapConfig}
        data={compact ? roadmapData.slice(0, 5) : roadmapData}
        defaultRevealed
        onScaleChange={setScale}
        rowHeight={compact ? 40 : 48}
        scale={scale}
        today={GANTT_DEMO_TODAY}
      >
        <GanttLabels<(typeof roadmapData)[number]>
          title="Project"
          width={compact ? 150 : 200}
        >
          {(row) => (
            <>
              <GanttLabel>{row.name}</GanttLabel>
              <GanttLabelDescription>{row.datum.owner}</GanttLabelDescription>
            </>
          )}
        </GanttLabels>
        <GanttAxis position="top" />
        <GanttToday />
        <GanttGrid />
        <GanttBars radius={11} startLabel={false} track={false} />
        <GanttAxis position="bottom" />
        <GanttTooltip />
      </GanttChart>
    </GanttFrame>
  );
}

/* ---------------------------------------------------------------------- */
/* Schedule — plot only (no label column), patterns + dashed outlines     */
/* ---------------------------------------------------------------------- */

export function ScheduleGantt({ className, compact }: ExampleProps) {
  return (
    <GanttFrame className={className}>
      <GanttChart
        config={scheduleConfig}
        data={scheduleData}
        defaultScale="month"
        rowHeight={compact ? 40 : 44}
        today={GANTT_DEMO_TODAY}
      >
        <GanttGrid />
        <GanttBars segmentLabel={(_, row) => row.name} startLabel={false} />
        <GanttAxis position="bottom" />
        {/* No date pill: the axis highlights the hovered day instead. */}
        <GanttTooltip showDatePill={false} />
      </GanttChart>
    </GanttFrame>
  );
}

/* ---------------------------------------------------------------------- */
/* Controlled — toolbar outside the chart                                 */
/* ---------------------------------------------------------------------- */

export function ControlledGantt({ className }: ExampleProps) {
  const [scale, setScale] = useState<GanttScaleName>("week");
  const [revealed, setRevealed] = useState(false);
  return (
    <GanttFrame
      actions={
        <>
          <GanttScaleToggle onValueChange={setScale} value={scale} />
          <button
            className="h-7 rounded-full border px-3 font-medium text-[12px] transition-[scale,background-color] duration-150 hover:bg-foreground/5 active:scale-[0.96]"
            onClick={() => setRevealed((r) => !r)}
            type="button"
          >
            {revealed ? "Hide past" : "Show past"}
          </button>
        </>
      }
      aside={
        <span className="text-[12px] text-muted-foreground tabular-nums">
          {scale} · {revealed ? "revealed" : "from today"}
        </span>
      }
      className={className}
    >
      <GanttChart
        config={subscriptionConfig}
        data={subscriptionData.slice(0, 6)}
        onRevealedChange={setRevealed}
        onScaleChange={setScale}
        revealed={revealed}
        scale={scale}
        today={GANTT_DEMO_TODAY}
      >
        <GanttLabels title="Customer" width={180} />
        <GanttAxis position="top" />
        <GanttToday />
        <GanttGrid />
        <GanttBars />
        <GanttAxis position="bottom" />
        <GanttTooltip />
      </GanttChart>
    </GanttFrame>
  );
}

/* ---------------------------------------------------------------------- */
/* Project plan — dependencies, progress, weekends, deadline              */
/* ---------------------------------------------------------------------- */

const CURVES: Array<{ value: GanttLinkCurve; label: string }> = [
  { value: "step", label: "Step" },
  { value: "bump", label: "Curve" },
];
const CORNERS: Array<{ value: GanttLinkCorner; label: string }> = [
  { value: "round", label: "Round" },
  { value: "bevel", label: "Angled" },
  { value: "miter", label: "Square" },
];
const LINE_STYLES: Array<{ value: "solid" | "dashed"; label: string }> = [
  { value: "solid", label: "Solid" },
  { value: "dashed", label: "Dashed" },
];
const ARROWS: Array<{ value: "arrow" | "none"; label: string }> = [
  { value: "arrow", label: "Arrows" },
  { value: "none", label: "No arrows" },
];

/** Small segmented control for the link options (demo only). */
function Segmented<V extends string>({
  label,
  options,
  value,
  onValueChange,
}: {
  label: string;
  options: Array<{ value: V; label: string }>;
  value: V;
  onValueChange: (value: V) => void;
}) {
  return (
    <fieldset className="m-0 flex h-7 items-center rounded-full border p-0.5 text-[12px]">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <button
          aria-pressed={value === o.value}
          className={cn(
            "h-full rounded-full px-2.5 font-medium text-muted-foreground transition-[color,background-color,scale] duration-150 active:scale-[0.96]",
            value === o.value && "bg-foreground/[0.08] text-foreground"
          )}
          key={o.value}
          onClick={() => onValueChange(o.value)}
          type="button"
        >
          {o.label}
        </button>
      ))}
    </fieldset>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden className="size-3" fill="none" viewBox="0 0 12 12">
      <path
        d="M2.5 6.2 5 8.5l4.5-5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.6}
      />
    </svg>
  );
}

/** Removes `connection` from the successor's dependencies. */
function removeDependency(
  tasks: ProjectTask[],
  { source, target }: GanttConnection
): ProjectTask[] {
  return tasks.map((t) =>
    t.id === target
      ? {
          ...t,
          dependencies: (t.dependencies ?? []).filter(
            (d) => (typeof d === "string" ? d : d.id) !== source
          ),
        }
      : t
  );
}

/** Adds `connection` to the successor's dependencies (skips duplicates). */
function addDependency(
  tasks: ProjectTask[],
  { source, target }: GanttConnection
): ProjectTask[] {
  return tasks.map((t) => {
    if (t.id !== target) {
      return t;
    }
    const deps = t.dependencies ?? [];
    const exists = deps.some(
      (d) => (typeof d === "string" ? d : d.id) === source
    );
    return exists ? t : { ...t, dependencies: [...deps, source] };
  });
}

export function ProjectPlanGantt({ className, compact }: ExampleProps) {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [scale, setScale] = useState<GanttScaleName>("month");
  const [curve, setCurve] = useState<GanttLinkCurve>("step");
  const [corner, setCorner] = useState<GanttLinkCorner>("round");
  const [lineStyle, setLineStyle] = useState<"solid" | "dashed">("dashed");
  const [arrows, setArrows] = useState<"arrow" | "none">("arrow");
  const [tasks, setTasks] = useState(projectData);
  const connect = (c: GanttConnection) =>
    setTasks((prev) => addDependency(prev, c));
  return (
    <GanttFrame
      actions={
        <>
          <GanttScaleToggle onValueChange={setScale} value={scale} />
          <Segmented
            label="Link shape"
            onValueChange={setCurve}
            options={CURVES}
            value={curve}
          />
          {curve === "step" ? (
            <Segmented
              label="Corners"
              onValueChange={setCorner}
              options={CORNERS}
              value={corner}
            />
          ) : null}
          <Segmented
            label="Line style"
            onValueChange={setLineStyle}
            options={LINE_STYLES}
            value={lineStyle}
          />
          <Segmented
            label="Arrowheads"
            onValueChange={setArrows}
            options={ARROWS}
            value={arrows}
          />
        </>
      }
      aside={<KindLegend config={projectConfig} onHighlight={setHighlighted} />}
      className={className}
    >
      <GanttChart
        barHeight={compact ? 18 : 22}
        config={projectConfig}
        data={tasks}
        highlightedKind={highlighted}
        onScaleChange={setScale}
        rowHeight={compact ? 38 : 46}
        scale={scale}
        today={GANTT_DEMO_TODAY}
      >
        <GanttLabels<ProjectTask> title="Task" width={compact ? 150 : 200}>
          {(row) => (
            <>
              <GanttLabel>{row.name}</GanttLabel>
              <GanttLabelDescription>{row.datum.owner}</GanttLabelDescription>
            </>
          )}
        </GanttLabels>
        <GanttAxis position="top" />
        <GanttToday />
        <GanttWeekends />
        <GanttGrid fadeVertical strokeDasharray="3 3" />
        <GanttDeadline
          date={PROJECT_FREEZE}
          fillType="gradient"
          label="Code freeze"
        />
        <GanttDependencies
          corner={corner}
          curve={curve}
          markerEnd={arrows}
          onConnect={connect}
          onDisconnect={(c) => setTasks((prev) => removeDependency(prev, c))}
          strokeDasharray={lineStyle === "dashed" ? "4 4" : undefined}
        />
        <GanttBars<ProjectTask>
          radius={compact ? 9 : 11}
          segmentLabel={(_, row) =>
            row.progress === 1 ? (
              <CheckIcon />
            ) : (
              <span className="font-medium tabular-nums">
                {row.progress ? `${Math.round(row.progress * 100)}%` : null}
              </span>
            )
          }
          startLabel={false}
          track={false}
        />
        <GanttAxis position="bottom" />
        <GanttTooltip />
      </GanttChart>
    </GanttFrame>
  );
}

/* ---------------------------------------------------------------------- */
/* Large data — 2,000 rows, virtualized with TanStack Virtual             */
/* ---------------------------------------------------------------------- */

const LARGE_ROW_HEIGHT = 36;
const LARGE_ROW_COUNT = 2000;
/** Rows to render before the virtualizer has measured (SSR, first paint). */
const LARGE_FIRST_WINDOW = 16;
const fmtCount = new Intl.NumberFormat("en-US");

export function VirtualizedGantt({ className }: ExampleProps) {
  const [data, setData] = useState(() => makeLargeProjectData(LARGE_ROW_COUNT));
  const [scale, setScale] = useState<GanttScaleName>("month");
  const bodyRef = useRef<HTMLDivElement>(null);
  // The chart's scrolling body is the virtualizer's scroll element; every
  // row has the same height, so no measuring is needed.
  const virtualizer = useVirtualizer({
    count: data.length,
    getScrollElement: () => bodyRef.current,
    estimateSize: () => LARGE_ROW_HEIGHT,
    overscan: 8,
  });
  const items = virtualizer.getVirtualItems();
  const rowWindow =
    items.length > 0
      ? {
          start: items[0]?.index ?? 0,
          end: (items.at(-1)?.index ?? 0) + 1,
        }
      : { start: 0, end: LARGE_FIRST_WINDOW };

  return (
    <GanttFrame
      actions={<GanttScaleToggle onValueChange={setScale} value={scale} />}
      aside={
        <span className="text-[12px] text-muted-foreground tabular-nums">
          {fmtCount.format(data.length)} rows ·{" "}
          {rowWindow.end - rowWindow.start} rendered · drag or swipe to pan
        </span>
      }
      className={className}
    >
      <GanttChart
        barHeight={16}
        bodyHeight={480}
        bodyRef={bodyRef}
        config={projectConfig}
        data={data}
        onScaleChange={setScale}
        rowHeight={LARGE_ROW_HEIGHT}
        rowWindow={rowWindow}
        scale={scale}
        today={GANTT_DEMO_TODAY}
      >
        <GanttLabels<ProjectTask> title="Task" width={180}>
          {(row) => (
            <>
              <GanttLabel>{row.name}</GanttLabel>
              <GanttLabelDescription>{row.datum.owner}</GanttLabelDescription>
            </>
          )}
        </GanttLabels>
        <GanttAxis position="top" />
        <GanttToday />
        <GanttWeekends />
        <GanttGrid fadeVertical />
        <GanttDependencies
          onConnect={(c) => setData((prev) => addDependency(prev, c))}
          onDisconnect={(c) => setData((prev) => removeDependency(prev, c))}
        />
        <GanttBars startLabel={false} />
        <GanttAxis position="bottom" />
        {/* Crosshair + date pill only, snapping to each day. */}
        <GanttTooltip animate={false} showBubble={false} />
      </GanttChart>
    </GanttFrame>
  );
}

/* ---------------------------------------------------------------------- */
/* Mini — static plot for the docs sidebar preview card                   */
/* ---------------------------------------------------------------------- */

/**
 * Plot-only project plan, no intro or interaction (a snapshot). Laid out at
 * the preview tile's design width (760) and roughly its aspect, so it fills
 * the card: big rows and bars, no axis text that would shrink to nothing.
 */
export function GanttMiniPreview() {
  return (
    <div className="w-full">
      <GanttChart
        animate={false}
        barHeight={26}
        config={projectConfig}
        data={projectData.slice(1)}
        pannable={false}
        rowHeight={60}
        selectable={false}
        today={GANTT_DEMO_TODAY}
      >
        <GanttWeekends />
        <GanttGrid fadeVertical />
        <GanttDependencies strokeDasharray="4 4" strokeWidth={2} />
        <GanttBars radius={13} startLabel={false} track={false} />
      </GanttChart>
    </div>
  );
}
