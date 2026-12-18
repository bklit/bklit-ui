"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  ChoroplethChart,
  type ChoroplethFeature,
  ChoroplethFeatureComponent,
  ChoroplethTooltip,
  Gauge,
  Grid,
  HeatmapCells,
  HeatmapChart,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapLegend,
  type HeatmapLevelStyles,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
  PatternPreset,
  PieCenter,
  PieChart,
  type PieData,
  PieSlice,
  RadarArea,
  RadarAxis,
  RadarChart,
  type RadarData,
  RadarGrid,
  RadarLabels,
  type RadarMetric,
  Ring,
  RingCenter,
  RingChart,
  type RingData,
  TooltipContent,
} from "@bklitui/ui/charts";
import type { ReactNode } from "react";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";
import { HomeShowcaseAreaChart } from "@/components/home-area-chart";
import { getHeatmapDemoData } from "@/lib/heatmap-demo-data";
import {
  homeBarChartMargin,
  homeChoroplethMargin,
  homeHeatmapMargin,
  useHomeChartCompact,
} from "@/lib/home-chart-margin";
import { homeTooltipPanelStyle } from "@/lib/home-tooltip-style";
import { cn } from "@/lib/utils";

const heatmapLevelStyles = [
  {
    color: "var(--chart-scale-01)",
    fillMode: "pattern",
    pattern: "diagonal-up",
    patternColor: "var(--chart-scale-pattern-color)",
    patternScale: 0.5,
  },
  {
    color: "var(--chart-scale-02)",
    fillMode: "solid",
    pattern: "none",
  },
  {
    color: "var(--chart-scale-03)",
    fillMode: "solid",
    pattern: "none",
  },
  {
    color: "var(--chart-scale-04)",
    fillMode: "solid",
    pattern: "none",
  },
  {
    color: "var(--chart-scale-05)",
    fillMode: "solid",
    pattern: "none",
  },
] as const satisfies HeatmapLevelStyles;

const HOME_CHOROPLETH_ZERO_PATTERN_ID = "home-choropleth-heatmap-0";

const homeChoroplethZeroPattern = (
  <PatternPreset
    color="var(--chart-scale-pattern-color)"
    id={HOME_CHOROPLETH_ZERO_PATTERN_ID}
    preset="diagonal-up"
    scale={0.5}
    tileBackground="var(--chart-scale-01)"
  />
);

/** Maps a numeric value to the shared homepage heatmap level scale (0–4). */
function getHomeHeatmapLevel(value: number | undefined): number {
  if (value === undefined || value <= 0) {
    return 0;
  }
  const scaled = Math.ceil(value / 5);
  if (scaled <= 0) {
    return 0;
  }
  if (scaled === 1) {
    return 1;
  }
  if (scaled === 2) {
    return 2;
  }
  if (scaled === 3) {
    return 3;
  }
  return 4;
}

function getHomeHeatmapLevelColor(level: number): string {
  return heatmapLevelStyles[level]?.color ?? heatmapLevelStyles[0].color;
}

const visitorsByCountry: Record<string, number> = {
  "United States": 18,
  "United Kingdom": 12,
  Germany: 17,
  France: 9,
  Canada: 8,
  Australia: 6,
  Netherlands: 5,
  Brazil: 7,
  India: 11,
  Japan: 4,
  Spain: 3,
  Italy: 6,
  Mexico: 5,
  Poland: 4,
  Sweden: 3,
  "South Africa": 4,
  Argentina: 3,
  Indonesia: 2,
  Philippines: 3,
  Thailand: 2,
};

function getHomeVisitorValue(feat: ChoroplethFeature): number | undefined {
  return visitorsByCountry[feat.properties?.name as string];
}

function getHomeChoroplethFill(feat: ChoroplethFeature): string {
  return getHomeHeatmapLevelColor(
    getHomeHeatmapLevel(getHomeVisitorValue(feat))
  );
}

function getHomeChoroplethPattern(feat: ChoroplethFeature): string | null {
  return getHomeHeatmapLevel(getHomeVisitorValue(feat)) === 0
    ? HOME_CHOROPLETH_ZERO_PATTERN_ID
    : null;
}

function HomeChoroplethTooltipContent({
  feature,
}: {
  feature: ChoroplethFeature;
}) {
  const name = (feature.properties?.name as string) ?? "Unknown";
  const visitors = getHomeVisitorValue(feature);

  return (
    <TooltipContent
      rows={[
        {
          color: getHomeChoroplethFill(feature),
          label: "Visitors",
          value: visitors === undefined ? "0" : visitors,
        },
      ]}
      title={name}
    />
  );
}

function HomeChoropleth({
  aspectRatio = "16 / 9",
  compact,
}: {
  aspectRatio?: string;
  compact: boolean;
}) {
  const { worldData, isLoading } = useWorldDataStandalone();

  if (isLoading) {
    return (
      <span className="animate-pulse text-muted-foreground text-sm">
        Loading map…
      </span>
    );
  }

  if (!worldData) {
    return null;
  }

  return (
    <ChoroplethChart
      aspectRatio={aspectRatio}
      className={cn("w-full", compact ? "min-h-[220px]" : "min-h-0")}
      data={worldData}
      margin={homeChoroplethMargin(compact)}
    >
      <ChoroplethFeatureComponent
        getFeatureColor={getHomeChoroplethFill}
        getFeaturePattern={getHomeChoroplethPattern}
        patterns={homeChoroplethZeroPattern}
      />
      <ChoroplethTooltip
        content={({ feature }) => (
          <HomeChoroplethTooltipContent feature={feature} />
        )}
      />
    </ChoroplethChart>
  );
}

// Radar chart data
const radarMetrics: RadarMetric[] = [
  { key: "speed", label: "Speed" },
  { key: "reliability", label: "Reliability" },
  { key: "comfort", label: "Comfort" },
  { key: "efficiency", label: "Efficiency" },
  { key: "safety", label: "Safety" },
];

const radarData: RadarData[] = [
  {
    label: "Model A",
    values: {
      speed: 85,
      reliability: 78,
      comfort: 92,
      efficiency: 70,
      safety: 88,
    },
  },
  {
    label: "Model B",
    values: {
      speed: 72,
      reliability: 90,
      comfort: 65,
      efficiency: 88,
      safety: 75,
    },
  },
];

// Ring chart data
const ringData: RingData[] = [
  { label: "Organic", value: 4250, maxValue: 5000 },
  { label: "Paid", value: 3120, maxValue: 5000 },
  { label: "Email", value: 2100, maxValue: 5000 },
  { label: "Social", value: 1580, maxValue: 5000 },
];

// Bar chart data - 3 series
const barDataMultiSeries = [
  { month: "Jan", revenue: 12_000, expenses: 8500, profit: 3500 },
  { month: "Feb", revenue: 15_500, expenses: 9200, profit: 6300 },
  { month: "Mar", revenue: 11_000, expenses: 7800, profit: 3200 },
  { month: "Apr", revenue: 18_500, expenses: 10_100, profit: 8400 },
  { month: "May", revenue: 16_800, expenses: 9400, profit: 7400 },
  { month: "Jun", revenue: 21_200, expenses: 11_800, profit: 9400 },
];

// Pie chart data
const pieData: PieData[] = [
  { label: "Category A", value: 35 },
  { label: "Category B", value: 25 },
  { label: "Category C", value: 20 },
  { label: "Category D", value: 20 },
];

const contributionData = getHeatmapDemoData();

export type HomeShowcaseId =
  | "line"
  | "pie"
  | "ring"
  | "bar"
  | "choropleth"
  | "radar"
  | "gauge"
  | "heatmap";

function useShowcaseCompact() {
  return useHomeChartCompact();
}

export function ShowcasePieChart({
  animate = true,
  children,
  compact,
}: {
  animate?: boolean;
  children?: ReactNode;
  compact: boolean;
}) {
  return (
    <PieChart
      data={pieData}
      innerRadius={compact ? 52 : 58}
      size={compact ? 200 : 240}
    >
      <PatternPreset
        color="var(--chart-3)"
        id="home-pie-pattern-1"
        preset="vertical"
        strokeWidth={1.5}
      />
      <PatternPreset
        color="var(--chart-4)"
        id="home-pie-pattern-2"
        preset="diagonal-down"
        strokeWidth={1.5}
      />
      <PieSlice animate={animate} index={0} />
      <PieSlice animate={animate} index={1} />
      <PieSlice animate={animate} fill="url(#home-pie-pattern-1)" index={2} />
      <PieSlice animate={animate} fill="url(#home-pie-pattern-2)" index={3} />
      <PieCenter defaultLabel="Total" />
      {children}
    </PieChart>
  );
}

function ShowcaseBarChart({ compact }: { compact: boolean }) {
  return (
    <BarChart
      aspectRatio={compact ? "5 / 2" : "5 / 2"}
      className={cn("w-full", compact ? "min-h-[120px]" : "min-h-[180px]")}
      data={barDataMultiSeries}
      margin={homeBarChartMargin(compact)}
      xDataKey="month"
    >
      <PatternPreset
        color="var(--chart-1)"
        id="barPattern"
        preset="diagonal-up"
        scale={1.5}
      />
      <Grid horizontal />
      <Bar dataKey="revenue" fill="var(--chart-1)" lineCap="round" />
      <Bar dataKey="expenses" fill="var(--chart-2)" lineCap="round" />
      <Bar dataKey="profit" fill="url(#barPattern)" lineCap="round" />
      {!compact && <BarXAxis />}
      <ChartTooltip panelStyle={homeTooltipPanelStyle} showCrosshair={false} />
    </BarChart>
  );
}

function ShowcaseRadarChart({ compact }: { compact: boolean }) {
  return (
    <RadarChart
      className="max-w-[250px] lg:max-w-[300px]"
      data={radarData}
      metrics={radarMetrics}
    >
      <RadarGrid stroke="var(--chart-grid)" strokeOpacity={1} />
      <RadarAxis stroke="var(--chart-grid)" strokeOpacity={1} />
      <RadarLabels fontSize={compact ? 10 : 11} offset={compact ? 14 : 16} />
      {radarData.map((item, index) => (
        <RadarArea index={index} key={item.label} showGlow={false} />
      ))}
    </RadarChart>
  );
}

function ShowcaseGaugeChart({ compact }: { compact: boolean }) {
  const gaugeSize = compact ? 240 : 300;
  const winRate = 73.6;

  return (
    <Gauge
      activeFill="var(--chart-1)"
      centerValue={winRate}
      defaultLabel="Win rate"
      endAngle={396}
      formatOptions={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
      height={gaugeSize}
      inactiveFillOpacity={0.6}
      minWidth={0}
      needle="line"
      notchCornerRadius={1}
      notchLengthPercent={46}
      ruler={{ position: "outside", ticks: 50, majorEvery: 5 }}
      spacing={36}
      startAngle={144}
      suffix="%"
      totalNotches={80}
      value={winRate}
      width={gaugeSize}
    />
  );
}

function ShowcaseHeatmapChart({ compact }: { compact: boolean }) {
  return (
    <HeatmapInteractionProvider>
      <HeatmapInteractionBoundary className="flex flex-col items-center justify-center gap-4 sm:gap-5">
        <HeatmapChart
          className="w-full"
          data={contributionData}
          gap={2}
          layout="fluid"
          levelStyles={heatmapLevelStyles}
          margin={homeHeatmapMargin(compact)}
        >
          <HeatmapCells cornerRadius={2} inactiveOpacity={0.3} />
          {!compact && <HeatmapXAxis />}
          {!compact && <HeatmapYAxis />}
          <HeatmapTooltip panelStyle={homeTooltipPanelStyle} />
        </HeatmapChart>
        <HeatmapLegend
          align="center"
          cornerRadius={2}
          gap={2}
          levelStyles={heatmapLevelStyles}
        />
      </HeatmapInteractionBoundary>
    </HeatmapInteractionProvider>
  );
}

export function HomeShowcaseChart({ id }: { id: HomeShowcaseId }) {
  const compact = useShowcaseCompact();

  switch (id) {
    case "line":
      return <HomeShowcaseAreaChart />;
    case "pie":
      return <ShowcasePieChart compact={compact} />;
    case "ring":
      return (
        <RingChart
          className="max-w-[200px] md:max-w-[250px] lg:max-w-[300px]"
          data={ringData}
        >
          {ringData.map((item, index) => (
            <Ring index={index} key={item.label} />
          ))}
          <RingCenter defaultLabel="Sessions" />
        </RingChart>
      );
    case "bar":
      return <ShowcaseBarChart compact={compact} />;
    case "choropleth":
      return (
        <HomeChoropleth
          aspectRatio={compact ? "6 / 5" : "5 / 2"}
          compact={compact}
        />
      );
    case "radar":
      return <ShowcaseRadarChart compact={compact} />;
    case "gauge":
      return <ShowcaseGaugeChart compact={compact} />;
    case "heatmap":
      return <ShowcaseHeatmapChart compact={compact} />;
    default:
      return null;
  }
}
