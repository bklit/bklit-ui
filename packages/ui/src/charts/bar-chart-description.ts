import type { LineConfig } from "./chart-context";
import {
  type ChartDescription,
  type ChartRow,
  type ChartText,
  countFmt,
  describeAxisChart,
  describeRows,
  humanizeKey,
  most,
  NO_DATA,
  plural,
} from "./chart-description";

interface NamedText extends ChartText {
  rowLabel: string;
}

interface Step {
  name: string;
  start: number;
  end: number;
  isTotal: boolean;
}

function describeSteps(
  data: readonly Step[],
  { formatValue, maxRows, rowLabel }: NamedText
): ChartDescription {
  const signed = (value: number) =>
    value > 0 ? `+${formatValue(value)}` : formatValue(value);
  const changes = data
    .filter(({ isTotal }) => !isTotal)
    .map(({ end, name, start }) => ({ name, change: end - start }));
  const rise = most(changes, ({ change }) => change);
  const fall = most(changes, ({ change }) => -change);
  const first = data[0];
  const last = data.at(-1);
  const sentences =
    first && last
      ? [
          `Waterfall chart from ${first.name} ${formatValue(first.end)} to ${last.name} ${formatValue(last.end)}.`,
        ]
      : ["Waterfall chart with no data."];
  if (rise && rise.change > 0) {
    sentences.push(`Largest increase, ${rise.name} ${signed(rise.change)}.`);
  }
  if (fall && fall.change < 0) {
    sentences.push(`Largest decrease, ${fall.name} ${signed(fall.change)}.`);
  }
  return describeRows({
    title: "Waterfall chart",
    rowLabel,
    columns: [
      { key: "change", label: "Change" },
      { key: "total", label: "Running total" },
    ],
    rows: data.map((step) => ({
      header: step.name,
      cells: [
        step.isTotal ? "Total" : signed(step.end - step.start),
        formatValue(step.end),
      ],
    })),
    summary: sentences.join(" "),
    noun: "steps",
    maxRows,
  });
}

interface Spread {
  name: string;
  median: number;
  q1: number;
  q3: number;
  min: number;
  max: number;
  count: number;
  /** Left out for charts that don't mark any. */
  outliers?: number[];
}

function describeSpread(
  kind: string,
  data: readonly Spread[],
  { formatValue, maxRows, rowLabel }: NamedText
): ChartDescription {
  const hasOutliers = data.some(({ outliers }) => outliers);
  const known = data.filter(({ median }) => Number.isFinite(median));
  const cell = (value: number) =>
    Number.isFinite(value) ? formatValue(value) : NO_DATA;
  const extreme = (sign: number) => {
    const row = most(known, ({ median }) => sign * median);
    return row ? `${row.name} ${formatValue(row.median)}` : "";
  };
  const widest = most(known, ({ q1, q3 }) => q3 - q1);
  return describeRows({
    title: kind,
    rowLabel,
    columns: [
      { key: "median", label: "Median" },
      { key: "q1", label: "Lower quartile" },
      { key: "q3", label: "Upper quartile" },
      { key: "min", label: "Low" },
      { key: "max", label: "High" },
      ...(hasOutliers ? [{ key: "outliers", label: "Outliers" }] : []),
      { key: "count", label: "Samples" },
    ],
    rows: data.map((row) => ({
      header: row.name,
      cells: [
        ...[row.median, row.q1, row.q3, row.min, row.max].map(cell),
        ...(hasOutliers
          ? [row.outliers?.map(formatValue).join(", ") || "None"]
          : []),
        countFmt.format(row.count),
      ],
    })),
    summary: widest
      ? `${kind} of ${plural(data.length, "group")}. Highest median, ${extreme(1)}. Lowest median, ${extreme(-1)}. Widest middle half, ${widest.name}, ${formatValue(widest.q1)} to ${formatValue(widest.q3)}.`
      : `${kind} with no data.`,
    noun: "groups",
    maxRows,
  });
}

const VIOLIN_KEY = /^(.*?)violinHigh$/i;

/** One row per violin: several series put several in a category. */
function violinSpreads(
  data: readonly ChartRow[],
  keys: readonly string[],
  nameOf: (row: ChartRow) => string,
  names: Record<string, string> = {}
): Spread[] {
  const series = keys.flatMap((key) => VIOLIN_KEY.exec(key)?.[1] ?? []);
  return data.flatMap((row) =>
    series.map((prefix) => {
      const field = (name: string) =>
        row[
          prefix ? prefix + name : name.charAt(0).toLowerCase() + name.slice(1)
        ];
      const samples = (field("ViolinSamples") as number[] | undefined) ?? [];
      const label = names[prefix] ?? humanizeKey(prefix);
      return {
        name: prefix ? `${nameOf(row)}, ${label}` : nameOf(row),
        median: Number(field("BoxMedian")),
        q1: Number(field("BoxQ1")),
        q3: Number(field("BoxQ3")),
        min: samples[0] ?? Number.NaN,
        max: samples.at(-1) ?? Number.NaN,
        count: samples.length,
      };
    })
  );
}

/**
 * Waterfalls, box plots and violins are bar charts of derived fields, which
 * mean nothing read out one by one. Each gets the description its shape asks
 * for.
 */
export function describeBarChart(
  {
    data,
    lines,
    xDataKey,
  }: {
    data: readonly ChartRow[];
    lines: readonly LineConfig[];
    xDataKey: string;
  },
  text: ChartText
): ChartDescription {
  const rowKey = text.rowKey ?? xDataKey;
  const named = { ...text, rowLabel: text.rowLabel ?? humanizeKey(rowKey) };
  const nameOf = (row: ChartRow) =>
    text.formatRow?.(row[rowKey]) ?? String(row[rowKey] ?? "");
  const keys = lines.map(({ dataKey }) => dataKey);
  if (keys.includes("waterfallEnd")) {
    return describeSteps(
      data.map((row) => ({
        name: nameOf(row),
        start: Number(row.waterfallStart),
        end: Number(row.waterfallEnd),
        isTotal: row.waterfallKind === "total",
      })),
      named
    );
  }
  if (keys.some((key) => VIOLIN_KEY.test(key))) {
    const spreads = violinSpreads(data, keys, nameOf, text.names);
    return describeSpread("Violin chart", spreads, named);
  }
  if (keys.includes("boxQ3")) {
    return describeSpread(
      "Box plot",
      data.map((row) => ({
        name: nameOf(row),
        median: Number(row.boxMedian),
        q1: Number(row.boxQ1),
        q3: Number(row.boxQ3),
        min: Number(row.boxMin),
        max: Number(row.boxMax),
        count: Number(row.boxCount),
        outliers: (row.boxOutliers as number[] | undefined) ?? [],
      })),
      named
    );
  }
  return describeAxisChart({ data, kind: "Bar chart", lines, xDataKey }, text);
}
