import {
  Area,
  Bar,
  ChartTooltip,
  ComposedChart,
  Grid,
  Line,
  XAxis,
} from "@bklitui/native/charts";
import { useMemo } from "react";
import { profitData, returningData, signupsData } from "../demo/data-composed";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage, useChartHaptics } from "../demo/ui";

const usd = (v: number) =>
  `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-US")}`;

export function ComposedPage() {
  return (
    <DemoPage
      subtitle="Bars, lines and areas on one time axis. Drag to scrub."
      title="Composed"
    >
      <BarsWithAverageExample />
      <AreasWithBarsExample />
      <StackedWithTotalExample />
    </DemoPage>
  );
}

function BarsWithAverageExample() {
  const { days, seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => signupsData(days, seed), [days, seed]);
  return (
    <ChartCard note="Bar + Line, 7-day average" title="Signups">
      <ComposedChart
        aspectRatio={1.45}
        data={data}
        key={replayKey}
        {...haptics}
      >
        <Grid horizontal />
        <Bar
          dataKey="signups"
          fadedOpacity={0.45}
          fill="#a5b4fc"
          label="Signups"
          lineCap={3}
        />
        <Line
          dataKey="average"
          fadeEdges={false}
          label="7-day avg"
          stroke="#6366f1"
          strokeWidth={2.5}
        />
        <XAxis />
        <ChartTooltip indicatorDasharray={indicatorDasharray} />
      </ComposedChart>
    </ChartCard>
  );
}

function AreasWithBarsExample() {
  const { days, seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => profitData(days, seed), [days, seed]);
  return (
    <ChartCard
      note="Area × 2 + Bar for the difference"
      title="Revenue, costs, profit"
    >
      <ComposedChart
        aspectRatio={1.35}
        data={data}
        key={replayKey}
        {...haptics}
      >
        <Grid horizontal />
        <Area dataKey="revenue" fillOpacity={0.12} label="Revenue" />
        <Area
          dataKey="costs"
          fill="#facc15"
          fillOpacity={0.12}
          label="Costs"
          strokeWidth={1.5}
        />
        <Bar dataKey="profit" fill="#10b981" label="Profit" lineCap={2} />
        <XAxis />
        <ChartTooltip
          formatValue={usd}
          indicatorDasharray={indicatorDasharray}
        />
      </ComposedChart>
    </ChartCard>
  );
}

function StackedWithTotalExample() {
  const { days, seed, replayKey, indicatorDasharray } = useDemo();
  const haptics = useChartHaptics();
  const data = useMemo(() => returningData(days, seed), [days, seed]);
  return (
    <ChartCard note="stacked bars + total line" title="New vs returning">
      <ComposedChart
        aspectRatio={1.45}
        data={data}
        key={replayKey}
        stacked
        stackGap={1}
        {...haptics}
      >
        <Grid horizontal />
        <Bar dataKey="returning" fill="#6366f1" label="Returning" lineCap={2} />
        <Bar dataKey="fresh" fill="#a5b4fc" label="New" lineCap={2} />
        <Line
          dataKey="total"
          fadeEdges={false}
          label="Total"
          stroke="#e12afb"
          strokeDasharray={[4, 4]}
          strokeWidth={2}
        />
        <XAxis />
        <ChartTooltip indicatorDasharray={indicatorDasharray} />
      </ComposedChart>
    </ChartCard>
  );
}
