/**
 * A pasted dataset, normalised: the first column is x (dates or categories),
 * every other mostly-numeric column is a series.
 */
export interface SnapDataset {
  /** Header of the x column. */
  x: string;
  xType: "date" | "category";
  /** Series names (numeric columns), in paste order. */
  series: string[];
  /** One row per x value: `[x, ...values]`; x is an ISO date or a label. */
  rows: (string | number | null)[][];
  /** Unit shared by the values (e.g. `%` or `$`), sniffed from the paste. */
  prefix?: string;
  suffix?: string;
}

export type ParseResult =
  | { ok: true; dataset: SnapDataset; format: "csv" | "tsv" | "json" }
  | { ok: false; message: string };

const NUMBER_PREFIXES = ["$", "€", "£", "¥"];
const NUMBER_SUFFIXES = ["%"];
const NUMERIC_PATTERN = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i;
const YEAR_PATTERN = /^\d{4}$/;
const ISO_DATE_PATTERN =
  /^\d{4}-\d{2}(-\d{2})?([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;
/** Has a month name, a slash/dot date or an ISO date: worth `Date.parse`. */
const DATE_LIKE_PATTERN =
  /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|^\d{1,4}[/.]\d{1,2}[/.]\d{1,4}$/i;
const WHITESPACE_PATTERN = /\s+/g;
const CSV_ESCAPE_PATTERN = /[",\n]/;
const THOUSANDS_PATTERN = /,(?=\d{3}(\D|$))/g;

interface ParsedNumber {
  value: number;
  prefix?: string;
  suffix?: string;
}

/** `"$1,234.5"`, `"12%"`, `"-3"` → number (plus the unit it carried). */
export function parseNumberCell(raw: string): ParsedNumber | null {
  let text = raw.trim().replace(WHITESPACE_PATTERN, "");
  if (text === "") {
    return null;
  }
  let prefix: string | undefined;
  let suffix: string | undefined;
  for (const p of NUMBER_PREFIXES) {
    if (text.startsWith(p) || text.startsWith(`-${p}`)) {
      prefix = p;
      text = text.replace(p, "");
    }
  }
  for (const s of NUMBER_SUFFIXES) {
    if (text.endsWith(s)) {
      suffix = s;
      text = text.slice(0, -s.length);
    }
  }
  text = text.replace(THOUSANDS_PATTERN, "");
  if (!NUMERIC_PATTERN.test(text)) {
    return null;
  }
  return { value: Number(text), prefix, suffix };
}

/** Date string → `YYYY-MM-DD` (or null when it doesn't read as a date). */
export function parseDateCell(raw: string): string | null {
  const text = raw.trim();
  if (text === "") {
    return null;
  }
  let time: number;
  if (YEAR_PATTERN.test(text)) {
    time = Date.UTC(Number(text), 0, 1);
  } else if (ISO_DATE_PATTERN.test(text)) {
    // Bare `YYYY-MM` / `YYYY-MM-DD` parse as UTC midnight.
    time = Date.parse(text.length === 7 ? `${text}-01` : text);
  } else if (DATE_LIKE_PATTERN.test(text)) {
    // Local-time parse, then read back the local calendar day.
    const local = new Date(text);
    time = Number.isNaN(local.getTime())
      ? Number.NaN
      : Date.UTC(local.getFullYear(), local.getMonth(), local.getDate());
  } else {
    return null;
  }
  if (Number.isNaN(time)) {
    return null;
  }
  return new Date(time).toISOString().slice(0, 10);
}

/** Reads a quoted cell from just after its opening quote. */
function readQuoted(text: string, start: number): [string, number] {
  let cell = "";
  let i = start;
  while (i < text.length) {
    const char = text[i];
    if (char === '"') {
      if (text[i + 1] !== '"') {
        return [cell, i + 1];
      }
      cell += '"';
      i += 2;
    } else {
      cell += char;
      i++;
    }
  }
  return [cell, i];
}

/** Minimal RFC 4180 reader: quoted cells, escaped quotes, CRLF. */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let i = 0;
  while (i < text.length) {
    const char = text[i];
    if (char === '"' && cell === "") {
      [cell, i] = readQuoted(text, i + 1);
      continue;
    }
    if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") {
        i++;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
    i++;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function sniffDelimiter(firstLine: string): "\t" | ";" | "," {
  if (firstLine.includes("\t")) {
    return "\t";
  }
  const semis = firstLine.split(";").length;
  const commas = firstLine.split(",").length;
  return semis > commas ? ";" : ",";
}

function mostCommon(values: (string | undefined)[]): string | undefined {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  let best: string | undefined;
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

/** A column is numeric when ≥ 80% of its non-empty cells parse as numbers. */
const NUMERIC_SHARE = 0.8;
const DATE_SHARE = 0.8;

function findNumericColumns(body: string[][], width: number) {
  const numericColumns: number[] = [];
  const units: { prefix?: string; suffix?: string }[] = [];
  for (let col = 1; col < width; col++) {
    const cells = body
      .map((row) => row[col]?.trim() ?? "")
      .filter((cell) => cell !== "");
    const parsed = cells
      .map(parseNumberCell)
      .filter((value): value is ParsedNumber => value !== null);
    if (cells.length > 0 && parsed.length / cells.length >= NUMERIC_SHARE) {
      numericColumns.push(col);
      for (const value of parsed) {
        units.push({ prefix: value.prefix, suffix: value.suffix });
      }
    }
  }
  return { numericColumns, units };
}

/** Table of strings (first row = header) → dataset. */
export function tableToDataset(table: string[][]): ParseResult {
  if (table.length < 2) {
    return {
      ok: false,
      message: "Paste a header row and at least one row of values.",
    };
  }
  const width = Math.max(...table.map((row) => row.length));
  if (width < 2) {
    return {
      ok: false,
      message: "Need at least two columns: x values, then one or more series.",
    };
  }
  const first = table[0] ?? [];
  // Headerless paste (every cell after the first is a number): name them.
  const headerless = first
    .slice(1)
    .every((cell) => parseNumberCell(cell) !== null);
  const header = headerless
    ? ["x", ...Array.from({ length: width - 1 }, (_, i) => `Series ${i + 1}`)]
    : Array.from(
        { length: width },
        (_, i) => first[i]?.trim() || (i === 0 ? "x" : `Series ${i}`)
      );
  const body = headerless ? table : table.slice(1);

  const { numericColumns, units } = findNumericColumns(body, width);
  if (numericColumns.length === 0) {
    return {
      ok: false,
      message: "No numeric columns found after the first (x) column.",
    };
  }

  const xCells = body.map((row) => row[0]?.trim() ?? "");
  const dates = xCells.map(parseDateCell);
  const dateCount = dates.filter(Boolean).length;
  const xType: SnapDataset["xType"] =
    dateCount / Math.max(1, xCells.length) >= DATE_SHARE ? "date" : "category";

  const rows: SnapDataset["rows"] = [];
  body.forEach((row, i) => {
    const x = xType === "date" ? dates[i] : xCells[i];
    if (!x) {
      return;
    }
    rows.push([
      x,
      ...numericColumns.map(
        (col) => parseNumberCell(row[col] ?? "")?.value ?? null
      ),
    ]);
  });
  if (xType === "date") {
    rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  }

  return {
    ok: true,
    format: "csv",
    dataset: {
      x: header[0] ?? "x",
      xType,
      series: numericColumns.map((col) => header[col] ?? `Series ${col}`),
      rows,
      prefix: mostCommon(units.map((u) => u.prefix)),
      suffix: mostCommon(units.map((u) => u.suffix)),
    },
  };
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value);
}

function isCompactDataset(value: unknown): value is SnapDataset {
  if (!value || typeof value !== "object") {
    return false;
  }
  const v = value as Partial<SnapDataset>;
  return (
    typeof v.x === "string" &&
    Array.isArray(v.series) &&
    Array.isArray(v.rows) &&
    (v.xType === "date" || v.xType === "category")
  );
}

/**
 * JSON paste: an array of objects (`[{ date, desktop, mobile }]`, the shape
 * Bklit charts take), an array of arrays (first = header), or a dataset this
 * app exported.
 */
function jsonToDataset(value: unknown): ParseResult {
  if (isCompactDataset(value)) {
    return { ok: true, format: "json", dataset: value };
  }
  if (!Array.isArray(value) || value.length === 0) {
    return { ok: false, message: "JSON must be a non-empty array of rows." };
  }
  if (value.every(Array.isArray)) {
    return {
      ...tableToDataset(
        (value as unknown[][]).map((row) => row.map(cellToString))
      ),
      format: "json",
    } as ParseResult;
  }
  const keys: string[] = [];
  for (const row of value) {
    if (row && typeof row === "object") {
      for (const key of Object.keys(row)) {
        if (!keys.includes(key)) {
          keys.push(key);
        }
      }
    }
  }
  if (keys.length < 2) {
    return { ok: false, message: "Rows need an x key and at least one value." };
  }
  // Prefer a date-ish / label key as x, else the first key.
  const xKey =
    keys.find((k) =>
      ["date", "time", "day", "week", "month", "x"].includes(k)
    ) ??
    keys.find((k) =>
      value.some(
        (row) => typeof (row as Record<string, unknown>)?.[k] === "string"
      )
    ) ??
    (keys[0] as string);
  const ordered: string[] = [xKey, ...keys.filter((k) => k !== xKey)];
  const table = [
    ordered,
    ...value.map((row) =>
      ordered.map((key) =>
        cellToString((row as Record<string, unknown> | null)?.[key])
      )
    ),
  ];
  const result = tableToDataset(table);
  return result.ok ? { ...result, format: "json" } : result;
}

/** Sheets/Excel (TSV), CSV, or JSON → dataset. */
export function parseSnapData(text: string): ParseResult {
  const trimmed = text.trim();
  if (trimmed === "") {
    return { ok: false, message: "Paste data from a sheet, a CSV, or JSON." };
  }
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      return jsonToDataset(JSON.parse(trimmed));
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : "Invalid JSON",
      };
    }
  }
  const delimiter = sniffDelimiter(trimmed.split("\n")[0] ?? "");
  const result = tableToDataset(parseDelimited(trimmed, delimiter));
  if (!result.ok) {
    return result;
  }
  return { ...result, format: delimiter === "\t" ? "tsv" : "csv" };
}

function csvCell(value: string | number | null): string {
  if (value === null) {
    return "";
  }
  const text = String(value);
  return CSV_ESCAPE_PATTERN.test(text)
    ? `"${text.replaceAll('"', '""')}"`
    : text;
}

/** Dataset → CSV, for the editor when a chart loads from a link. */
export function datasetToCsv(dataset: SnapDataset): string {
  const lines = [
    [dataset.x, ...dataset.series].map(csvCell).join(","),
    ...dataset.rows.map((row) => row.map(csvCell).join(",")),
  ];
  return lines.join("\n");
}

/** Rows shaped for Bklit charts: `{ date: Date | label, [series]: number }`. */
export interface SnapChartRows {
  rows: Record<string, unknown>[];
  /** Series keys used in `rows` (safe identifiers, same order as names). */
  keys: string[];
  /** Category labels when x is not a date (line/area use synthetic dates). */
  labels: string[] | null;
}

const DAY_MS = 86_400_000;

export function toChartRows(dataset: SnapDataset): SnapChartRows {
  const keys = dataset.series.map((_, i) => `s${i}`);
  const isDate = dataset.xType === "date";
  const base = Date.UTC(2000, 0, 1);
  const rows = dataset.rows.map((row, i) => {
    const record: Record<string, unknown> = {
      // Time-series charts need a Date on every row; categories get one per
      // day and show their own labels on the axis.
      date: isDate
        ? new Date(`${row[0]}T00:00:00`)
        : new Date(base + i * DAY_MS),
      label: String(row[0]),
    };
    keys.forEach((key, s) => {
      record[key] = row[s + 1] ?? null;
    });
    return record;
  });
  return {
    rows,
    keys,
    labels: isDate ? null : dataset.rows.map((row) => String(row[0])),
  };
}
