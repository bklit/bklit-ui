/**
 * Violin chart demos, described once: which layers there are and which props
 * they get. The same description is rendered (`violin-chart-layers.tsx`) and
 * printed as code, so copied code always matches the preview. Used by Studio,
 * the docs editor and the gallery.
 */
import type {
  BarLane,
  PatternPresetId,
  ViolinAnimationType,
  ViolinBandwidthRule,
  ViolinDataOptions,
  ViolinForm,
  ViolinKernel,
  ViolinScale,
  ViolinSide,
  ViolinStat,
} from "@bklitui/ui/charts";
import {
  type ViolinDataset,
  type ViolinDatasetId,
  violinDatasetById,
} from "./violin-datasets";

export type ViolinLayout = "full" | "half" | "split" | "raincloud" | "grouped";
/** `"auto"` leaves the prop to the component's default. */
export type ViolinInk = "auto" | "foreground" | "muted" | "background";
export type ViolinStatsPreset = "default" | "all" | "median";

/** What a violin demo can change. The keys are also Studio's URL keys. */
export interface ViolinSettings {
  violinDataset: ViolinDatasetId;
  violinLayout: ViolinLayout;
  violinForm: ViolinForm;
  violinMirror: boolean;
  violinGap: number;
  violinFitAxis: boolean;
  violinBandwidth: ViolinBandwidthRule;
  violinAdjust: number;
  violinKernel: ViolinKernel;
  violinCut: number;
  violinScale: ViolinScale;
  violinResolution: number;
  violinMinSamples: number;
  violinBounded: boolean;
  violinWhisker: "iqr" | "minmax";
  violinFill: string;
  violinCompareFill: string;
  violinRowColors: boolean;
  violinFillOpacity: number;
  violinStroke: ViolinInk;
  violinStrokeWidth: number;
  violinPattern: PatternPresetId;
  violinQuartiles: boolean;
  violinMedianDot: boolean;
  violinMarkColor: ViolinInk;
  violinSparseDots: boolean;
  violinGroupGap: number;
  violinFadedOpacity: number;
  violinAnimationType: ViolinAnimationType;
  violinAnimate: boolean;
  violinMorph: number;
  violinBoxFill: ViolinInk;
  violinBoxWidth: number;
  violinBoxMedian: "tick" | "dot";
  violinBoxOutlined: boolean;
  violinBoxOutliers: boolean;
  violinWhiskerColor: ViolinInk;
  violinPointStyle: "points" | "sticks";
  violinPointColor: ViolinInk;
  violinPointRadius: number;
  violinPointOpacity: number;
  violinCrosshair: boolean;
  violinCategoryPill: boolean;
  violinStats: ViolinStatsPreset;
}

export const VIOLIN_DEFAULTS: ViolinSettings = {
  violinDataset: "latency",
  violinLayout: "full",
  violinForm: "violin",
  violinMirror: false,
  violinGap: 0.3,
  violinFitAxis: false,
  violinBandwidth: "silverman",
  violinAdjust: 1,
  violinKernel: "gaussian",
  violinCut: 2,
  violinScale: "width",
  violinResolution: 128,
  violinMinSamples: 5,
  violinBounded: true,
  violinWhisker: "iqr",
  violinFill: "var(--chart-1)",
  violinCompareFill: "var(--chart-4)",
  violinRowColors: false,
  violinFillOpacity: 0.2,
  violinStroke: "auto",
  violinStrokeWidth: 1.5,
  violinPattern: "none",
  violinQuartiles: false,
  violinMedianDot: false,
  violinMarkColor: "auto",
  violinSparseDots: true,
  violinGroupGap: 4,
  violinFadedOpacity: 0.3,
  violinAnimationType: "swell",
  violinAnimate: true,
  violinMorph: 500,
  violinBoxFill: "auto",
  violinBoxWidth: 1,
  violinBoxMedian: "tick",
  violinBoxOutlined: false,
  violinBoxOutliers: false,
  violinWhiskerColor: "auto",
  violinPointStyle: "points",
  violinPointColor: "auto",
  violinPointRadius: 1.75,
  violinPointOpacity: 0.55,
  violinCrosshair: false,
  violinCategoryPill: true,
  violinStats: "default",
};

/** Layers and shared settings Studio keeps elsewhere in its state. */
export interface ViolinChartOptions extends ViolinSettings {
  orientation: "vertical" | "horizontal";
  box: boolean;
  points: boolean;
  grid: boolean;
  animationDuration: number;
  /** Seed for the samples. Default: 0, the demo data */
  seed: number;
  /** Id for the pattern definitions, unique on the page. */
  patternId: string;
}

export const VIOLIN_OPTION_DEFAULTS: ViolinChartOptions = {
  ...VIOLIN_DEFAULTS,
  orientation: "vertical",
  box: true,
  points: false,
  grid: true,
  animationDuration: 1100,
  seed: 0,
  patternId: "violin-pattern",
};

/** The marks that suit a layout, for when it's picked. */
export function violinLayoutMarks(layout: ViolinLayout) {
  return {
    box: layout !== "split",
    points: layout === "raincloud",
    quartiles: layout === "split",
  };
}

/* ---- Description ---------------------------------------------------------- */

/** A prop that isn't a plain value: what to pass, and how to write it. */
interface Expression {
  code: string;
  value: unknown;
}
type PropValue = string | number | boolean | undefined | Expression;
type LayerProps = Record<string, PropValue>;

export interface ViolinLayer {
  /** Component to render. */
  name: string;
  key: string;
  props: LayerProps;
}

export interface ViolinChartSpec {
  /** Rows before `violinData`. */
  rows: Record<string, unknown>[];
  dataOptions: ViolinDataOptions;
  dataset: ViolinDataset;
  chart: LayerProps;
  layers: ViolinLayer[];
}

/** `undefined` when the component would do the same without the prop. */
function unless<T>(value: T, fallback: T): T | undefined {
  return value === fallback ? undefined : value;
}

const lane = (value: BarLane): Expression => ({
  code: `[${value.join(", ")}]`,
  value,
});

const list = (value: readonly unknown[]): Expression => ({
  code: `[${value.map((v) => JSON.stringify(v)).join(", ")}]`,
  value,
});

function record(value: Record<string, unknown>): Expression {
  const entries = Object.entries(value).map(
    ([key, v]) => `${key}: ${JSON.stringify(v)}`
  );
  return { code: `{ ${entries.join(", ")} }`, value };
}

const INKS: Record<ViolinInk, string | undefined> = {
  auto: undefined,
  foreground: "var(--foreground)",
  muted: "var(--chart-foreground-muted)",
  background: "var(--chart-background)",
};

const ROW_COLORS = [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`);

/** The box plot's margins, wider with a crosshair. Its pill lines its text up
 * with the axis labels: 16px of padding on each side, the 8px gutter to the
 * plot, and 8px to spare. */
function marginFor(
  orientation: "vertical" | "horizontal",
  dataset: ViolinDataset,
  rows: readonly Record<string, unknown>[],
  hasCrosshair: boolean
) {
  const samples = rows.flatMap((row) =>
    Object.values(row).flatMap((v) => (Array.isArray(v) ? (v as number[]) : []))
  );
  const ends = [Math.min(...samples), Math.max(...samples) * 1.2];
  const characters = Math.max(
    ...ends.map((value) => dataset.format.value(value).length)
  );
  const text = characters * 7.6;
  const roundUp = (size: number) => Math.ceil(size / 4) * 4;
  if (!hasCrosshair) {
    return orientation === "vertical"
      ? { top: 16, right: 8, bottom: 40, left: Math.max(56, roundUp(6 + text)) }
      : { top: 8, right: 16, bottom: 40, left: 56 };
  }
  return orientation === "vertical"
    ? { top: 16, right: 12, bottom: 40, left: roundUp(32 + text) }
    : { top: 8, right: roundUp(20 + text / 2), bottom: 40, left: 56 };
}

const STATS: Record<ViolinStatsPreset, readonly ViolinStat[] | undefined> = {
  default: undefined,
  all: ["median", "mean", "quartiles", "range", "count"],
  median: ["median"],
};

interface Lanes {
  side: ViolinSide;
  violin?: BarLane;
  box?: BarLane;
  /** Left out: the points stay inside the violin. */
  points?: BarLane;
}

/** Where each layer sits in a row's slot. */
function lanesFor(
  layout: ViolinLayout,
  orientation: "vertical" | "horizontal",
  isCompared: boolean
): Lanes {
  const isVertical = orientation === "vertical";
  switch (layout) {
    case "half":
      return isVertical
        ? {
            side: "end",
            violin: [0.2, 1],
            box: [0.02, 0.13],
            points: [0, 0.15],
          }
        : {
            side: "start",
            violin: [0, 0.8],
            box: [0.87, 0.98],
            points: [0.85, 1],
          };
    case "raincloud":
      return isVertical
        ? {
            side: "end",
            violin: [0.48, 1],
            box: [0.31, 0.42],
            points: [0, 0.25],
          }
        : {
            side: "start",
            violin: [0, 0.52],
            box: [0.58, 0.69],
            points: [0.75, 1],
          };
    case "split":
      return isCompared
        ? { side: "start", box: [0.8, 0.94] }
        : { side: "end", box: [0.06, 0.2] };
    case "grouped":
      return { side: "both", box: [0.42, 0.58] };
    default:
      return { side: "both" };
  }
}

const LAST_DECIMAL = 1000;
const tidy = (n: number) => Math.round(n * LAST_DECIMAL) / LAST_DECIMAL;

/** The same lanes facing the other way. */
function mirrored({ side, ...lanes }: Lanes): Lanes {
  const flip = (l?: BarLane): BarLane | undefined =>
    l && [tidy(1 - l[1]), tidy(1 - l[0])];
  const sides = { start: "end", end: "start", both: "both" } as const;
  return {
    side: sides[side],
    violin: flip(lanes.violin),
    box: flip(lanes.box),
    points: flip(lanes.points),
  };
}

/** `ViolinBox`'s own lane. */
const INNER_BOX: BarLane = [0.44, 0.56];

/** The box's lane, widened or narrowed around its middle. */
function boxLaneFor(own: BarLane | undefined, width: number) {
  if (width === 1) {
    return own;
  }
  const [from, to] = own ?? INNER_BOX;
  const middle = (from + to) / 2;
  const half = ((to - from) / 2) * width;
  return [
    tidy(Math.max(0, middle - half)),
    tidy(Math.min(1, middle + half)),
  ] as const;
}

interface Series {
  key?: string;
  color: string;
  lanes: Lanes;
  patternId: string;
}

export const isTwoSeriesLayout = (layout: ViolinLayout) =>
  layout === "split" || layout === "grouped";

function seriesOf(o: ViolinChartOptions, dataset: ViolinDataset): Series[] {
  const one = (isCompared: boolean, key?: string): Series => {
    const own = lanesFor(o.violinLayout, o.orientation, isCompared);
    const lanes = o.violinMirror ? mirrored(own) : own;
    return {
      key,
      color: isCompared ? o.violinCompareFill : o.violinFill,
      lanes: { ...lanes, box: boxLaneFor(lanes.box, o.violinBoxWidth) },
      patternId: key ? `${o.patternId}-${key}` : o.patternId,
    };
  };
  return isTwoSeriesLayout(o.violinLayout)
    ? [one(true, dataset.keys[1]), one(false, dataset.keys[0])]
    : [one(false)];
}

export function violinChartSpec(
  options: Partial<ViolinChartOptions>
): ViolinChartSpec {
  const o: ViolinChartOptions = { ...VIOLIN_OPTION_DEFAULTS, ...options };
  const dataset = violinDatasetById(o.violinDataset);
  const series = seriesOf(o, dataset);
  const isTwo = series.length > 1;
  const isBox = o.violinForm === "box";
  const isHorizontal = o.orientation === "horizontal";
  const byRow = o.violinRowColors && !isTwo;
  const format: Expression = {
    code: dataset.format.name,
    value: dataset.format.value,
  };
  const fillOf = (color: string) => unless(color, "var(--chart-line-primary)");
  const shared = (s: Series) => ({
    series: s.key,
    fill: fillOf(s.color),
    colorKey: byRow ? "color" : undefined,
    groupGap: isTwo ? unless(o.violinGroupGap, 4) : undefined,
    fadedOpacity: unless(o.violinFadedOpacity, 0.3),
    animate: unless(o.violinAnimate, true),
  });
  const hasPattern = o.violinPattern !== "none";
  const layer = (name: string, key: string, props: LayerProps) => ({
    name,
    key,
    props,
  });
  const perSeries = (
    show: boolean,
    name: string,
    props: (s: Series) => LayerProps
  ) =>
    show ? series.map((s) => layer(name, `${name}-${s.key}`, props(s))) : [];

  const rows = violinRows(dataset, o.seed, isTwo, byRow);
  const hasCrosshair = o.violinCrosshair && !isBox;
  const layers: ViolinLayer[] = [
    ...perSeries(hasPattern, "PatternPreset", (s) => ({
      id: s.patternId,
      preset: o.violinPattern,
      color: byRow ? "var(--foreground)" : s.color,
      opacity: 0.7,
    })),
    ...(o.grid
      ? [
          layer(
            "Grid",
            "grid",
            isHorizontal
              ? { horizontal: false, vertical: true }
              : { horizontal: true }
          ),
        ]
      : []),
    ...perSeries(true, "Violin", (s) => ({
      ...shared(s),
      side: unless(s.lanes.side, "both"),
      lane: s.lanes.violin && lane(s.lanes.violin),
      form: unless(o.violinForm, "violin"),
      fillOpacity: unless(o.violinFillOpacity, 0.2),
      stroke: INKS[o.violinStroke],
      strokeWidth: unless(o.violinStrokeWidth, 1.5),
      pattern: hasPattern ? `url(#${s.patternId})` : undefined,
      quartiles: unless(o.violinQuartiles, false),
      medianDot: unless(o.violinMedianDot, false),
      markColor: INKS[o.violinMarkColor],
      // Every sample is drawn already.
      sparseDots: unless(o.violinSparseDots && !o.points, true),
      animationType: unless(o.violinAnimationType, "swell"),
    })),
    ...perSeries(o.points && !isBox, "ViolinPoints", (s) => ({
      ...shared(s),
      fill: fillOf(INKS[o.violinPointColor] ?? s.color),
      colorKey: byRow && o.violinPointColor === "auto" ? "color" : undefined,
      variant: unless(o.violinPointStyle, "points"),
      side: s.lanes.points ? undefined : unless(s.lanes.side, "both"),
      lane: s.lanes.points && lane(s.lanes.points),
      radius: unless(o.violinPointRadius, 1.75),
      opacity: unless(o.violinPointOpacity, 0.55),
    })),
    ...perSeries(o.box || isBox, "ViolinBox", (s) => ({
      ...shared(s),
      fill: fillOf(INKS[o.violinBoxFill] ?? s.color),
      colorKey: byRow && o.violinBoxFill === "auto" ? "color" : undefined,
      lane: s.lanes.box && lane(s.lanes.box),
      form: unless(o.violinForm, "violin"),
      stroke: INKS[o.violinWhiskerColor],
      median: unless(o.violinBoxMedian, "tick"),
      outlined: unless(o.violinBoxOutlined, false),
      outliers: isBox ? undefined : unless(o.violinBoxOutliers, false),
    })),
    isHorizontal
      ? layer("BarYAxis", "y-axis", {})
      : layer("YAxis", "y-axis", { formatValue: format }),
    layer("BarXAxis", "x-axis", {
      formatValue: isHorizontal ? format : undefined,
      // Twelve names don't fit side by side on a phone.
      maxLabels:
        !isHorizontal && rows.length > 8
          ? record({ base: 6, sm: 12 })
          : undefined,
    }),
    layer("ViolinTooltip", "tooltip", {
      formatValue: format,
      label: `${dataset.measure} by group`,
      labels: isTwo
        ? record({
            [dataset.keys[1]]: dataset.series[1],
            [dataset.keys[0]]: dataset.series[0],
          })
        : undefined,
      stats: STATS[o.violinStats] && list(STATS[o.violinStats] ?? []),
      showCrosshair: unless(hasCrosshair, false),
      showDatePill: isHorizontal
        ? undefined
        : unless(o.violinCategoryPill, true),
    }),
  ];

  return {
    dataset,
    rows,
    dataOptions: {
      valuesKey: isTwo ? [dataset.keys[1], dataset.keys[0]] : undefined,
      bandwidth: unless(o.violinBandwidth, "silverman"),
      adjust: unless(o.violinAdjust, 1),
      kernel: unless(o.violinKernel, "gaussian"),
      cut: unless(o.violinCut, 2),
      scale: unless(o.violinScale, "width"),
      resolution: unless(o.violinResolution, 128),
      minSamples: unless(o.violinMinSamples, 5),
      bounds: o.violinBounded ? dataset.bounds : undefined,
      whisker: o.violinWhisker === "minmax" ? "minmax" : undefined,
    },
    chart: {
      xDataKey: "name",
      orientation: unless(o.orientation, "vertical"),
      aspectRatio: "auto",
      className: "h-80 sm:h-[400px]",
      margin: record(marginFor(o.orientation, dataset, rows, hasCrosshair)),
      barGap: unless(o.violinGap, 0.2),
      valueDomain: domainOf(o, dataset),
      animationDuration: unless(o.animationDuration, 1100),
      yDomainTweenDuration: unless(o.violinMorph, 500),
    },
    layers,
  };
}

function domainOf(o: ViolinChartOptions, dataset: ViolinDataset) {
  if (o.violinFitAxis) {
    return list(["auto", "auto"]);
  }
  return dataset.domain && list(dataset.domain);
}

function violinRows(
  dataset: ViolinDataset,
  seed: number,
  isTwo: boolean,
  byRow: boolean
): Record<string, unknown>[] {
  return dataset.build(seed + 1).map((row, i) => ({
    name: row.name,
    ...(byRow ? { color: ROW_COLORS[i % ROW_COLORS.length] } : {}),
    ...(isTwo
      ? { [dataset.keys[1]]: row.second, [dataset.keys[0]]: row.first }
      : { values: row.first }),
  }));
}

/* ---- Code ----------------------------------------------------------------- */

const LINE_WIDTH = 78;

const indent = (code: string) =>
  code
    .split("\n")
    .map((line) => (line ? `  ${line}` : line))
    .join("\n");

function printProp(name: string, value: PropValue): string | null {
  if (value === undefined) {
    return null;
  }
  if (value === true) {
    return name;
  }
  if (typeof value === "string") {
    return `${name}="${value}"`;
  }
  return `${name}={${typeof value === "object" ? value.code : value}}`;
}

/** One element, its props on one line when they fit. */
export function printViolinLayer({
  name,
  props,
  children = [],
}: {
  name: string;
  props: LayerProps;
  children?: string[];
}): string {
  const printed = Object.entries(props).flatMap(
    ([key, value]) => printProp(key, value) ?? []
  );
  const oneLine = [`<${name}`, ...printed].join(" ");
  const isLong = oneLine.length > LINE_WIDTH - 4;
  const open = isLong
    ? `<${name}\n${indent(printed.join("\n"))}\n`
    : `${oneLine}${children.length > 0 ? "" : " "}`;
  return children.length > 0
    ? `${open}>\n${indent(children.join("\n"))}\n</${name}>`
    : `${open}/>`;
}

const PLAIN_KEY = /^[a-z_$][\w$]*$/i;
const printKey = (key: string) =>
  PLAIN_KEY.test(key) ? key : JSON.stringify(key);

function printValue(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(printValue).join(", ")}]`;
  }
  return value === Number.POSITIVE_INFINITY
    ? "Number.POSITIVE_INFINITY"
    : JSON.stringify(value);
}

/** `const rows = […]`. `samples` keeps only the first few of each. */
export function printViolinRows(spec: ViolinChartSpec, samples?: number) {
  const rows = spec.rows.map((row) => {
    const fields = Object.entries(row).map(([key, value]) => {
      const isCut =
        samples !== undefined && Array.isArray(value) && value.length > samples;
      const printed = isCut
        ? `[${value.slice(0, samples).join(", ")} /* … */]`
        : printValue(value);
      return `${printKey(key)}: ${printed}`;
    });
    return `  { ${fields.join(", ")} },`;
  });
  return `const rows = [\n${rows.join("\n")}\n];`;
}

/** `const data = violinData(rows, …)`. */
export function printViolinData({ dataOptions }: ViolinChartSpec) {
  const options = Object.entries(dataOptions).flatMap(([key, value]) =>
    value === undefined ? [] : [`${key}: ${printValue(value)}`]
  );
  if (options.length === 0) {
    return "const data = violinData(rows);";
  }
  const oneLine = `const data = violinData(rows, { ${options.join(", ")} });`;
  return oneLine.length <= LINE_WIDTH
    ? oneLine
    : `const data = violinData(rows, {\n${options.map((o) => `  ${o},`).join("\n")}\n});`;
}

export function printViolinFormat({ dataset }: ViolinChartSpec) {
  return `const ${dataset.format.name} = (value: number) => ${dataset.format.code};`;
}

/** The JSX, from `<BarChart>` down. */
export function printViolinChart(spec: ViolinChartSpec) {
  return printViolinLayer({
    name: "BarChart",
    props: { data: { code: "data", value: null }, ...spec.chart },
    children: spec.layers.map(printViolinLayer),
  });
}

/** Every name the printed code imports. */
export function violinImports({ layers }: ViolinChartSpec) {
  return [
    ...new Set(["BarChart", "violinData", ...layers.map(({ name }) => name)]),
  ];
}
