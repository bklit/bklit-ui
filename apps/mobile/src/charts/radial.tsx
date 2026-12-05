import {
  RadialArea,
  RadialAxis,
  RadialBar,
  RadialCenter,
  type RadialCenterStat,
  type RadialCenterState,
  RadialChart,
  RadialDotBar,
  RadialLegend,
  RadialLine,
  RadialRingBar,
  RadialScrubber,
} from "@bklitui/native/charts";
import { useCallback, useMemo, useState } from "react";
import {
  channelData,
  currentPullRequestBin,
  hourlyActivity,
  hourlyVisitors,
  monthlyRevenue,
  PULL_REQUEST_SPIKE_INDEX,
  type PullRequestBin,
  pullRequestBinTime,
  pullRequestDay,
} from "../demo/data-radial";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage, useChartHaptics } from "../demo/ui";

const ACTIVITY = [
  { dataKey: "commits", label: "Commits" },
  { dataKey: "reviews", label: "Reviews" },
];
const VISITORS = [
  { dataKey: "today", label: "Today" },
  { dataKey: "yesterday", label: "Yesterday", color: "#8e8f94" },
];
const REVENUE = [{ dataKey: "revenue", label: "Revenue" }];
const CHANNELS = [{ dataKey: "visits", label: "Visits", color: "#10b981" }];
const DRAFT_COLOR = "#8b5cf6";
/** Web `pullRequestSeries` (chart-1 / chart-2 / chart-3). */
const PULL_REQUESTS = [
  { dataKey: "merged", label: "Merged", color: "#6366f1", rampFrom: 0.4 },
  { dataKey: "ready", label: "Ready for merge", color: "#facc15" },
  { dataKey: "draft", label: "Draft", color: DRAFT_COLOR, emphasize: true },
];
const GOALS = [
  { dataKey: "done", label: "Done", color: "#6366f1" },
  { dataKey: "planned", label: "Planned", color: "#a5b4fc" },
];

export function RadialPage() {
  return (
    <DemoPage
      subtitle="Bins around the circle. Drag sideways, then around the ring, to scrub."
      title="Radial"
    >
      <DotBarExample />
      <RingBarExample />
      <ClockBarsExample />
      <ClockLinesExample />
      <BandAreaExample />
      <SemicircleExample />
    </DemoPage>
  );
}

/**
 * Web "Radial Chart - Dot Bars": PRs per 15 minutes up to the phone's local
 * time, yesterday ghosted for the rest of the day, merged vs yesterday in
 * the centre.
 */
function DotBarExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  // "Now" is fixed when the page mounts; Replay re-reads the clock.
  const [nowIndex] = useState(() => currentPullRequestBin());
  const data = useMemo(() => pullRequestDay(nowIndex, seed), [nowIndex, seed]);
  const annotations = useMemo(
    () =>
      PULL_REQUEST_SPIKE_INDEX <= nowIndex
        ? [
            {
              index: PULL_REQUEST_SPIKE_INDEX,
              label: "02:14",
              color: DRAFT_COLOR,
            },
          ]
        : [],
    [nowIndex]
  );
  const nowLabel = pullRequestBinTime(nowIndex + 1);
  const yesterdaySoFar = useMemo(
    () =>
      data
        .slice(0, nowIndex + 1)
        .reduce((total, d) => total + d.yesterdayMerged, 0),
    [data, nowIndex]
  );
  const stat = useCallback(
    ({ datum, isFuture, label, totals, values }: RadialCenterState) => {
      const bin = datum as PullRequestBin | null;
      if (!bin) {
        const merged = totals.merged ?? 0;
        return {
          value: merged,
          label: `merged by ${nowLabel}`,
          delta: merged - yesterdaySoFar,
          deltaLabel: "vs yesterday",
        } satisfies RadialCenterStat;
      }
      if (isFuture) {
        return {
          value: bin.yesterdayMerged,
          label: `merged at ${label} yesterday`,
          delta: null,
        };
      }
      const merged = values.merged ?? 0;
      return {
        value: merged,
        label: `merged at ${label}`,
        delta: merged - bin.yesterdayMerged,
        deltaLabel: "vs yesterday",
      };
    },
    [nowLabel, yesterdaySoFar]
  );
  return (
    <ChartCard
      note="RadialDotBar, ghost bins, legend; hold a legend item to isolate"
      title="Pull requests today"
    >
      <RadialChart
        data={data}
        key={replayKey}
        nowIndex={nowIndex}
        onActiveIndexChange={onActiveIndexChange}
        series={PULL_REQUESTS}
      >
        <RadialAxis />
        <RadialDotBar annotations={annotations} ghostDataKey="yesterday" />
        <RadialScrubber />
        <RadialCenter stat={stat} />
        <RadialLegend />
      </RadialChart>
    </ChartCard>
  );
}

function RingBarExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(
    () =>
      channelData(seed).map((d) => ({
        channel: d.channel,
        done: d.visits,
        planned: Math.round((d.visits as number) * 0.45),
      })),
    [seed]
  );
  return (
    <ChartCard
      note={'orientation="angular", RadialRingBar, 270° arc'}
      title="Ring bars"
    >
      <RadialChart
        angleType="band"
        data={data}
        endAngle={270}
        key={replayKey}
        onActiveIndexChange={onActiveIndexChange}
        orientation="angular"
        series={GOALS}
        xDataKey="channel"
      >
        <RadialRingBar cornerRadius="round" segmentGap={3} />
        <RadialCenter defaultLabel="Total" />
        <RadialLegend />
      </RadialChart>
    </ChartCard>
  );
}

function ClockBarsExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(() => hourlyActivity(seed), [seed]);
  return (
    <ChartCard note="Stacked RadialBar, clock axis" title="Activity by hour">
      <RadialChart
        data={data}
        key={replayKey}
        onActiveIndexChange={onActiveIndexChange}
        series={ACTIVITY}
      >
        <RadialAxis />
        <RadialBar />
        <RadialScrubber />
        <RadialCenter defaultLabel="Today" />
      </RadialChart>
    </ChartCard>
  );
}

function ClockLinesExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(() => hourlyVisitors(seed), [seed]);
  return (
    <ChartCard note="RadialLine, dashed comparison" title="Today vs yesterday">
      <RadialChart
        data={data}
        key={replayKey}
        maxValue="auto"
        onActiveIndexChange={onActiveIndexChange}
        series={VISITORS}
      >
        <RadialAxis valueTicks={3} />
        <RadialLine dash dataKey="yesterday" showMarkers={false} />
        <RadialLine dataKey="today" strokeWidth={2.25} />
        <RadialScrubber variant="gradient" />
        <RadialCenter defaultLabel="Visitors" />
      </RadialChart>
    </ChartCard>
  );
}

function BandAreaExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(() => monthlyRevenue(seed), [seed]);
  return (
    <ChartCard note={'angleType="band", RadialArea'} title="Revenue by month">
      <RadialChart
        angleType="band"
        data={data}
        key={replayKey}
        maxValue="auto"
        onActiveIndexChange={onActiveIndexChange}
        series={REVENUE}
        xDataKey="month"
      >
        <RadialAxis angleGrid valueTicks={3} />
        <RadialArea />
        <RadialScrubber variant="dashed" />
        <RadialCenter defaultLabel="Year" prefix="$" suffix="k" />
      </RadialChart>
    </ChartCard>
  );
}

function SemicircleExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(() => channelData(seed), [seed]);
  return (
    <ChartCard note="startAngle={-90} endAngle={90}" title="Semicircle">
      <RadialChart
        angleType="band"
        data={data}
        endAngle={90}
        key={replayKey}
        maxValue="auto"
        onActiveIndexChange={onActiveIndexChange}
        series={CHANNELS}
        startAngle={-90}
        xDataKey="channel"
      >
        <RadialAxis />
        <RadialBar padAngle={0.08} />
        <RadialCenter defaultLabel="Visits" />
      </RadialChart>
    </ChartCard>
  );
}
