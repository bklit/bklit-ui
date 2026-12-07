/** Shared, deterministic sample data for the before / after box plot lab. */

/** Park–Miller PRNG so both servers draw the same samples. */
function rng(seed: number) {
  let a = seed * 7919 + 1;
  return () => {
    a = (a * 16_807) % 2_147_483_647;
    return (a - 1) / 2_147_483_646;
  };
}

/** Roughly normal samples (sum of uniforms), rounded to whole ms. */
function samples(seed: number, mean: number, spread: number, n = 60) {
  const next = rng(seed);
  return Array.from({ length: n }, () => {
    const z = next() + next() + next() + next() - 2;
    return Math.round(mean + z * spread);
  });
}

/** Response times per endpoint, with a couple of slow outliers each. */
export const LATENCY_ROWS = [
  { endpoint: "/login", mean: 120, spread: 40 },
  { endpoint: "/search", mean: 260, spread: 90 },
  { endpoint: "/feed", mean: 190, spread: 60 },
  { endpoint: "/upload", mean: 420, spread: 120 },
  { endpoint: "/export", mean: 340, spread: 160 },
  { endpoint: "/billing", mean: 160, spread: 45 },
].map((row, i) => ({
  endpoint: row.endpoint,
  values: [
    ...samples(i + 1, row.mean, row.spread),
    Math.round(row.mean + row.spread * 3.2),
    Math.round(row.mean + row.spread * 4),
  ],
}));

/** Two releases per endpoint, for grouped box plots. */
export const RELEASE_ROWS = LATENCY_ROWS.slice(0, 4).map((row, i) => ({
  endpoint: row.endpoint,
  before: row.values,
  after: samples(i + 20, (row.values[0] ?? 200) * 0.75, 50),
}));

/** Conversion rate per variant with a 95% confidence interval. */
export const AB_ROWS = [
  { variant: "Control", rate: 4.1, low: 3.6, high: 4.6 },
  { variant: "Short form", rate: 5.2, low: 4.6, high: 5.8 },
  { variant: "Social proof", rate: 4.7, low: 4.0, high: 5.4 },
  { variant: "Price anchor", rate: 6.0, low: 5.1, high: 6.9 },
  { variant: "Urgency", rate: 3.8, low: 3.1, high: 4.5 },
];
