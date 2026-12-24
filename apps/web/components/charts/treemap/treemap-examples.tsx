"use client";

import {
  TREEMAP_DATASETS,
  type TreemapDatasetId,
} from "@bklitui/studio/treemap-demo-data";
import {
  Legend,
  LegendItemComponent,
  LegendLabel,
  LegendMarker,
  LegendValue,
  type TreemapBoundary,
  type TreemapLayout,
  type TreemapNode,
  treemapLegendItems,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import {
  OPTION_SWITCH_SOURCE,
  OptionSwitch,
} from "@/components/charts/treemap/option-switch";
import {
  TreemapDemo,
  type TreemapParts,
  treemapJsx,
  treemapPartsSource,
  treemapSource,
} from "@/components/charts/treemap/treemap-demo";
import {
  treemapDataSource,
  treemapNodeSource,
} from "@/components/charts/treemap/treemap-snippet";
import { snippet } from "@/components/docs/customize/snippet";
import { cn } from "@/lib/utils";

/** Taller than wide on a phone, where a wide treemap would lose its labels. */
const HEIGHT = "h-[26rem] sm:h-[30rem]";
/** Keeps the total clear of the gallery's buttons in the top-right corner. */
const CLEAR_ACTIONS = "w-full pt-6";

const { budget } = TREEMAP_DATASETS;

function chartFor(id: TreemapDatasetId): TreemapParts["chart"] {
  const { data, formatOptions, prefix, suffix } = TREEMAP_DATASETS[id];
  return {
    data,
    formatOptions,
    ...(prefix && { prefix }),
    ...(suffix && { suffix }),
    className: HEIGHT,
  };
}

/** One example: the props are both drawn and printed, so they can't differ. */
function example(
  title: string,
  description: string,
  id: TreemapDatasetId,
  {
    chart,
    ...parts
  }: Omit<TreemapParts, "chart"> & {
    chart?: Partial<TreemapParts["chart"]>;
  } = {}
) {
  const all: TreemapParts = { ...parts, chart: { ...chartFor(id), ...chart } };
  return {
    title: `Treemap Chart - ${title}`,
    description,
    code: treemapSource(all),
    data: treemapDataSource(all.chart.data),
    render: () => (
      <div className={CLEAR_ACTIONS}>
        <TreemapDemo {...all} />
      </div>
    ),
  };
}

/** Body of a component that holds one piece of state above the chart. */
function statefulSource({
  name,
  imports = [],
  setup,
  parts,
  attributes,
  after = "",
  helpers = "",
}: {
  name: string;
  imports?: string[];
  setup: string;
  parts: TreemapParts;
  attributes: string[];
  after?: string;
  helpers?: string;
}) {
  const { chart: _chart, ...rest } = parts;
  const body = treemapJsx(parts, attributes)
    .split("\n")
    .map((line) => `      ${line}`)
    .join("\n");
  return snippet(
    [...treemapPartsSource(rest).names, ...imports],
    `${helpers ? `${helpers}\n\n` : ""}export function ${name}() {
${setup}
${body}${after}
    </div>
  );
}`,
    { extraImports: ['import { useState } from "react";'] }
  ).trimEnd();
}

/* ---- Switching layouts --------------------------------------------------- */

const LAYOUTS: Record<TreemapLayout, string> = {
  squared: "Squared",
  convex: "Convex",
  bubbles: "Bubbles",
};

const heroParts: TreemapParts = { chart: chartFor("budget") };

function TreemapLayoutsChart() {
  const [layout, setLayout] = useState<TreemapLayout>("squared");
  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch
        label="Layout"
        onChange={setLayout}
        options={LAYOUTS}
        value={layout}
      />
      <TreemapDemo {...heroParts} chart={{ ...heroParts.chart, layout }} />
    </div>
  );
}

export const treemapHero = {
  title: "Treemap Chart - Layouts",
  description:
    "One budget as squared cells, convex cells or packed bubbles. Each cell keeps its identity while the layout changes. Click a group to open it",
  code: statefulSource({
    name: "BudgetTreemap",
    imports: ["type TreemapLayout"],
    helpers: `const layouts: Record<TreemapLayout, string> = {
  squared: "Squared",
  convex: "Convex",
  bubbles: "Bubbles",
};`,
    setup: `  const [layout, setLayout] = useState<TreemapLayout>("squared");
  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch label="Layout" onChange={setLayout} options={layouts} value={layout} />`,
    parts: heroParts,
    attributes: ["layout={layout}"],
  }).concat(`\n\n${OPTION_SWITCH_SOURCE}`),
  data: treemapDataSource(budget.data),
  footer: "Yearly budget in millions of dollars",
  render: () => <TreemapLayoutsChart />,
};

/* ---- Boundaries ---------------------------------------------------------- */

const BOUNDARIES: Record<TreemapBoundary, string> = {
  ellipse: "Ellipse",
  circle: "Circle",
  hexagon: "Hexagon",
  rectangle: "Rectangle",
};

const boundaryParts: TreemapParts = {
  chart: { ...chartFor("market"), layout: "convex" },
};

function TreemapBoundaryChart() {
  const [boundary, setBoundary] = useState<TreemapBoundary>("ellipse");
  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch
        label="Boundary"
        onChange={setBoundary}
        options={BOUNDARIES}
        value={boundary}
      />
      <TreemapDemo
        {...boundaryParts}
        chart={{ ...boundaryParts.chart, boundary }}
      />
    </div>
  );
}

const boundaryExample = {
  title: "Treemap Chart - Boundary",
  description:
    "Convex cells fill any convex outline: an ellipse, a circle, a hexagon or a rectangle",
  code: statefulSource({
    name: "MarketTreemap",
    imports: ["type TreemapBoundary"],
    helpers: `const boundaries: Record<TreemapBoundary, string> = {
  ellipse: "Ellipse",
  circle: "Circle",
  hexagon: "Hexagon",
  rectangle: "Rectangle",
};`,
    setup: `  const [boundary, setBoundary] = useState<TreemapBoundary>("ellipse");
  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch label="Boundary" onChange={setBoundary} options={boundaries} value={boundary} />`,
    parts: boundaryParts,
    attributes: ["boundary={boundary}"],
  }).concat(`\n\n${OPTION_SWITCH_SOURCE}`),
  data: treemapDataSource(TREEMAP_DATASETS.market.data),
  render: () => <TreemapBoundaryChart />,
};

/* ---- Linked legend ------------------------------------------------------- */

const legendParts: TreemapParts = {
  chart: { ...chartFor("budget"), layout: "bubbles" },
  groups: { labels: false },
};

function TreemapLegendChart() {
  const items = useMemo(() => treemapLegendItems(budget.data), []);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // A cell's id starts with its group's id.
  const active = items.findIndex(
    ({ id }) => hoveredId === id || hoveredId?.startsWith(`${id} / `)
  );
  return (
    <div className={cn("flex flex-col gap-4", CLEAR_ACTIONS)}>
      <TreemapDemo
        {...legendParts}
        chart={{
          ...legendParts.chart,
          hoveredId,
          onHoverChange: setHoveredId,
        }}
      />
      <Legend
        className="flex-row flex-wrap justify-center gap-x-4 gap-y-1"
        hoveredIndex={active < 0 ? null : active}
        items={items}
        onHoverChange={(index) =>
          setHoveredId(index === null ? null : (items[index]?.id ?? null))
        }
      >
        <LegendItemComponent className="flex items-center gap-1.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
          <LegendValue
            className="text-xs"
            formatValue={(value) => `$${value.toFixed(1)}M`}
            showPercentage
          />
        </LegendItemComponent>
      </Legend>
    </div>
  );
}

const legendExample = {
  title: "Treemap Chart - Legend",
  description:
    "`treemapLegendItems` returns the groups with their colours. Hover either side to highlight the other",
  code: statefulSource({
    name: "BudgetTreemap",
    imports: [
      "treemapLegendItems",
      "Legend",
      "LegendItem",
      "LegendLabel",
      "LegendMarker",
      "LegendValue",
    ],
    helpers: "const items = treemapLegendItems(data);",
    setup: `  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // A cell's id starts with its group's id.
  const active = items.findIndex(
    ({ id }) => hoveredId === id || hoveredId?.startsWith(\`\${id} / \`)
  );
  return (
    <div className="flex w-full flex-col gap-4">`,
    parts: legendParts,
    attributes: ["hoveredId={hoveredId}", "onHoverChange={setHoveredId}"],
    after: `
      <Legend
        className="flex-row flex-wrap justify-center gap-x-4 gap-y-1"
        hoveredIndex={active < 0 ? null : active}
        items={items}
        onHoverChange={(index) =>
          setHoveredId(index === null ? null : items[index].id)
        }
      >
        <LegendItem className="flex items-center gap-1.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
          <LegendValue
            className="text-xs"
            formatValue={(value) => \`$\${value.toFixed(1)}M\`}
            showPercentage
          />
        </LegendItem>
      </Legend>`,
  }),
  data: treemapDataSource(budget.data),
  render: () => <TreemapLegendChart />,
};

/* ---- New data ------------------------------------------------------------ */

type Quarter = "q1" | "q2" | "q3" | "q4";

const QUARTERS: Record<Quarter, string> = {
  q1: "Q1",
  q2: "Q2",
  q3: "Q3",
  q4: "Q4",
};

/** Cloud cost, $K: one value per quarter. */
const CLOUD_COST: Record<string, Record<string, readonly number[]>> = {
  Compute: {
    "API servers": [62, 71, 84, 58],
    Workers: [38, 44, 52, 61],
    "Build runners": [21, 26, 24, 29],
    GPU: [9, 34, 72, 96],
  },
  Storage: {
    "Object storage": [31, 36, 42, 49],
    Backups: [18, 20, 23, 14],
    "Block volumes": [15, 14, 16, 17],
  },
  Database: {
    Primary: [44, 46, 51, 53],
    Replicas: [22, 28, 39, 41],
    Cache: [12, 15, 14, 19],
  },
  Network: {
    CDN: [26, 33, 29, 45],
    "Load balancers": [11, 12, 13, 13],
    "Data transfer": [17, 25, 21, 30],
  },
};

const cloudCost = (quarter: Quarter): TreemapNode => ({
  name: "Cloud cost",
  children: Object.entries(CLOUD_COST).map(([name, rows]) => ({
    name,
    children: Object.entries(rows).map(([leaf, values]) => ({
      name: leaf,
      value: values[Object.keys(QUARTERS).indexOf(quarter)] ?? 0,
    })),
  })),
});

const COST_BY_QUARTER: Record<Quarter, TreemapNode> = {
  q1: cloudCost("q1"),
  q2: cloudCost("q2"),
  q3: cloudCost("q3"),
  q4: cloudCost("q4"),
};

const quarterParts: TreemapParts = {
  chart: {
    data: COST_BY_QUARTER.q1,
    sort: false,
    prefix: "$",
    suffix: "K",
    className: HEIGHT,
  },
};

function TreemapQuartersChart() {
  const [quarter, setQuarter] = useState<Quarter>("q1");
  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch
        label="Quarter"
        onChange={setQuarter}
        options={QUARTERS}
        value={quarter}
      />
      <TreemapDemo
        {...quarterParts}
        chart={{ ...quarterParts.chart, data: COST_BY_QUARTER[quarter] }}
      />
    </div>
  );
}

const quartersExample = {
  title: "Treemap Chart - Changing data",
  description:
    "Cells grow, shrink and count to their new values. `sort={false}` keeps every cell next to the same neighbours",
  code: statefulSource({
    name: "CloudCostTreemap",
    imports: ["type TreemapNode"],
    helpers: `const quarters = { q1: "Q1", q2: "Q2", q3: "Q3", q4: "Q4" };
type Quarter = keyof typeof quarters;`,
    setup: `  const [quarter, setQuarter] = useState<Quarter>("q1");
  const data = costByQuarter[quarter];
  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch label="Quarter" onChange={setQuarter} options={quarters} value={quarter} />`,
    parts: quarterParts,
    attributes: [],
  }).concat(`\n\n${OPTION_SWITCH_SOURCE}`),
  data: `const costByQuarter: Record<Quarter, TreemapNode> = {
${Object.entries(COST_BY_QUARTER)
  .map(([quarter, data]) => `  ${quarter}: ${treemapNodeSource(data, "  ")},`)
  .join("\n")}
};`,
  render: () => <TreemapQuartersChart />,
};

/* ---- Gallery order ------------------------------------------------------- */

export const treemapExamples = [
  example(
    "Drill-down",
    "Four levels of folders, two at a time. Click one to open it and use the path above to go back. Arrow keys, Enter and Escape work too",
    "disk",
    { chart: { levels: 2 } }
  ),
  example(
    "Convex",
    "Cells with straight edges and no long, thin slivers, so sizes are easier to compare",
    "market",
    { chart: { layout: "convex" } }
  ),
  boundaryExample,
  example(
    "Contours",
    "Lines inside each cell, like height on a map: the larger the value, the more lines",
    "electricity",
    {
      chart: { layout: "convex" },
      contours: { lines: 8 },
      labels: { maxSize: 20 },
    }
  ),
  example(
    "Bubbles",
    "Packed circles with an outline that follows each group",
    "bundle",
    { chart: { layout: "bubbles" } }
  ),
  example(
    "Bubble contours",
    "Bubbles with rings by size and an outline without a fill",
    "database",
    {
      chart: { layout: "bubbles" },
      groups: { background: false },
      contours: { by: "size", lines: 7 },
    }
  ),
  legendExample,
  quartersExample,
  example(
    "Patterns",
    "A pattern per group, so colour isn't the only thing that tells them apart",
    "budget",
    { cells: { fill: "pattern" } }
  ),
  example(
    "Outline",
    "Outlined cells with wider gaps between groups",
    "budget",
    {
      chart: { layout: "convex", groupGap: 16 },
      cells: { fill: "outline", radius: 10 },
    }
  ),
  example(
    "Colour by value",
    "One colour that gets stronger with the value, for a single level of data",
    "electricity",
    { chart: { colorBy: "value" }, labels: { maxSize: 24 } }
  ),
  example(
    "Mono",
    "Shades of the text colour with square corners and tight gaps",
    "bundle",
    {
      chart: { colorBy: "mono", gap: 1, groupGap: 6 },
      cells: { radius: 0 },
    }
  ),
  example(
    "Many cells",
    "147 countries in an ellipse. Small cells drop their label and keep their tooltip",
    "population",
    { chart: { layout: "convex", boundary: "ellipse", gap: 2 } }
  ),
];
