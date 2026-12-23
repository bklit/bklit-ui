"use client";

import {
  Legend,
  LegendItemComponent,
  LegendLabel,
  LegendMarker,
  LegendValue,
  TreemapBreadcrumb,
  TreemapCells,
  TreemapChart,
  TreemapContours,
  TreemapGroups,
  TreemapLabels,
  type TreemapNode,
  TreemapTooltip,
  treemapLegendItems,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import {
  OPTION_SWITCH_SOURCE,
  OptionSwitch,
} from "@/components/charts/treemap/option-switch";
import type { Recipe } from "@/lib/recipes/types";

const PLOT_CLASS = "h-[24rem] sm:h-[28rem]";

/* -------------------------------------------------------------------------- */
/* Bundle size                                                                */
/* -------------------------------------------------------------------------- */

type BundleSize = "minified" | "gzip";

const BUNDLE_SIZES: Record<BundleSize, string> = {
  minified: "Minified",
  gzip: "Gzip",
};

/** The largest module to ship, in kB. */
const BUNDLE_LIMIT: Record<BundleSize, number> = { minified: 70, gzip: 20 };

const OVER_LIMIT =
  "color-mix(in oklab, var(--destructive) 75%, var(--background))";

/** Module: [minified, gzip], in kB. */
const BUNDLE: Record<string, Record<string, readonly [number, number]>> = {
  "react-dom": {
    client: [172, 54],
    server: [31, 10],
    scheduler: [10, 4],
  },
  app: {
    dashboard: [74, 17],
    settings: [48, 12],
    billing: [39, 10],
    onboarding: [26, 7],
    auth: [21, 6],
  },
  editor: {
    model: [66, 21],
    view: [57, 17],
    commands: [28, 8],
    history: [11, 4],
  },
  charts: {
    shapes: [44, 14],
    scales: [30, 10],
    tooltip: [23, 7],
    axes: [18, 6],
  },
  vendor: {
    "date-fns": [36, 9],
    zod: [52, 14],
    "query-core": [27, 8],
    clsx: [2, 1],
  },
  icons: { outline: [64, 11], solid: [22, 5] },
};

function bundleTree(size: BundleSize): TreemapNode {
  const index = size === "minified" ? 0 : 1;
  return {
    name: "Bundle",
    children: Object.entries(BUNDLE).map(([name, modules]) => ({
      name,
      children: Object.entries(modules).map(([module, sizes]) => ({
        name: module,
        value: sizes[index],
        ...(sizes[index] > BUNDLE_LIMIT[size] && {
          color: OVER_LIMIT,
        }),
      })),
    })),
  };
}

const BUNDLE_TREES: Record<BundleSize, TreemapNode> = {
  minified: bundleTree("minified"),
  gzip: bundleTree("gzip"),
};

function BundleTreemap() {
  const [size, setSize] = useState<BundleSize>("minified");
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <OptionSwitch
          label="Size"
          onChange={setSize}
          options={BUNDLE_SIZES}
          value={size}
        />
        <span className="flex items-center gap-2 text-muted-foreground text-xs tabular-nums">
          <span className="size-2.5 rounded-xs bg-destructive/75" />
          Over {BUNDLE_LIMIT[size]} kB
        </span>
      </div>
      <TreemapChart
        className={PLOT_CLASS}
        colorBy="mono"
        data={BUNDLE_TREES[size]}
        gap={2}
        suffix=" kB"
      >
        <TreemapBreadcrumb />
        <TreemapGroups />
        <TreemapCells radius={3} />
        <TreemapLabels />
        <TreemapTooltip />
      </TreemapChart>
    </div>
  );
}

const BUNDLE_SOURCE = `"use client";

import { useMemo, useState } from "react";
import {
  TreemapBreadcrumb,
  TreemapCells,
  TreemapChart,
  TreemapGroups,
  TreemapLabels,
  type TreemapNode,
  TreemapTooltip,
} from "@/components/charts/treemap";

const sizes = { minified: "Minified", gzip: "Gzip" };
type Size = keyof typeof sizes;

interface Package {
  name: string;
  modules: { name: string; minified: number; gzip: number }[];
}

// The largest module you want to ship, in kB.
const limit: Record<Size, number> = { minified: 70, gzip: 20 };
const overLimit = "color-mix(in oklab, var(--destructive) 75%, var(--background))";

function toTree(packages: Package[], size: Size): TreemapNode {
  return {
    name: "Bundle",
    children: packages.map(({ name, modules }) => ({
      name,
      children: modules.map((module) => ({
        name: module.name,
        value: module[size],
        ...(module[size] > limit[size] && { color: overLimit }),
      })),
    })),
  };
}

export function BundleTreemap({ packages }: { packages: Package[] }) {
  const [size, setSize] = useState<Size>("minified");
  const data = useMemo(() => toTree(packages, size), [packages, size]);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <OptionSwitch label="Size" onChange={setSize} options={sizes} value={size} />
        <span className="flex items-center gap-2 text-muted-foreground text-xs tabular-nums">
          <span className="size-2.5 rounded-xs bg-destructive/75" />
          Over {limit[size]} kB
        </span>
      </div>
      <TreemapChart
        className="${PLOT_CLASS}"
        colorBy="mono"
        data={data}
        gap={2}
        suffix=" kB"
      >
        <TreemapBreadcrumb />
        <TreemapGroups />
        <TreemapCells radius={3} />
        <TreemapLabels />
        <TreemapTooltip />
      </TreemapChart>
    </div>
  );
}

${OPTION_SWITCH_SOURCE}
`;

export const treemapBundleSize: Recipe = {
  id: "treemap-bundle-size",
  title: "Bundle size",
  category: "treemaps",
  description:
    "Every module of a bundle by size, with the ones over your limit in red. Click a package to open it.",
  look: "a squared treemap in shades of the text colour, one group per package and one cell per module. Only modules over the size limit are coloured, in the destructive colour, so they stand out at once. A Minified / Gzip switch above the chart moves every cell to its new size, and a small key beside it names the limit. The path above the cells shows the open package and its total.",
  charts: [
    {
      id: "treemap",
      label: "Treemap",
      rootComponent: "TreemapChart",
      Preview: BundleTreemap,
      install: ["treemap-chart"],
      steps: [
        "Shape the data as packages with modules: `{ name, children: [{ name, children: [{ name, value }] }] }`, with `value` in kB.",
        'On `<TreemapChart>` set `colorBy="mono"`, `gap={2}` and `suffix=" kB"`, and give it a height with `className`.',
        "Add a `color`, such as `color-mix(in oklab, var(--destructive) 75%, var(--background))`, to every module whose size is over the limit. A colour in the data wins over `colorBy`.",
        "Keep the selected size (`minified` or `gzip`) in state above the chart and rebuild `data` from it with `useMemo`. Keep the names the same, so each cell moves instead of being replaced.",
        "Add `<TreemapBreadcrumb />` first, so people can go back after opening a package, then `<TreemapGroups />`, `<TreemapCells radius={3} />`, `<TreemapLabels />` and `<TreemapTooltip />`.",
        "Put the switch and a key for the limit in one row above the chart.",
      ],
      code: BUNDLE_SOURCE,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Market map                                                                 */
/* -------------------------------------------------------------------------- */

type MarketMeasure = "value" | "revenue";

const MARKET_MEASURES: Record<MarketMeasure, string> = {
  value: "Market value",
  revenue: "Revenue",
};

/** Company: [market value, yearly revenue], rounded, in billions of dollars. */
const MARKET: Record<string, Record<string, readonly [number, number]>> = {
  Technology: {
    Nvidia: [4300, 187],
    Microsoft: [3700, 294],
    Apple: [3600, 416],
    Broadcom: [1500, 64],
    Oracle: [620, 59],
  },
  Communication: {
    Alphabet: [2900, 385],
    Meta: [1700, 189],
    Netflix: [490, 43],
    "T-Mobile": [260, 86],
    Verizon: [175, 137],
  },
  Consumer: {
    Amazon: [2400, 691],
    Tesla: [1300, 96],
    Walmart: [820, 703],
    Costco: [410, 275],
    "Home Depot": [390, 166],
  },
  Financials: {
    Berkshire: [1060, 372],
    JPMorgan: [850, 180],
    Visa: [660, 40],
    Mastercard: [510, 31],
    "Bank of America": [380, 107],
  },
  "Health care": {
    "Eli Lilly": [730, 59],
    "J&J": [440, 92],
    AbbVie: [390, 60],
    UnitedHealth: [310, 435],
    Merck: [220, 64],
  },
};

function marketTree(measure: MarketMeasure): TreemapNode {
  const index = measure === "value" ? 0 : 1;
  return {
    name: MARKET_MEASURES[measure],
    children: Object.entries(MARKET).map(([name, companies]) => ({
      name,
      children: Object.entries(companies).map(([company, values]) => ({
        name: company,
        value: values[index] * 1e9,
      })),
    })),
  };
}

const MARKET_TREES: Record<MarketMeasure, TreemapNode> = {
  value: marketTree("value"),
  revenue: marketTree("revenue"),
};

const compactDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumSignificantDigits: 3,
});

function MarketMap() {
  const [measure, setMeasure] = useState<MarketMeasure>("value");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const data = MARKET_TREES[measure];
  const sectors = useMemo(
    () => treemapLegendItems(data, { sort: false }),
    [data]
  );
  // A cell's id starts with its sector's id.
  const active = sectors.findIndex(
    ({ id }) => hoveredId === id || hoveredId?.startsWith(`${id} / `)
  );
  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch
        label="Measure"
        onChange={setMeasure}
        options={MARKET_MEASURES}
        value={measure}
      />
      <TreemapChart
        className={PLOT_CLASS}
        data={data}
        fade={0.2}
        formatOptions={{ notation: "compact", maximumSignificantDigits: 3 }}
        hoveredId={hoveredId}
        layout="convex"
        onHoverChange={setHoveredId}
        prefix="$"
        sort={false}
      >
        <TreemapBreadcrumb />
        <TreemapGroups labels={false} />
        <TreemapCells />
        <TreemapContours />
        <TreemapLabels />
        <TreemapTooltip />
      </TreemapChart>
      <Legend
        className="flex-row flex-wrap justify-center gap-x-4 gap-y-1"
        hoveredIndex={active < 0 ? null : active}
        items={sectors}
        onHoverChange={(index) =>
          setHoveredId(index === null ? null : (sectors[index]?.id ?? null))
        }
      >
        <LegendItemComponent className="flex items-center gap-1.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
          <LegendValue
            className="text-xs"
            formatValue={(value) => compactDollars.format(value)}
          />
        </LegendItemComponent>
      </Legend>
    </div>
  );
}

const MARKET_SOURCE = `"use client";

import { useMemo, useState } from "react";
import {
  Legend,
  LegendItem,
  LegendLabel,
  LegendMarker,
  LegendValue,
} from "@/components/charts/legend";
import {
  TreemapBreadcrumb,
  TreemapCells,
  TreemapChart,
  TreemapContours,
  TreemapGroups,
  TreemapLabels,
  type TreemapNode,
  TreemapTooltip,
  treemapLegendItems,
} from "@/components/charts/treemap";

const measures = { value: "Market value", revenue: "Revenue" };
type Measure = keyof typeof measures;

interface Sector {
  name: string;
  companies: { name: string; value: number; revenue: number }[];
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumSignificantDigits: 3,
});

function toTree(sectors: Sector[], measure: Measure): TreemapNode {
  return {
    name: measures[measure],
    children: sectors.map(({ name, companies }) => ({
      name,
      children: companies.map((company) => ({
        name: company.name,
        value: company[measure],
      })),
    })),
  };
}

export function MarketMap({ sectors }: { sectors: Sector[] }) {
  const [measure, setMeasure] = useState<Measure>("value");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const data = useMemo(() => toTree(sectors, measure), [sectors, measure]);
  const items = useMemo(() => treemapLegendItems(data, { sort: false }), [data]);
  // A cell's id starts with its sector's id.
  const active = items.findIndex(
    ({ id }) => hoveredId === id || hoveredId?.startsWith(\`\${id} / \`)
  );

  return (
    <div className="flex w-full flex-col gap-4">
      <OptionSwitch
        label="Measure"
        onChange={setMeasure}
        options={measures}
        value={measure}
      />
      <TreemapChart
        className="${PLOT_CLASS}"
        data={data}
        fade={0.2}
        formatOptions={{ notation: "compact", maximumSignificantDigits: 3 }}
        hoveredId={hoveredId}
        layout="convex"
        onHoverChange={setHoveredId}
        prefix="$"
        sort={false}
      >
        <TreemapBreadcrumb />
        <TreemapGroups labels={false} />
        <TreemapCells />
        <TreemapContours />
        <TreemapLabels />
        <TreemapTooltip />
      </TreemapChart>
      <Legend
        className="flex-row flex-wrap justify-center gap-x-4 gap-y-1"
        hoveredIndex={active < 0 ? null : active}
        items={items}
        onHoverChange={(index) =>
          setHoveredId(index === null ? null : (items[index]?.id ?? null))
        }
      >
        <LegendItem className="flex items-center gap-1.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
          <LegendValue
            className="text-xs"
            formatValue={(value) => dollars.format(value)}
          />
        </LegendItem>
      </Legend>
    </div>
  );
}

${OPTION_SWITCH_SOURCE}
`;

export const treemapMarketMap: Recipe = {
  id: "treemap-market-map",
  title: "Market map",
  category: "treemaps",
  description:
    "Companies by sector in convex cells with contour lines. Switch from market value to revenue and watch the sectors trade places.",
  look: "a convex treemap with one colour per sector and one cell per company, like a relief map: fine contour lines inside each cell, and more of them in larger cells. A Market value / Revenue switch above the chart moves every company to its new size while it stays next to the same neighbours. A legend under the chart lists each sector with its total, and hovering a cell or a legend row highlights the other.",
  charts: [
    {
      id: "treemap",
      label: "Treemap",
      rootComponent: "TreemapChart",
      Preview: MarketMap,
      install: ["treemap-chart", "legend"],
      steps: [
        "Shape the data as sectors with companies: `{ name, children: [{ name, children: [{ name, value }] }] }`.",
        'On `<TreemapChart>` set `layout="convex"`, `sort={false}`, `prefix="$"` and `formatOptions={{ notation: "compact", maximumSignificantDigits: 3 }}`, and give it a height with `className`. `sort={false}` keeps every company next to the same neighbours when the values change. Add `fade={0.2}` so smaller companies stay visible on a dark background.',
        "Add `<TreemapContours />` after `<TreemapCells />`, and set `labels={false}` on `<TreemapGroups>`, since the legend names the sectors.",
        "Keep the selected measure in state above the chart and rebuild `data` from it with `useMemo`.",
        "Build the legend with `treemapLegendItems(data, { sort: false })`. Share hover through state: pass `hoveredId` and `onHoverChange` to `<TreemapChart>`, and find the legend's `hoveredIndex` as the item whose `id` starts the hovered cell's id.",
      ],
      code: MARKET_SOURCE,
    },
  ],
};
