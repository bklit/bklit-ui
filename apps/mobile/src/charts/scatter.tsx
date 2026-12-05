import {
  ChartTooltip,
  Grid,
  Scatter,
  ScatterChart,
  XAxis,
} from "@bklitui/native/charts";
import { useMemo } from "react";
import {
  changeData,
  latencyData,
  prSizeData,
  ratingData,
} from "../demo/data-scatter";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage, useChartHaptics, usePalette } from "../demo/ui";

const ms = (v: number) => `${v} ms`;
const pct = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;

export function ScatterPage() {
  return (
    <DemoPage
      subtitle="Dots over time. Drag to scrub; the other points fade."
      title="Scatter"
    >
      <CohortsExample />
      <RingsExample />
      <GradientExample />
      <JitterExample />
      <RatingsExample />
    </DemoPage>
  );
}

function CohortsExample() {
  const { days, seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => latencyData(days, seed), [days, seed]);
  return (
    <ChartCard note="Two series, palette colours" title="Response time">
      <ScatterChart aspectRatio={1.4} data={data} key={replayKey} {...haptics}>
        <Grid horizontal />
        <Scatter dataKey="web" label="Web" />
        <Scatter dataKey="app" label="App" />
        <XAxis />
        <ChartTooltip
          formatValue={ms}
          indicatorDasharray={indicatorDasharray}
        />
      </ScatterChart>
    </ChartCard>
  );
}

function RingsExample() {
  const { days, seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => latencyData(days, seed), [days, seed]);
  return (
    <ChartCard note="strokeWidth={1.5} offset ring" title="Rings">
      <ScatterChart aspectRatio={1.5} data={data} key={replayKey} {...haptics}>
        <Grid horizontal />
        <Scatter
          dataKey="web"
          fill="#6366f1"
          label="Web"
          radius={3.5}
          strokeWidth={1.5}
        />
        <XAxis />
        <ChartTooltip
          formatValue={ms}
          indicatorDasharray={indicatorDasharray}
        />
      </ScatterChart>
    </ChartCard>
  );
}

function GradientExample() {
  const { days, seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const palette = usePalette();
  const data = useMemo(() => changeData(days, seed), [days, seed]);
  return (
    <ChartCard note="yGradient: red below, green above" title="Daily change">
      <ScatterChart aspectRatio={1.5} data={data} key={replayKey} {...haptics}>
        <Grid
          highlightRowStroke={palette.fg}
          highlightRowStrokeDasharray={[4, 4]}
          highlightRowStrokeOpacity={0.35}
          highlightRowValues={[0]}
          horizontal
        />
        <Scatter dataKey="change" label="Change" radius={4.5} yGradient />
        <XAxis />
        <ChartTooltip
          formatValue={pct}
          indicatorDasharray={indicatorDasharray}
        />
      </ScatterChart>
    </ChartCard>
  );
}

const month = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
const monthLong = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
const loc = (v: number) => `${v.toLocaleString("en-US")} lines`;

function JitterExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => prSizeData(seed), [seed]);
  return (
    <ChartCard
      note="jitter={{ x: 0.6 }}: touch picks the nearest point"
      title="Pull request sizes"
    >
      <ScatterChart
        aspectRatio={1.3}
        data={data}
        jitter={{ x: 0.6 }}
        key={replayKey}
        {...haptics}
      >
        <Grid
          highlightRowStrokeDasharray={[4, 4]}
          highlightRowValues={[500]}
          horizontal
        />
        <Scatter
          dataKey="fastlane"
          fill="#e12afb"
          label="Fastlane"
          radius={3}
        />
        <Scatter dataKey="human" fill="#6366f1" label="Human" radius={3} />
        <XAxis formatLabel={month} numTicks={6} />
        <ChartTooltip
          datePillFormat={month}
          formatLabel={monthLong}
          formatValue={loc}
        />
      </ScatterChart>
    </ChartCard>
  );
}

const weekday = (d: Date) =>
  d.toLocaleDateString("en-US", { weekday: "short" });
const weekdayLong = (d: Date) =>
  d.toLocaleDateString("en-US", { weekday: "long" });

function RatingsExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => ratingData(seed), [seed]);
  return (
    <ChartCard
      note="jitter={{ x: 0.7, y: 6, seed: 3 }}: integer scores spread on both axes"
      title="Ratings by weekday"
    >
      <ScatterChart
        aspectRatio={1.5}
        data={data}
        jitter={{ x: 0.7, y: 6, seed: 3 }}
        key={replayKey}
        {...haptics}
      >
        <Grid horizontal numTicksRows={5} />
        <Scatter dataKey="score" label="Score" outlineWidth={1} radius={4} />
        <XAxis formatLabel={weekday} />
        <ChartTooltip datePillFormat={weekdayLong} formatLabel={weekdayLong} />
      </ScatterChart>
    </ChartCard>
  );
}
