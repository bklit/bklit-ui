import {
  HeatmapCells,
  HeatmapChart,
  HeatmapLegend,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from "@bklitui/native/charts";
import { selectionAsync } from "expo-haptics";
import { useCallback, useMemo } from "react";
import { contributionData, hourlyData } from "../demo/data-heatmap";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage } from "../demo/ui";

const WEEKDAYS_MON = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const AMBER = ["#3f3f46", "#78350f", "#b45309", "#f59e0b", "#fde68a"] as const;

/** Visits → level by bucket, not the web's 0/1/2/3/4+ counts. */
const visitLevel = (count: number) => {
  if (count < 10) {
    return 0;
  }
  if (count < 25) {
    return 1;
  }
  if (count < 40) {
    return 2;
  }
  return count < 55 ? 3 : 4;
};

function useHeatmapHaptics() {
  return useCallback((index: number | null) => {
    if (index !== null) {
      selectionAsync();
    }
  }, []);
}

export function HeatmapPage() {
  return (
    <DemoPage
      subtitle="Touch a cell to inspect it, then drag across the grid. Drag up or down first to scroll."
      title="Heatmap"
    >
      <ContributionsExample />
      <HalfYearExample />
      <HourlyExample />
    </DemoPage>
  );
}

function ContributionsExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useHeatmapHaptics();
  const data = useMemo(() => contributionData(52, seed), [seed]);
  return (
    <ChartCard
      note="Docs: Heatmap chart — a year of weeks"
      title="Contributions"
    >
      <HeatmapChart
        data={data}
        gap={1.5}
        key={replayKey}
        onActiveIndexChange={haptics}
      >
        <HeatmapXAxis />
        <HeatmapYAxis labelFormat="initial" />
        <HeatmapCells />
        <HeatmapLegend />
        <HeatmapTooltip />
      </HeatmapChart>
    </ChartCard>
  );
}

function HalfYearExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useHeatmapHaptics();
  const data = useMemo(() => contributionData(20, seed + 3), [seed]);
  return (
    <ChartCard
      note={'20 weeks, color="#10b981", all row labels'}
      title="Bigger cells"
    >
      <HeatmapChart
        color="#10b981"
        data={data}
        gap={3}
        key={replayKey}
        margin={{ left: 34 }}
        onActiveIndexChange={haptics}
      >
        <HeatmapXAxis />
        <HeatmapYAxis tickFilter="all" />
        <HeatmapCells cornerRadius={4} />
        <HeatmapLegend align="start" />
        <HeatmapTooltip />
      </HeatmapChart>
    </ChartCard>
  );
}

function HourlyExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useHeatmapHaptics();
  const data = useMemo(() => hourlyData(seed), [seed]);
  return (
    <ChartCard
      note="levelColors + levelFor, custom tooltip text"
      title="Visits by hour"
    >
      <HeatmapChart
        data={data}
        gap={2}
        key={replayKey}
        levelColors={AMBER}
        levelFor={visitLevel}
        margin={{ top: 6, left: 34 }}
        onActiveIndexChange={haptics}
      >
        <HeatmapYAxis labels={WEEKDAYS_MON} tickFilter="all" />
        <HeatmapCells cornerRadius={3} />
        <HeatmapLegend lessLabel="Quiet" moreLabel="Busy" />
        <HeatmapTooltip
          formatDate={(d) => d.toLocaleDateString("en-US", { weekday: "long" })}
          formatLabel={(count) => `${count} visits`}
          formatSubtitle={(d) => `${String(d.getHours()).padStart(2, "0")}:00`}
        />
      </HeatmapChart>
    </ChartCard>
  );
}
