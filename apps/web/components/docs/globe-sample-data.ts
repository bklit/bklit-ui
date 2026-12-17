/**
 * Sample web analytics for Globe Chart docs, recipes and gallery: live users
 * per city (markers) and 30-day visitors per country (the choropleth).
 * Country names match the world-countries TopoJSON the docs use.
 */

export interface GlobeSampleCity {
  id: string;
  name: string;
  country: string;
  /** [longitude, latitude] */
  coordinates: [number, number];
  /** Live users right now. */
  users: number;
}

export const GLOBE_SAMPLE_CITIES: readonly GlobeSampleCity[] = [
  {
    id: "london",
    name: "London",
    country: "United Kingdom",
    coordinates: [-0.13, 51.51],
    users: 10,
  },
  {
    id: "manchester",
    name: "Manchester",
    country: "United Kingdom",
    coordinates: [-2.24, 53.48],
    users: 3,
  },
  {
    id: "dublin",
    name: "Dublin",
    country: "Ireland",
    coordinates: [-6.26, 53.35],
    users: 2,
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    coordinates: [2.35, 48.86],
    users: 6,
  },
  {
    id: "berlin",
    name: "Berlin",
    country: "Germany",
    coordinates: [13.4, 52.52],
    users: 7,
  },
  {
    id: "munich",
    name: "Munich",
    country: "Germany",
    coordinates: [11.58, 48.14],
    users: 3,
  },
  {
    id: "amsterdam",
    name: "Amsterdam",
    country: "Netherlands",
    coordinates: [4.9, 52.37],
    users: 5,
  },
  {
    id: "stockholm",
    name: "Stockholm",
    country: "Sweden",
    coordinates: [18.07, 59.33],
    users: 3,
  },
  {
    id: "madrid",
    name: "Madrid",
    country: "Spain",
    coordinates: [-3.7, 40.42],
    users: 4,
  },
  {
    id: "lisbon",
    name: "Lisbon",
    country: "Portugal",
    coordinates: [-9.14, 38.72],
    users: 2,
  },
  {
    id: "warsaw",
    name: "Warsaw",
    country: "Poland",
    coordinates: [21.01, 52.23],
    users: 2,
  },
  {
    id: "zurich",
    name: "Zurich",
    country: "Switzerland",
    coordinates: [8.54, 47.37],
    users: 2,
  },
  {
    id: "milan",
    name: "Milan",
    country: "Italy",
    coordinates: [9.19, 45.46],
    users: 3,
  },
  {
    id: "istanbul",
    name: "Istanbul",
    country: "Turkey",
    coordinates: [28.98, 41.01],
    users: 2,
  },
  {
    id: "new-york",
    name: "New York",
    country: "United States of America",
    coordinates: [-74.01, 40.71],
    users: 14,
  },
  {
    id: "san-francisco",
    name: "San Francisco",
    country: "United States of America",
    coordinates: [-122.42, 37.77],
    users: 12,
  },
  {
    id: "austin",
    name: "Austin",
    country: "United States of America",
    coordinates: [-97.74, 30.27],
    users: 4,
  },
  {
    id: "chicago",
    name: "Chicago",
    country: "United States of America",
    coordinates: [-87.63, 41.88],
    users: 5,
  },
  {
    id: "seattle",
    name: "Seattle",
    country: "United States of America",
    coordinates: [-122.33, 47.61],
    users: 6,
  },
  {
    id: "toronto",
    name: "Toronto",
    country: "Canada",
    coordinates: [-79.38, 43.65],
    users: 5,
  },
  {
    id: "vancouver",
    name: "Vancouver",
    country: "Canada",
    coordinates: [-123.12, 49.28],
    users: 2,
  },
  {
    id: "mexico-city",
    name: "Mexico City",
    country: "Mexico",
    coordinates: [-99.13, 19.43],
    users: 3,
  },
  {
    id: "sao-paulo",
    name: "São Paulo",
    country: "Brazil",
    coordinates: [-46.63, -23.55],
    users: 5,
  },
  {
    id: "buenos-aires",
    name: "Buenos Aires",
    country: "Argentina",
    coordinates: [-58.38, -34.6],
    users: 2,
  },
  {
    id: "bogota",
    name: "Bogotá",
    country: "Colombia",
    coordinates: [-74.07, 4.71],
    users: 1,
  },
  {
    id: "lagos",
    name: "Lagos",
    country: "Nigeria",
    coordinates: [3.38, 6.52],
    users: 2,
  },
  {
    id: "nairobi",
    name: "Nairobi",
    country: "Kenya",
    coordinates: [36.82, -1.29],
    users: 1,
  },
  {
    id: "cape-town",
    name: "Cape Town",
    country: "South Africa",
    coordinates: [18.42, -33.92],
    users: 2,
  },
  {
    id: "cairo",
    name: "Cairo",
    country: "Egypt",
    coordinates: [31.24, 30.04],
    users: 1,
  },
  {
    id: "dubai",
    name: "Dubai",
    country: "United Arab Emirates",
    coordinates: [55.27, 25.2],
    users: 3,
  },
  {
    id: "bangalore",
    name: "Bangalore",
    country: "India",
    coordinates: [77.59, 12.97],
    users: 8,
  },
  {
    id: "mumbai",
    name: "Mumbai",
    country: "India",
    coordinates: [72.88, 19.08],
    users: 4,
  },
  {
    id: "singapore",
    name: "Singapore",
    country: "Singapore",
    coordinates: [103.82, 1.35],
    users: 4,
  },
  {
    id: "jakarta",
    name: "Jakarta",
    country: "Indonesia",
    coordinates: [106.85, -6.21],
    users: 2,
  },
  {
    id: "tokyo",
    name: "Tokyo",
    country: "Japan",
    coordinates: [139.69, 35.69],
    users: 9,
  },
  {
    id: "seoul",
    name: "Seoul",
    country: "South Korea",
    coordinates: [126.98, 37.57],
    users: 4,
  },
  {
    id: "shanghai",
    name: "Shanghai",
    country: "China",
    coordinates: [121.47, 31.23],
    users: 3,
  },
  {
    id: "taipei",
    name: "Taipei",
    country: "Taiwan",
    coordinates: [121.57, 25.03],
    users: 2,
  },
  {
    id: "sydney",
    name: "Sydney",
    country: "Australia",
    coordinates: [151.21, -33.87],
    users: 6,
  },
  {
    id: "melbourne",
    name: "Melbourne",
    country: "Australia",
    coordinates: [144.96, -37.81],
    users: 3,
  },
  {
    id: "auckland",
    name: "Auckland",
    country: "New Zealand",
    coordinates: [174.76, -36.85],
    users: 2,
  },
];

/** Deterministic 0..1 per string, so sample values don't shuffle on reload. */
function unitHash(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i++) {
    h = (h * 31 + text.charCodeAt(i) * (i + 1)) % 1_000_003;
  }
  return (h % 1000) / 1000;
}

/**
 * 30-day visitors for a country, or null for no data. Countries with live
 * cities scale with them; the rest get a seeded long tail, about half empty.
 */
export function countryVisitors(name: string): number | null {
  const live = GLOBE_SAMPLE_CITIES.filter((c) => c.country === name).reduce(
    (sum, c) => sum + c.users,
    0
  );
  const noise = unitHash(name);
  if (live > 0) {
    return Math.round(live * 420 * (0.8 + noise * 0.4));
  }
  if (noise < 0.45 || name === "Antarctica") {
    return null;
  }
  return Math.round(40 + noise ** 3 * 1800);
}

/** Quantile thresholds splitting non-null values into `count` buckets. */
export function quantileThresholds(
  values: readonly number[],
  count: number
): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const thresholds: number[] = [];
  for (let i = 1; i < count; i++) {
    const index = Math.floor((i / count) * sorted.length);
    thresholds.push(sorted[Math.min(sorted.length - 1, index)] ?? 0);
  }
  return thresholds;
}

export function bucketIndex(value: number, thresholds: readonly number[]) {
  let index = 0;
  while (index < thresholds.length && value >= (thresholds[index] ?? 0)) {
    index++;
  }
  return index;
}

/** Five-step sequential palette for visitor buckets (low → high). */
export const VISITOR_BUCKET_COLORS = [
  "var(--chart-scale-01)",
  "var(--chart-scale-02)",
  "var(--chart-scale-03)",
  "var(--chart-scale-04)",
  "var(--chart-scale-05)",
] as const;

export interface VisitorScale {
  /** Upper bounds of the first n-1 buckets. */
  thresholds: number[];
  /** Fill for a visitor count; `null` (no data) gets `noDataColor`. */
  colorFor: (visitors: number | null) => string;
}

/**
 * Quantile colour scale over the sample visitors of `countryNames`, using
 * `VISITOR_BUCKET_COLORS`.
 */
export function visitorScale(
  countryNames: readonly string[],
  noDataColor = "var(--muted)"
): VisitorScale {
  const values = countryNames.flatMap((name) => {
    const visitors = countryVisitors(name);
    return visitors === null ? [] : [visitors];
  });
  const thresholds = quantileThresholds(values, VISITOR_BUCKET_COLORS.length);
  return {
    thresholds,
    colorFor: (visitors) =>
      visitors === null
        ? noDataColor
        : (VISITOR_BUCKET_COLORS[bucketIndex(visitors, thresholds)] ??
          noDataColor),
  };
}
