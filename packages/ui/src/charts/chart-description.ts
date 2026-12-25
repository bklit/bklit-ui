/**
 * Turns what a chart plots into what it says: a title, a summary, a table and
 * a sentence per point. Pure, so it runs on the server and needs no width.
 */

export type ChartRow = Record<string, unknown>;

export interface ChartTableColumn {
  key: string;
  label: string;
}

export interface ChartTableRow {
  /** Position in the plotted data. */
  index: number;
  header: string;
  cells: string[];
}

export interface ChartDescription {
  /** Names the chart when it isn't given a label. */
  title: string;
  /** Heading of the row-header column. */
  rowLabel: string;
  columns: ChartTableColumn[];
  rows: ChartTableRow[];
  /** Set when `rows` leaves some out. Says how they were picked. */
  note: string | null;
  summary: string;
  /** Points the keyboard steps through. */
  pointCount: number;
  describePoint: (index: number) => string;
}

/** The wording options of a chart's `accessibility` prop, defaults filled in. */
export interface ChartText {
  /** Field naming each row, when it isn't the chart's own. */
  rowKey?: string;
  rowLabel?: string;
  valueLabel?: string;
  /** Series names by `dataKey`. */
  names?: Record<string, string>;
  formatValue: (value: number) => string;
  formatRow?: (value: unknown) => string;
  maxRows: number;
  /** `undefined` is the viewer's own. */
  timeZone?: string;
}

interface SeriesInput extends ChartText {
  /** What the summary calls the chart, e.g. "Line chart". */
  kind: string;
  data: readonly ChartRow[];
  rowKey: string;
  columns: ChartTableColumn[];
  /** Replaces the lowest and highest sentences. */
  details?: (formatRow: (value: unknown) => string) => string[];
}

export const NO_DATA = "No data";
export const countFmt = new Intl.NumberFormat("en-US");
export const percentFmt = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  style: "percent",
});

/** "1 slice", "2 slices". */
export function plural(count: number, one: string, many = `${one}s`) {
  return `${countFmt.format(count)} ${count === 1 ? one : many}`;
}

/** `mobileUsers` and `mobile_users` both become "Mobile users". */
export function humanizeKey(key: string) {
  const words = key
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Table columns for a chart's plotted series. */
export function seriesColumns(
  keys: readonly string[],
  names: Record<string, string> = {}
): ChartTableColumn[] {
  return [...new Set(keys)].map((key) => ({
    key,
    label: names[key] ?? humanizeKey(key),
  }));
}

const DAY_MS = 86_400_000;
/** Numbers this large on a time axis are timestamps, not counts. */
const MIN_TIMESTAMP = 1e11;

function dateOf(value: unknown) {
  if (typeof value === "number" && value > MIN_TIMESTAMP) {
    return new Date(value);
  }
  return value instanceof Date && Number.isFinite(value.getTime())
    ? value
    : null;
}

/** Dates as days, with the time added when points are closer than a day. */
function rowFormatter(
  data: readonly ChartRow[],
  key: string,
  timeZone: string | undefined
) {
  const first = dateOf(data[0]?.[key]);
  const second = dateOf(data[1]?.[key]);
  const isIntraday =
    first !== null &&
    second !== null &&
    Math.abs(second.getTime() - first.getTime()) < DAY_MS * 0.9;
  const format = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(isIntraday && { hour: "2-digit", hourCycle: "h23", minute: "2-digit" }),
    timeZone,
  });
  return (value: unknown) => {
    const date = dateOf(value);
    return date ? format.format(date) : String(value ?? "");
  };
}

function numberAt(row: ChartRow | undefined, key: string) {
  const value = row?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function extremes(data: readonly ChartRow[], key: string) {
  let low = -1;
  let high = -1;
  for (const [index, row] of data.entries()) {
    const value = numberAt(row, key);
    if (value === null) {
      continue;
    }
    if (low < 0 || value < (numberAt(data[low], key) ?? 0)) {
      low = index;
    }
    if (high < 0 || value > (numberAt(data[high], key) ?? 0)) {
      high = index;
    }
  }
  return low < 0 ? null : { low, high };
}

/**
 * At most `max` indices, in order: both ends, every series' lowest and highest
 * point, then an even spread. A plain slice would drop the peaks people ask
 * about.
 */
export function sampleIndices(
  data: readonly ChartRow[],
  keys: string[],
  max: number
) {
  if (data.length <= max) {
    return data.map((_, index) => index);
  }
  const picked = new Set<number>();
  const add = (index: number) => {
    if (picked.size < max) {
      picked.add(index);
    }
  };
  add(0);
  add(data.length - 1);
  for (const key of keys) {
    const range = extremes(data, key);
    if (range) {
      add(range.low);
      add(range.high);
    }
  }
  const spread = max - picked.size;
  for (let i = 1; i <= spread; i++) {
    add(Math.round((i * (data.length - 1)) / (spread + 1)));
  }
  return [...picked].sort((a, b) => a - b);
}

export function listOf(items: string[]) {
  return new Intl.ListFormat("en-US", { type: "conjunction" }).format(items);
}

/** The biggest item by `size`, or `undefined` in an empty list. */
export function most<T>(items: readonly T[], size: (item: T) => number) {
  let best = items[0];
  for (const item of items) {
    if (size(item) > size(best as T)) {
      best = item;
    }
  }
  return best;
}

/** A share as a percentage, or "No data" when there is nothing to divide by. */
export function percent(part: number, whole: number) {
  return whole === 0 ? NO_DATA : percentFmt.format(part / whole);
}

/** Series past this many are counted in the title, not listed. */
const MAX_TITLE_SERIES = 4;

export function describeSeries(input: SeriesInput): ChartDescription {
  const {
    columns,
    data,
    formatValue,
    kind,
    rowKey,
    formatRow = rowFormatter(data, rowKey, input.timeZone),
    rowLabel = humanizeKey(rowKey),
  } = input;
  const rowName = (index: number) => formatRow(data[index]?.[rowKey]);
  const cell = (index: number, key: string) => {
    const value = numberAt(data[index], key);
    return value === null ? NO_DATA : formatValue(value);
  };

  const indices = sampleIndices(
    data,
    columns.map((column) => column.key),
    input.maxRows
  );
  const title =
    columns.length > 0 && columns.length <= MAX_TITLE_SERIES
      ? `${kind} of ${listOf(columns.map((column) => column.label))}`
      : `${kind} of ${plural(columns.length, "series", "series")}`;
  const sentences =
    data.length === 0
      ? [`${kind} with no data.`]
      : [
          `${title} by ${rowLabel.toLowerCase()}, ${rowName(0)} to ${rowName(data.length - 1)}, ${plural(data.length, "point")}.`,
        ];
  if (input.details) {
    sentences.push(...input.details(formatRow));
  }
  for (const { key, label } of input.details ? [] : columns) {
    const range = extremes(data, key);
    if (range) {
      sentences.push(
        `${label}: lowest ${cell(range.low, key)} (${rowName(range.low)}), highest ${cell(range.high, key)} (${rowName(range.high)}).`
      );
    }
  }

  return {
    title,
    rowLabel,
    columns,
    rows: indices.map((index) => ({
      index,
      header: rowName(index),
      cells: columns.map((column) => cell(index, column.key)),
    })),
    note:
      indices.length < data.length
        ? `Showing ${countFmt.format(indices.length)} of ${countFmt.format(data.length)} rows: the first, last, lowest and highest points, and an even spread between them.`
        : null,
    summary: sentences.join(" "),
    pointCount: data.length,
    describePoint: (index) =>
      `${rowName(index)}: ${columns
        .map((column) => `${column.label} ${cell(index, column.key)}`)
        .join(", ")}`,
  };
}

interface TableInput {
  rowLabel: string;
  title: string;
  columns: ChartTableColumn[];
  rows: { header: string; cells: string[] }[];
  summary: string;
  /** What the rows are, for the note about cut ones. */
  noun: string;
  maxRows: number;
  /** Sizes to cut by, largest kept. Default: the first rows are kept. */
  sizes?: number[];
}

/** Rows that are already text. The base of every description below. */
export function describeRows(input: TableInput): ChartDescription {
  const { columns, maxRows, noun, rowLabel, rows, sizes, summary, title } =
    input;
  const order = rows.map((_, index) => index);
  if (sizes) {
    order.sort((a, b) => (sizes[b] ?? 0) - (sizes[a] ?? 0));
  }
  const kept = order.slice(0, maxRows).sort((a, b) => a - b);
  const count = `${countFmt.format(kept.length)} of ${countFmt.format(rows.length)} ${noun}`;
  return {
    title,
    rowLabel,
    columns,
    rows: kept.map((index) => ({
      index,
      header: rows[index]?.header ?? "",
      cells: rows[index]?.cells ?? [],
    })),
    note:
      kept.length < rows.length
        ? `Showing the ${sizes ? "largest" : "first"} ${count}.`
        : null,
    summary,
    pointCount: rows.length,
    describePoint: (index) => {
      const row = rows[index];
      if (!row) {
        return "";
      }
      const cells = columns.map(
        (column, at) => `${column.label} ${row.cells[at]}`
      );
      return cells.length > 0
        ? `${row.header}: ${cells.join(", ")}`
        : row.header;
    },
  };
}

/** The description shared by the charts that plot `dataKey`s along an axis. */
export function describeAxisChart(
  {
    data,
    kind,
    lines,
    xDataKey,
  }: {
    data: readonly ChartRow[];
    kind: string;
    lines: readonly { baseKey?: string; dataKey: string }[];
    xDataKey: string;
  },
  text: ChartText
): ChartDescription {
  return describeSeries({
    ...text,
    kind,
    data,
    rowKey: text.rowKey ?? xDataKey,
    // A range says as much with its base as with its end.
    columns: seriesColumns(
      lines.flatMap(({ baseKey, dataKey }) =>
        baseKey ? [baseKey, dataKey] : [dataKey]
      ),
      text.names
    ),
  });
}
