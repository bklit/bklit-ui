import type { BlockSlug } from "@/blocks/manifest";

export interface BlockCatalogEntry {
  slug: BlockSlug;
  title: string;
  summary: string;
  /** Docs for the charts the block is built from. */
  charts: readonly { label: string; href: string }[];
}

const SPARKLINE = {
  label: "Sparkline",
  href: "/docs/components/sparkline",
} as const;

/** Copy for `/blocks`, in page order. */
export const blockCatalog: readonly BlockCatalogEntry[] = [
  {
    slug: "saas-analytics-dashboard-01",
    title: "SaaS analytics dashboard",
    summary:
      "Track monthly revenue against the previous year, signups split by plan, and how many trials activate and start paying. Four KPIs with 12-month sparklines sit on top, and every total is calculated from one typed data file.",
    charts: [
      { label: "Line chart", href: "/docs/components/line-chart" },
      { label: "Bar chart", href: "/docs/components/bar-chart" },
      { label: "Funnel chart", href: "/docs/components/funnel-chart" },
      SPARKLINE,
    ],
  },
  {
    slug: "finance-dashboard-01",
    title: "Finance dashboard",
    summary:
      "Show a portfolio with daily candlesticks and volume, a profit/loss line that changes color at zero, and allocation by asset class. The holdings table lists value, profit and a price sparkline for each position.",
    charts: [
      {
        label: "Candlestick chart",
        href: "/docs/components/candlestick-chart",
      },
      { label: "Composed chart", href: "/docs/components/composed-chart" },
      { label: "Profit/loss line", href: "/docs/components/profit-loss-line" },
      { label: "Pie chart", href: "/docs/components/pie-chart" },
      SPARKLINE,
    ],
  },
  {
    slug: "stat-card-area-01",
    title: "Revenue stat card with area chart",
    summary:
      "A KPI card showing average monthly revenue over an area sparkline. Hover a month to swap in its value and its change from the month before.",
    charts: [SPARKLINE],
  },
  {
    slug: "stat-card-line-01",
    title: "Sessions stat card with line chart",
    summary:
      "A compact card for daily sessions with a line sparkline and a trend badge. The headline number updates as you move across the days.",
    charts: [SPARKLINE],
  },
  {
    slug: "stat-card-choropleth-01",
    title: "Visitor map stat card",
    summary:
      "A world map shaded by visitors per country, with the total and trend above it. Hover a country to read its own count.",
    charts: [
      { label: "Choropleth chart", href: "/docs/components/choropleth-chart" },
    ],
  },
];
