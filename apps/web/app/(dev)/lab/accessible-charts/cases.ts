import type { HeatmapColumn, SankeyData } from "@bklitui/ui/charts";

const DAY = 86_400_000;

// `internalId` is never plotted: it must not reach the table.
export const REVENUE = [
  ["Jan", 18_600, 12_400],
  ["Feb", 21_500, 13_900],
  ["Mar", 24_700, 15_200],
  ["Apr", 23_100, 16_800],
  ["May", 29_900, 17_300],
  ["Jun", 34_200, 18_100],
  ["Jul", 31_800, 19_600],
  ["Aug", 36_400, 20_200],
].map(([month, revenue, costs], index) => ({
  month,
  revenue,
  costs,
  internalId: `acct_${index}`,
}));

export const INSTALLS = [
  { chart: "Line", installs: 940 },
  { chart: "Bar", installs: 870 },
  { chart: "Area", installs: 610 },
  { chart: "Funnel", installs: 380 },
  { chart: "Sankey", installs: 290 },
];

const VISITS = [
  [1240, 820],
  [1310, 870],
  [1190, 910],
  [1420, 960],
  [1580, 1010],
  [1510, null],
  [1690, 1120],
  [1760, 1180],
  [1640, 1230],
  [1830, 1190],
  [1950, 1310],
  [2080, 1360],
];

export const TRAFFIC = VISITS.map(([desktop, mobile], index) => ({
  date: new Date(Date.UTC(2026, 11, 1) + index * DAY),
  desktop,
  mobile,
}));

const LONG_LENGTH = 5000;

export const LONG_SERIES = Array.from({ length: LONG_LENGTH }, (_, index) => ({
  date: new Date(Date.UTC(2013, 0, 1) + index * DAY),
  price: Math.round(
    220 +
      index * 0.05 +
      Math.sin(index / 180) * 60 +
      Math.sin(index / 37) * 18 +
      (index === 3210 ? 190 : 0)
  ),
}));

export const FLOW: SankeyData = {
  nodes: [
    { name: "Search", category: "source" },
    { name: "Social", category: "source" },
    { name: "Direct", category: "source" },
    { name: "Docs", category: "landing" },
    { name: "Home", category: "landing" },
    { name: "Installed", category: "outcome" },
    { name: "Left", category: "outcome" },
  ],
  links: [
    { source: 0, target: 3, value: 4200 },
    { source: 0, target: 4, value: 1800 },
    { source: 1, target: 4, value: 2600 },
    { source: 2, target: 3, value: 1500 },
    { source: 2, target: 4, value: 2100 },
    { source: 3, target: 5, value: 3100 },
    { source: 3, target: 6, value: 2600 },
    { source: 4, target: 5, value: 1900 },
    { source: 4, target: 6, value: 4600 },
  ],
};

const wave = (index: number, seed: number) =>
  Math.sin(index * 1.7 + seed) * 0.6 + Math.sin(index * 0.6 + seed * 2) * 0.4;

const december = (index: number) =>
  new Date(Date.UTC(2026, 11, 1) + index * DAY);

export const SIGNUPS = Array.from({ length: 14 }, (_, index) => ({
  date: december(index),
  organic: Math.round(320 + index * 14 + wave(index, 1) * 60),
  paid: Math.round(180 + index * 6 + wave(index, 3) * 40),
  referral: Math.round(90 + index * 4 + wave(index, 5) * 25),
}));

export const ORDERS = Array.from({ length: 14 }, (_, index) => ({
  date: december(index),
  orders: Math.round(140 + index * 5 + wave(index, 2) * 35),
  average: Math.round(138 + index * 5),
}));

export const LATENCY = Array.from({ length: 30 }, (_, index) => ({
  date: december(index),
  api: Math.round(210 + wave(index, 1) * 70),
  web: Math.round(340 + wave(index, 4) * 90),
}));

export const PROFIT = Array.from({ length: 16 }, (_, index) => ({
  date: december(index),
  profit: Math.round(wave(index, 2) * 900 + index * 20 - 100),
}));

export const PRICES = Array.from({ length: 24 }, (_, index) => {
  const open = 180 + index * 0.8 + wave(index, 2) * 6;
  const close = 180 + (index + 1) * 0.8 + wave(index + 1, 2) * 6;
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    date: december(index),
    open: round(open),
    high: round(Math.max(open, close) + 2 + Math.abs(wave(index, 7)) * 2),
    low: round(Math.min(open, close) - 2 - Math.abs(wave(index, 9)) * 2),
    close: round(close),
  };
});

export const CASH_FLOW = [
  { label: "Start", value: 420, total: true },
  { label: "Sales", value: 130 },
  { label: "Goods", value: -180 },
  { label: "Payroll", value: -140 },
  { label: "Ads", value: -60 },
  { label: "Net", total: true },
];

export const RESPONSE_TIMES = [
  {
    page: "Login",
    values: [82, 91, 96, 101, 104, 108, 110, 115, 119, 124, 187],
  },
  {
    page: "Search",
    values: [148, 163, 171, 180, 188, 196, 204, 215, 246, 418],
  },
  {
    page: "Checkout",
    values: [172, 190, 207, 213, 224, 301, 338, 352, 370, 402],
  },
  { page: "Profile", values: [71, 76, 80, 84, 86, 89, 91, 94, 97, 101, 139] },
];

export const DEVICES = [
  { label: "Phone", value: 5200, color: "var(--chart-1)" },
  { label: "Laptop", value: 3900, color: "var(--chart-2)" },
  { label: "Tablet", value: 900, color: "var(--chart-3)" },
  { label: "Watch", value: 240, color: "var(--chart-4)" },
];

export const GOALS = [
  { label: "Installs", value: 780, maxValue: 1000 },
  { label: "Stars", value: 460, maxValue: 500 },
  { label: "Articles", value: 3, maxValue: 12 },
];

export const CHECKOUT = [
  { label: "Visits", value: 12_000 },
  { label: "Cart", value: 5400 },
  { label: "Checkout", value: 2300 },
  { label: "Paid", value: 1650 },
];

export const METRICS = [
  { key: "speed", label: "Speed" },
  { key: "docs", label: "Docs" },
  { key: "price", label: "Price" },
  { key: "support", label: "Support" },
  { key: "design", label: "Design" },
];

export const PLANS = [
  {
    label: "Starter",
    values: { speed: 62, docs: 80, price: 95, support: 40, design: 70 },
  },
  {
    label: "Team",
    values: { speed: 88, docs: 80, price: 60, support: 85, design: 78 },
  },
];

export const HOURS = Array.from({ length: 24 }, (_, hour) => ({
  time: `${String(hour).padStart(2, "0")}:00`,
  visits: Math.round(
    420 + Math.sin(((hour - 8) / 24) * Math.PI * 2) * 330 + wave(hour, 2) * 40
  ),
}));

export const WEEKLY_INSTALLS = [31, 34, 29, 42, 47, 45, 58, 63, 60, 74].map(
  (installs, index) => ({ week: `Week ${index + 1}`, installs })
);

export const BUDGET = {
  name: "Budget",
  children: [
    {
      name: "Product",
      children: [
        { name: "Engineering", value: 420 },
        { name: "Design", value: 160 },
        { name: "Research", value: 80 },
      ],
    },
    {
      name: "Growth",
      children: [
        { name: "Ads", value: 210 },
        { name: "Content", value: 90 },
      ],
    },
    {
      name: "Operations",
      children: [
        { name: "Cloud", value: 140 },
        { name: "Support", value: 110 },
      ],
    },
  ],
};

// Local midnights: calendars and schedules are drawn in the viewer's own days.
const FIRST_SUNDAY = { year: 2026, month: 6, day: 5 };

export const COMMITS: HeatmapColumn[] = Array.from(
  { length: 24 },
  (_, week) => ({
    bin: week,
    bins: Array.from({ length: 7 }, (_day, weekday) => {
      const index = week * 7 + weekday;
      const isWeekend = weekday === 0 || weekday === 6;
      const size = Math.round((wave(index, 3) + 0.7) * (isWeekend ? 2 : 5));
      return {
        bin: weekday,
        count: Math.max(0, size),
        date: new Date(
          FIRST_SUNDAY.year,
          FIRST_SUNDAY.month,
          FIRST_SUNDAY.day + index
        ),
      };
    }),
  })
);

export const RELEASE = [
  {
    id: "spec",
    name: "Write spec",
    segments: [{ kind: "done", start: "2026-12-01", end: "2026-12-06" }],
    progress: 1,
  },
  {
    id: "api",
    name: "Build API",
    segments: [{ kind: "active", start: "2026-12-06", end: "2026-12-16" }],
    progress: 0.6,
    dependencies: ["spec"],
  },
  {
    id: "ui",
    name: "Build UI",
    segments: [{ kind: "active", start: "2026-12-07", end: "2026-12-18" }],
    progress: 0.4,
    dependencies: ["spec"],
  },
  {
    id: "qa",
    name: "Test release",
    segments: [{ kind: "planned", start: "2026-12-18", end: "2026-12-23" }],
    progress: 0,
    dependencies: ["api", "ui"],
  },
  {
    id: "support",
    name: "Support",
    segments: [{ kind: "planned", start: "2026-12-20", end: null }],
    dependencies: ["qa"],
  },
];

export const RELEASE_DAY = "2026-12-12";
