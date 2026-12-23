/** Seeded samples for the violin demos: the same numbers on every render. */

export type ViolinDatasetId =
  | "latency"
  | "delivery"
  | "exams"
  | "release"
  | "salary"
  | "months"
  | "tiny"
  | "identical"
  | "outliers";

interface DatasetRow {
  name: string;
  /** Samples of the main series. */
  first: number[];
  /** Samples of the series it's compared with in split and grouped violins. */
  second: number[];
}

export interface ViolinDataset {
  id: ViolinDatasetId;
  label: string;
  /** What the value axis measures. */
  measure: string;
  /** Names of the two series, for split and grouped violins. */
  series: readonly [string, string];
  /** Their keys in a row. */
  keys: readonly [string, string];
  bounds?: readonly [number, number];
  /** Value axis, when it has natural ends. */
  domain?: readonly [number, number];
  format: ViolinFormat;
  build: (seed: number) => DatasetRow[];
}

/** A value formatter with the source to print for it. */
export interface ViolinFormat {
  name: string;
  /** Body of `(value: number) => …`. */
  code: string;
  value: (value: number) => string;
}

type Random = () => number;

/** Park–Miller generator. */
function seededRandom(seed: number): Random {
  let state = (seed * 7919 + 1) % 2_147_483_647;
  const next = () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
  // Nearby seeds start out alike; the first draws settle that.
  next();
  next();
  return next;
}

function normal(random: Random): number {
  const u = Math.max(random(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

type Draw = (random: Random) => number;

const gaussian =
  (mean: number, deviation: number): Draw =>
  (random) =>
    mean + normal(random) * deviation;

/** Right-skewed, like most durations and amounts. */
const skewed =
  (median: number, sigma: number): Draw =>
  (random) =>
    median * Math.exp(normal(random) * sigma);

const mixture =
  (parts: readonly (readonly [weight: number, draw: Draw])[]): Draw =>
  (random) => {
    let left = random();
    for (const [weight, draw] of parts) {
      left -= weight;
      if (left <= 0) {
        return draw(random);
      }
    }
    return (parts.at(-1) as (typeof parts)[number])[1](random);
  };

function draws(
  random: Random,
  count: number,
  draw: Draw,
  { min = Number.NEGATIVE_INFINITY, max = Number.POSITIVE_INFINITY, step = 1 }
): number[] {
  return Array.from({ length: count }, () =>
    Number(
      (
        Math.round(Math.min(max, Math.max(min, draw(random))) / step) * step
      ).toFixed(2)
    )
  );
}

interface RowSpec {
  name: string;
  first: Draw;
  second: Draw;
  count: number;
  secondCount?: number;
}

function buildRows(
  specs: readonly RowSpec[],
  limits: { min?: number; max?: number; step?: number }
) {
  return (seed: number): DatasetRow[] =>
    specs.map((spec, i) => {
      const first = seededRandom(seed * 101 + i * 7 + 1);
      const second = seededRandom(seed * 101 + i * 7 + 4);
      return {
        name: spec.name,
        first: draws(first, spec.count, spec.first, limits),
        second: draws(
          second,
          spec.secondCount ?? spec.count,
          spec.second,
          limits
        ),
      };
    });
}

const ms: ViolinFormat = {
  name: "ms",
  // biome-ignore lint/suspicious/noTemplateCurlyInString: source for Copy code
  code: "`${Math.round(value)} ms`",
  value: (v) => `${Math.round(v)} ms`,
};
const minutes: ViolinFormat = {
  name: "minutes",
  // biome-ignore lint/suspicious/noTemplateCurlyInString: source for Copy code
  code: "`${Math.round(value)} min`",
  value: (v) => `${Math.round(v)} min`,
};
const points: ViolinFormat = {
  name: "points",
  code: "String(Math.round(value))",
  value: (v) => String(Math.round(v)),
};
const thousands: ViolinFormat = {
  name: "thousands",
  // biome-ignore lint/suspicious/noTemplateCurlyInString: source for Copy code
  code: "`£${Math.round(value)}k`",
  value: (v) => `£${Math.round(v)}k`,
};
const pounds: ViolinFormat = {
  name: "pounds",
  // biome-ignore lint/suspicious/noTemplateCurlyInString: source for Copy code
  code: "`£${Math.round(value)}`",
  value: (v) => `£${Math.round(v)}`,
};
const degrees: ViolinFormat = {
  name: "degrees",
  // biome-ignore lint/suspicious/noTemplateCurlyInString: source for Copy code
  code: "`${Math.round(value)}°C`",
  value: (v) => `${Math.round(v)}°C`,
};

const POSITIVE = [0, Number.POSITIVE_INFINITY] as const;

const MONTHS: readonly [string, number, number][] = [
  ["Jan", 4.6, 3.6],
  ["Feb", 5.1, 3.5],
  ["Mar", 7.9, 3.3],
  ["Apr", 10.8, 3.2],
  ["May", 14.2, 3.1],
  ["Jun", 17.4, 3],
  ["Jul", 19.6, 3.1],
  ["Aug", 19.1, 2.8],
  ["Sep", 16.2, 2.7],
  ["Oct", 12.3, 3],
  ["Nov", 8.1, 3.3],
  ["Dec", 5.3, 3.7],
];

export const VIOLIN_DATASETS: readonly ViolinDataset[] = [
  {
    id: "latency",
    label: "Response times",
    measure: "Response time",
    series: ["This week", "Last week"],
    keys: ["thisWeek", "lastWeek"],
    bounds: POSITIVE,
    format: ms,
    build: buildRows(
      [
        {
          name: "Login",
          count: 160,
          first: skewed(118, 0.24),
          second: skewed(131, 0.25),
        },
        {
          name: "Search",
          count: 180,
          // Cache hits and misses.
          first: mixture([
            [0.58, gaussian(152, 24)],
            [0.42, gaussian(296, 40)],
          ]),
          second: mixture([
            [0.42, gaussian(160, 26)],
            [0.58, gaussian(318, 42)],
          ]),
        },
        {
          name: "Feed",
          count: 170,
          first: skewed(196, 0.2),
          second: skewed(208, 0.23),
        },
        {
          name: "Upload",
          count: 120,
          first: skewed(338, 0.24),
          second: skewed(352, 0.22),
        },
        {
          name: "Export",
          count: 110,
          first: mixture([
            [0.7, gaussian(262, 42)],
            [0.3, gaussian(418, 52)],
          ]),
          second: mixture([
            [0.5, gaussian(270, 44)],
            [0.5, gaussian(436, 50)],
          ]),
        },
        {
          name: "Billing",
          count: 140,
          first: skewed(150, 0.28),
          second: skewed(158, 0.3),
        },
      ],
      { min: 24 }
    ),
  },
  {
    id: "delivery",
    label: "Delivery times",
    measure: "Delivery time",
    series: ["Weekday", "Weekend"],
    keys: ["weekday", "weekend"],
    bounds: POSITIVE,
    format: minutes,
    // Bikes for near orders and vans for far ones: two peaks.
    build: buildRows(
      (
        [
          ["Centre", 0.8, 19, 43],
          ["North", 0.55, 22, 49],
          ["East", 0.45, 24, 51],
          ["South", 0.65, 21, 46],
          ["West", 0.3, 26, 54],
        ] as const
      ).map(([name, bikes, bike, van]) => ({
        name,
        count: 190,
        first: mixture([
          [bikes, gaussian(bike, 3.8)],
          [1 - bikes, gaussian(van, 5.6)],
        ]),
        second: mixture([
          [bikes * 0.75, gaussian(bike + 3, 4.2)],
          [1 - bikes * 0.75, gaussian(van + 6, 6)],
        ]),
      })),
      { min: 8, step: 0.5 }
    ),
  },
  {
    id: "exams",
    label: "Exam scores",
    measure: "Score",
    series: ["Final", "Mock"],
    keys: ["final", "mock"],
    bounds: [0, 100],
    domain: [0, 100],
    format: points,
    build: buildRows(
      [
        {
          name: "7A",
          count: 31,
          first: gaussian(68, 11),
          second: gaussian(60, 12),
        },
        {
          name: "7B",
          count: 29,
          first: gaussian(61, 14),
          second: gaussian(55, 14),
        },
        {
          name: "8A",
          count: 32,
          first: mixture([
            [0.45, gaussian(48, 7)],
            [0.55, gaussian(79, 6)],
          ]),
          second: mixture([
            [0.6, gaussian(44, 8)],
            [0.4, gaussian(72, 7)],
          ]),
        },
        {
          name: "8B",
          count: 28,
          first: gaussian(72, 9),
          second: gaussian(65, 10),
        },
        {
          name: "9A",
          count: 30,
          // Bunched against the full mark.
          first: gaussian(91, 9),
          second: gaussian(82, 10),
        },
      ],
      { min: 0, max: 100 }
    ),
  },
  {
    id: "release",
    label: "Page load, before and after",
    measure: "Page load",
    series: ["After", "Before"],
    keys: ["after", "before"],
    bounds: POSITIVE,
    format: ms,
    build: buildRows(
      [
        {
          name: "Home",
          count: 150,
          first: skewed(410, 0.18),
          second: skewed(590, 0.22),
        },
        {
          name: "Pricing",
          count: 130,
          first: skewed(360, 0.17),
          second: skewed(480, 0.21),
        },
        {
          name: "Docs",
          count: 170,
          first: skewed(300, 0.2),
          second: skewed(330, 0.2),
        },
        {
          name: "Checkout",
          count: 120,
          first: skewed(520, 0.17),
          second: mixture([
            [0.55, gaussian(600, 60)],
            [0.45, gaussian(890, 80)],
          ]),
        },
      ],
      { min: 90 }
    ),
  },
  {
    id: "salary",
    label: "Salaries",
    measure: "Base salary",
    series: ["2026", "2025"],
    keys: ["thisYear", "lastYear"],
    bounds: POSITIVE,
    format: thousands,
    build: buildRows(
      (
        [
          ["L1", 38, 0.08, 64],
          ["L2", 49, 0.09, 88],
          ["L3", 64, 0.1, 72],
          ["L4", 83, 0.12, 41],
          ["L5", 108, 0.13, 19],
          ["L6", 139, 0.14, 8],
        ] as const
      ).map(([name, median, sigma, count]) => ({
        name,
        count,
        first: skewed(median, sigma),
        second: skewed(median * 0.95, sigma),
      })),
      { min: 28, step: 0.5 }
    ),
  },
  {
    id: "months",
    label: "12 months",
    measure: "Daily mean temperature",
    series: ["2026", "2025"],
    keys: ["thisYear", "lastYear"],
    format: degrees,
    build: buildRows(
      MONTHS.map(([name, mean, deviation], i) => ({
        name,
        count: 30,
        first: gaussian(mean, deviation),
        second: gaussian(mean + (i % 3) - 1, deviation),
      })),
      { step: 0.1 }
    ),
  },
  {
    id: "tiny",
    label: "Tiny samples",
    measure: "Task time",
    series: ["New flow", "Old flow"],
    keys: ["newFlow", "oldFlow"],
    bounds: POSITIVE,
    format: minutes,
    build: buildRows(
      [0, 1, 2, 4, 6, 10, 16].map((count) => ({
        name: `n=${count}`,
        count,
        secondCount: count,
        first: gaussian(24, 6),
        second: gaussian(30, 7),
      })),
      { min: 6 }
    ),
  },
  {
    id: "identical",
    label: "Identical values",
    measure: "Batch size",
    series: ["Run A", "Run B"],
    keys: ["runA", "runB"],
    bounds: POSITIVE,
    format: points,
    build: buildRows(
      [
        {
          name: "All 40",
          count: 24,
          first: () => 40,
          second: () => 32,
        },
        {
          name: "Few off",
          count: 24,
          first: mixture([
            [0.9, () => 40],
            [0.1, gaussian(52, 2)],
          ]),
          second: mixture([
            [0.9, () => 32],
            [0.1, gaussian(46, 2)],
          ]),
        },
        {
          name: "Two",
          count: 24,
          first: mixture([
            [0.5, () => 24],
            [0.5, () => 48],
          ]),
          second: mixture([
            [0.7, () => 24],
            [0.3, () => 48],
          ]),
        },
        {
          name: "Steps",
          count: 40,
          first: (random) => Math.round(gaussian(40, 11)(random) / 8) * 8,
          second: (random) => Math.round(gaussian(34, 11)(random) / 8) * 8,
        },
        {
          name: "Varied",
          count: 60,
          first: gaussian(40, 9),
          second: gaussian(34, 8),
        },
      ],
      { min: 0 }
    ),
  },
  {
    id: "outliers",
    label: "Heavy outliers",
    measure: "Order value",
    series: ["This month", "Last month"],
    keys: ["thisMonth", "lastMonth"],
    bounds: POSITIVE,
    format: pounds,
    build: buildRows(
      (
        [
          ["Search", 42, 0.35],
          ["Email", 58, 0.4],
          ["Social", 31, 0.32],
          ["Direct", 64, 0.38],
          ["Partner", 77, 0.42],
        ] as const
      ).map(([name, median, sigma]) => ({
        name,
        count: 150,
        first: mixture([
          [0.96, skewed(median, sigma)],
          [0.04, gaussian(median * 5, median * 0.9)],
        ]),
        second: mixture([
          [0.95, skewed(median * 0.92, sigma)],
          [0.05, gaussian(median * 4.4, median * 0.9)],
        ]),
      })),
      { min: 4 }
    ),
  },
];

export function violinDatasetById(id: ViolinDatasetId): ViolinDataset {
  return (
    VIOLIN_DATASETS.find((d) => d.id === id) ??
    (VIOLIN_DATASETS[0] as ViolinDataset)
  );
}
