/**
 * Slugs and names of every `/compare/[library]` page, in display order.
 * Kept apart from `lib/compare.ts` (copy, code samples) so client components
 * such as the site footer can list the pages without bundling that copy.
 */
export const compareIndex = [
  { slug: "recharts", name: "Recharts" },
  { slug: "chartjs", name: "Chart.js" },
  { slug: "echarts", name: "ECharts" },
  { slug: "tanstack-charts", name: "TanStack Charts" },
  { slug: "nivo", name: "Nivo" },
  { slug: "visx", name: "visx" },
  { slug: "apexcharts", name: "ApexCharts" },
  { slug: "mui-x-charts", name: "MUI X Charts" },
  { slug: "highcharts", name: "Highcharts" },
  { slug: "plotly", name: "Plotly" },
  { slug: "tremor", name: "Tremor" },
] as const;

export type CompareSlug = (typeof compareIndex)[number]["slug"];
