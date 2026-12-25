"use client";

import {
  ChoroplethChart,
  ChoroplethFeatureComponent,
  ChoroplethTooltip,
  GanttAxis,
  GanttBars,
  GanttChart,
  type GanttConfig,
  GanttDependencies,
  GanttGrid,
  GanttLabels,
  GanttToday,
  GanttTooltip,
  GlobeChart,
  GlobeFeature,
  GlobeSphere,
  GlobeTooltip,
  GlobeViewToggle,
  GlobeZoomControls,
  HeatmapCells,
  HeatmapChart,
  HeatmapInteractionProvider,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
  SankeyChart,
  SankeyLink,
  SankeyNode,
  SankeyTooltip,
  SunburstCenter,
  SunburstChart,
  SunburstLabels,
  SunburstSegment,
  TreemapCells,
  TreemapChart,
  TreemapGroups,
  TreemapLabels,
  TreemapTooltip,
} from "@bklitui/ui/charts";
import {
  countryVisitors,
  GLOBE_SAMPLE_CITIES,
  visitorScale,
} from "@/components/docs/globe-sample-data";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";
import { BUDGET, COMMITS, FLOW, RELEASE, RELEASE_DAY } from "./cases";
import { type CaseProps, type LabCase, Versions } from "./lab-case";

const SANKEY_MARGIN = { top: 12, right: 72, bottom: 12, left: 60 };

function FlowCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={SankeyChart}
      chart={{ data: FLOW, margin: SANKEY_MARGIN }}
      text={{
        label: "Where visitors come from and end up",
        valueLabel: "Sessions",
      }}
    >
      <SankeyLink />
      <SankeyNode showValueLabels={false} />
      <SankeyTooltip />
    </Versions>
  );
}

interface Branch {
  name: string;
  children?: Branch[];
}
const namesOf = (node: Branch): string[] =>
  (node.children ?? []).flatMap((child) => [child.name, ...namesOf(child)]);
const BUDGET_NAMES = namesOf(BUDGET);
const formatThousands = (value: number) => `$${value}K`;
const BUDGET_TEXT = {
  formatValue: formatThousands,
  label: "Budget by team",
  rowLabel: "Team",
  valueLabel: "Budget",
};

function SunburstCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={SunburstChart}
      chart={{ className: "mx-auto", data: BUDGET, size: 300 }}
      text={BUDGET_TEXT}
    >
      {BUDGET_NAMES.map((name, index) => (
        <SunburstSegment index={index} key={name} />
      ))}
      <SunburstCenter />
      <SunburstLabels />
    </Versions>
  );
}

function TreemapCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={TreemapChart}
      chart={{ data: BUDGET, prefix: "$", suffix: "K" }}
      text={{ ...BUDGET_TEXT, label: "Budget by team, as a treemap" }}
    >
      <TreemapGroups />
      <TreemapCells />
      <TreemapLabels />
      <TreemapTooltip />
    </Versions>
  );
}

function HeatmapCase(props: CaseProps) {
  return (
    <HeatmapInteractionProvider>
      <Versions
        {...props}
        Chart={HeatmapChart}
        chart={{ data: COMMITS, layout: "fluid" as const }}
        text={{ label: "Commits per day", valueLabel: "Commits" }}
      >
        <HeatmapCells />
        <HeatmapXAxis />
        <HeatmapYAxis />
        <HeatmapTooltip />
      </Versions>
    </HeatmapInteractionProvider>
  );
}

const GANTT_CONFIG: GanttConfig = {
  active: { color: "var(--chart-1)", label: "In progress" },
  done: { color: "var(--chart-2)", label: "Done" },
  planned: { color: "var(--chart-3)", label: "Planned" },
};

function GanttCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={GanttChart<(typeof RELEASE)[number]>}
      chart={{ config: GANTT_CONFIG, data: RELEASE, today: RELEASE_DAY }}
      text={{ label: "Release plan" }}
    >
      <GanttLabels title="Task" />
      <GanttAxis position="top" />
      <GanttToday />
      <GanttGrid />
      <GanttDependencies />
      <GanttBars />
      <GanttAxis position="bottom" />
      <GanttTooltip />
    </Versions>
  );
}

const REGIONS = [...new Set(GLOBE_SAMPLE_CITIES.map(({ country }) => country))]
  .map((name) => ({ name, value: countryVisitors(name) ?? 0 }))
  .sort((a, b) => b.value - a.value);
const VISITORS = new Map(REGIONS.map(({ name, value }) => [name, value]));
const SCALE = visitorScale(REGIONS.map(({ name }) => name));

interface NamedShape {
  properties?: { name?: unknown } | null;
}

const visitorsTo = ({ properties }: NamedShape) =>
  VISITORS.get(String(properties?.name));
const colorOf = (feature: NamedShape) =>
  SCALE.colorFor(visitorsTo(feature) ?? null);

function ChoroplethCase(props: CaseProps) {
  const { worldData } = useWorldDataStandalone();
  return worldData ? (
    <Versions
      {...props}
      Chart={ChoroplethChart}
      chart={{ data: worldData }}
      text={{ label: "Visitors by country", rowLabel: "Country" }}
    >
      <ChoroplethFeatureComponent getFeatureColor={colorOf} />
      <ChoroplethTooltip getFeatureValue={visitorsTo} valueLabel="Visitors" />
    </Versions>
  ) : null;
}

function GlobeCase(props: CaseProps) {
  const { worldData } = useWorldDataStandalone();
  return worldData ? (
    <Versions
      {...props}
      Chart={GlobeChart}
      chart={{ autoRotate: false as const, clickToZoom: true, data: worldData }}
      text={{ label: "Visitors around the world", rowLabel: "Country" }}
    >
      <GlobeSphere />
      <GlobeFeature getFeatureColor={colorOf} />
      <GlobeTooltip getFeatureValue={visitorsTo} valueLabel="Visitors" />
      <GlobeViewToggle />
      <GlobeZoomControls />
    </Versions>
  ) : null;
}

export const STRUCTURE_CASES: LabCase[] = [
  {
    id: "sankey",
    title: "Sankey",
    note: "One row per link",
    Chart: FlowCase,
  },
  {
    id: "sunburst",
    title: "Sunburst",
    note: "Every ring, with each part's parent",
    Chart: SunburstCase,
  },
  {
    id: "treemap",
    title: "Treemap",
    note: "Keeps its own keyboard support, where Enter opens a group",
    Chart: TreemapCase,
  },
  {
    id: "heatmap",
    title: "Heatmap",
    note: "Left and Right move a week, Up and Down a day",
    Chart: HeatmapCase,
  },
  {
    id: "gantt",
    title: "Gantt",
    note: "Dates, progress and what each task waits for",
    Chart: GanttCase,
  },
  {
    id: "choropleth",
    title: "Choropleth",
    note: "Values are read through the map's tooltip",
    Chart: ChoroplethCase,
  },
  {
    id: "globe",
    title: "Globe",
    note: "Arrow keys fly to each country, busiest first",
    Chart: GlobeCase,
  },
];
