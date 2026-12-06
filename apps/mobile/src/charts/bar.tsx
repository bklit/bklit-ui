import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  Grid,
} from "@bklitui/native/charts";
import { useMemo } from "react";
import { dailyData, deviceData, monthlyData, pnlBarData } from "../demo/data";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage, useChartHaptics, usePalette } from "../demo/ui";

const usd = (v: number) =>
  `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-US")}`;
const compactUsd = (v: number) => `$${Math.round(v / 1000)}k`;

export function BarPage() {
  return (
    <DemoPage
      subtitle="Grouped, stacked and signed bars. Drag across to scrub."
      title="Bar"
    >
      <GroupedExample />
      <DailyExample />
      <StackedExample />
      <ValueLabelsExample />
      <ProfitLossExample />
      <FadeExample />
    </DemoPage>
  );
}

function GroupedExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => monthlyData(seed), [seed]);
  return (
    <ChartCard note="Docs: Bar chart" title="Revenue vs profit">
      <BarChart
        aspectRatio={1.4}
        data={data}
        key={replayKey}
        xDataKey="month"
        {...haptics}
      >
        <Grid horizontal />
        <Bar dataKey="revenue" label="Revenue" />
        <Bar dataKey="profit" label="Profit" />
        <BarXAxis />
        <ChartTooltip formatValue={usd} />
      </BarChart>
    </ChartCard>
  );
}

function DailyExample() {
  const { days, seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => dailyData(days, seed), [days, seed]);
  return (
    <ChartCard note="Dates as categories; follows Range" title="Daily visitors">
      <BarChart
        aspectRatio={1.6}
        barGap={0.3}
        data={data}
        key={replayKey}
        xDataKey="date"
        {...haptics}
      >
        <Grid horizontal />
        <Bar dataKey="visitors" label="Visitors" lineCap={3} />
        <BarXAxis />
        <ChartTooltip />
      </BarChart>
    </ChartCard>
  );
}

function StackedExample() {
  const { days, seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(
    () => deviceData(Math.min(days, 14), seed),
    [days, seed]
  );
  return (
    <ChartCard note="stacked, stackGap={2}" title="Visitors by device">
      <BarChart
        aspectRatio={1.4}
        data={data}
        key={replayKey}
        stacked
        stackGap={2}
        xDataKey="date"
        {...haptics}
      >
        <Grid horizontal />
        <Bar dataKey="desktop" fill="#6366f1" label="Desktop" lineCap={4} />
        <Bar dataKey="mobile" fill="#a5b4fc" label="Mobile" lineCap={4} />
        <Bar dataKey="tablet" fill="#facc15" label="Tablet" lineCap={4} />
        <BarXAxis />
        <ChartTooltip />
      </BarChart>
    </ChartCard>
  );
}

function ValueLabelsExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => monthlyData(seed), [seed]);
  return (
    <ChartCard
      note="showValue, labels only where they fit"
      title="Value labels"
    >
      <BarChart
        aspectRatio={1.5}
        barGap={0.15}
        data={data}
        key={replayKey}
        xDataKey="month"
        {...haptics}
      >
        <Grid horizontal />
        <Bar
          dataKey="revenue"
          label="Revenue"
          showValue
          valueLabelFormatter={compactUsd}
        />
        <BarXAxis />
        <ChartTooltip formatValue={usd} />
      </BarChart>
    </ChartCard>
  );
}

function ProfitLossExample() {
  const { days, seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const palette = usePalette();
  const data = useMemo(() => pnlBarData(days, seed), [days, seed]);
  return (
    <ChartCard
      note="Gain / loss keys stacked, so each bar takes its sign colour"
      title="Profit / loss"
    >
      <BarChart
        aspectRatio={1.5}
        data={data}
        key={replayKey}
        stacked
        xDataKey="date"
        {...haptics}
      >
        <Grid
          highlightRowStroke={palette.fg}
          highlightRowStrokeDasharray={[4, 4]}
          highlightRowStrokeOpacity={0.35}
          highlightRowValues={[0]}
          horizontal
        />
        <Bar dataKey="gain" fill="#10b981" label="Gain" lineCap={3} />
        <Bar dataKey="loss" fill="#ef4444" label="Loss" lineCap={3} />
        <BarXAxis />
        <ChartTooltip formatValue={usd} />
      </BarChart>
    </ChartCard>
  );
}

function FadeExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => monthlyData(seed), [seed]);
  return (
    <ChartCard note={'animationType="fade", lineCap="butt"'} title="Fade in">
      <BarChart
        aspectRatio={1.6}
        barGap={0.4}
        data={data}
        key={replayKey}
        xDataKey="month"
        {...haptics}
      >
        <Grid horizontal />
        <Bar
          animationType="fade"
          dataKey="profit"
          fill="#e12afb"
          label="Profit"
          lineCap="butt"
        />
        <BarXAxis />
        <ChartTooltip formatValue={usd} />
      </BarChart>
    </ChartCard>
  );
}
