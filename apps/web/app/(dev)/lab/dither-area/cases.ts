import {
  type CurveFactory,
  curveLinear,
  curveNatural,
  curveStep,
  curveStepAfter,
} from "d3-shape";

export type Row = Record<string, unknown> & { date: Date };

export interface DitherAreaCase {
  slug: string;
  title: string;
  note: string;
  data: Row[];
  series: string[];
  curve?: CurveFactory;
  stacked?: boolean;
  expand?: boolean;
  connectNulls?: boolean;
}

const day = (i: number) => new Date(2026, 0, 1 + i);

function rows(
  count: number,
  values: (i: number) => Record<string, number | null>
): Row[] {
  return Array.from({ length: count }, (_, i) => ({
    date: day(i),
    ...values(i),
  }));
}

/** One row per value, for hand-written shapes. */
function series(values: (number | null)[]): Row[] {
  return rows(values.length, (i) => ({ value: values[i] ?? null }));
}

/** Repeatable noise in 0–1 so server and client render the same data. */
function noise(i: number, seed = 1) {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43_758.5453;
  return Math.round((x - Math.floor(x)) * 1000) / 1000;
}

const round = (value: number) => Math.round(value * 100) / 100;

const three = (i: number) => ({
  organic: round(40 + 18 * Math.sin(i / 3) + i * 2),
  paid: round(24 + 10 * Math.cos(i / 4) + i),
  referral: round(14 + 6 * Math.sin(i / 2 + 1)),
});
const THREE = ["organic", "paid", "referral"];

const sparseStack: Row[] = [
  { a: 20, b: 60, c: 15 },
  { a: 70, b: 10, c: 40 },
  { a: 15, b: 55, c: 10 },
  { a: 60, b: 20, c: 50 },
  { a: 25, b: 45, c: 20 },
].map((row, i) => ({ date: day(i), ...row }));
const ABC = ["a", "b", "c"];

const SPARSE = [12, 80, 22, 95, 30];

export const UNSTACKED: DitherAreaCase[] = [
  {
    slug: "smooth",
    title: "Smooth, 36 points",
    note: "monotone",
    data: rows(36, (i) => ({
      value: round(6 * 1.09 ** i * (1 + 0.07 * Math.sin(i * 1.3))),
    })),
    series: ["value"],
  },
  {
    slug: "sparse-monotone",
    title: "Sparse, 5 points",
    note: "monotone",
    data: series(SPARSE),
    series: ["value"],
  },
  {
    slug: "sparse-natural",
    title: "Sparse, 5 points",
    note: "natural",
    data: series(SPARSE),
    series: ["value"],
    curve: curveNatural,
  },
  {
    slug: "sparse-linear",
    title: "Sparse, 5 points",
    note: "linear",
    data: series(SPARSE),
    series: ["value"],
    curve: curveLinear,
  },
  {
    slug: "step",
    title: "Step",
    note: "step",
    data: series([20, 55, 35, 80, 60, 95, 40]),
    series: ["value"],
    curve: curveStep,
  },
  {
    slug: "step-after",
    title: "Step after",
    note: "stepAfter",
    data: series([20, 55, 35, 80, 60, 95, 40]),
    series: ["value"],
    curve: curveStepAfter,
  },
  {
    slug: "two-points",
    title: "Two points",
    note: "stepAfter",
    data: series([90, 30]),
    series: ["value"],
    curve: curveStepAfter,
  },
  {
    slug: "noisy",
    title: "Noisy, 240 points",
    note: "monotone",
    data: rows(240, (i) => ({
      value: round(30 + 25 * Math.sin(i / 30) + 45 * noise(i)),
    })),
    series: ["value"],
  },
  {
    slug: "spikes",
    title: "Narrow spikes, 400 points",
    note: "linear",
    data: rows(400, (i) => ({ value: i % 37 === 18 ? 95 : 12 })),
    series: ["value"],
    curve: curveLinear,
  },
  {
    slug: "outlier",
    title: "One outlier over a low tail",
    note: "monotone",
    data: series([6, 8, 7, 9, 100, 10, 7, 8, 6, 9]),
    series: ["value"],
  },
  {
    slug: "mixed-sign",
    title: "Crosses zero",
    note: "monotone",
    data: series([40, 65, 20, -30, -55, -10, 45, 70, 15, -25]),
    series: ["value"],
  },
  {
    slug: "all-negative",
    title: "All negative",
    note: "monotone",
    data: series([-20, -45, -30, -80, -60, -25, -50]),
    series: ["value"],
  },
  {
    slug: "gaps",
    title: "Missing values, gaps kept",
    note: "connectNulls false",
    data: series([30, 60, 45, null, null, 80, 55, 70, null, 40, 65]),
    series: ["value"],
    connectNulls: false,
  },
  {
    slug: "gaps-joined",
    title: "Missing values, joined",
    note: "connectNulls true",
    data: series([30, 60, 45, null, null, 80, 55, 70, null, 40, 65]),
    series: ["value"],
  },
  {
    slug: "overlapping",
    title: "Three overlapping series",
    note: "monotone",
    data: rows(24, three),
    series: THREE,
  },
  {
    slug: "spaced-key",
    title: "Data key with spaces",
    note: "Page views (US)",
    data: rows(12, (i) => ({
      "Page views (US)": round(50 + 30 * Math.sin(i / 1.5)),
    })),
    series: ["Page views (US)"],
  },
];

export const STACKED: DitherAreaCase[] = [
  {
    slug: "stacked-smooth",
    title: "Smooth, 24 points",
    note: "monotone",
    data: rows(24, three),
    series: THREE,
    stacked: true,
  },
  {
    slug: "stacked-sparse",
    title: "Sparse, 5 points",
    note: "monotone",
    data: sparseStack,
    series: ABC,
    stacked: true,
  },
  {
    slug: "stacked-natural",
    title: "Sparse, 5 points",
    note: "natural",
    data: sparseStack,
    series: ABC,
    stacked: true,
    curve: curveNatural,
  },
  {
    slug: "stacked-step",
    title: "Step",
    note: "step",
    data: sparseStack,
    series: ABC,
    stacked: true,
    curve: curveStep,
  },
  {
    slug: "stacked-expand",
    title: "Percent stack",
    note: "expand",
    data: sparseStack,
    series: ABC,
    stacked: true,
    expand: true,
  },
  {
    slug: "stacked-thin",
    title: "Thin layer in the middle",
    note: "monotone",
    data: rows(12, (i) => ({
      base: round(50 + 25 * Math.sin(i / 1.4)),
      thin: 3,
      top: round(30 + 12 * Math.cos(i / 2)),
    })),
    series: ["base", "thin", "top"],
    stacked: true,
  },
  {
    slug: "stacked-moving-base",
    title: "Even layer on a moving base",
    note: "monotone",
    data: rows(12, (i) => ({
      base: round(45 + 38 * Math.sin(i / 1.6)),
      even: 30,
    })),
    series: ["base", "even"],
    stacked: true,
  },
  {
    slug: "stacked-noisy",
    title: "Noisy, 180 points",
    note: "monotone",
    data: rows(180, (i) => ({
      a: round(20 + 40 * noise(i, 1)),
      b: round(10 + 30 * noise(i, 2)),
      c: round(15 + 25 * noise(i, 3)),
    })),
    series: ABC,
    stacked: true,
  },
  {
    slug: "stacked-diverging",
    title: "Positive and negative layers",
    note: "monotone",
    data: rows(10, (i) => ({
      gained: round(40 + 20 * Math.sin(i)),
      won: round(20 + 10 * Math.cos(i * 1.3)),
      lost: round(-30 - 18 * Math.sin(i * 0.8)),
    })),
    series: ["gained", "won", "lost"],
    stacked: true,
  },
  {
    slug: "stacked-zeros",
    title: "Layer that drops to zero",
    note: "monotone",
    data: rows(9, (i) => ({
      a: [40, 50, 45, 60, 55, 50, 65, 60, 70][i] ?? 0,
      b: [30, 25, 0, 0, 35, 40, 0, 20, 30][i] ?? 0,
      c: [20, 30, 25, 40, 30, 20, 35, 30, 25][i] ?? 0,
    })),
    series: ABC,
    stacked: true,
  },
];
