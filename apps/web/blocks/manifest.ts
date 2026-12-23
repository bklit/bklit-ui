export const statCardArea01Files = [
  "components/stat-card-area.tsx",
  "components/stat-card-chart.tsx",
  "components/stat-card-sparkline-hover.ts",
  "components/trend-badge.tsx",
  "data/revenue-series.ts",
] as const;

export const statCardLine01Files = [
  "components/stat-card-line.tsx",
  "components/stat-card-chart.tsx",
  "components/stat-card-sparkline-hover.ts",
  "components/trend-badge.tsx",
  "data/sessions-series.ts",
] as const;

export const statCardChoropleth01Files = [
  "components/stat-card-choropleth.tsx",
  "components/stat-card-choropleth-hover-bridge.tsx",
  "components/stat-card-chart.tsx",
  "components/trend-badge.tsx",
  "data/visitors.ts",
] as const;

export const saasAnalyticsDashboard01Files = [
  "components/saas-analytics-dashboard.tsx",
  "components/dashboard-panel.tsx",
  "data/saas-analytics.ts",
] as const;

export const financeDashboard01Files = [
  "components/finance-dashboard.tsx",
  "components/dashboard-panel.tsx",
  "data/finance-portfolio.ts",
] as const;

export const blockFileManifests = {
  "saas-analytics-dashboard-01": saasAnalyticsDashboard01Files,
  "finance-dashboard-01": financeDashboard01Files,
  "stat-card-area-01": statCardArea01Files,
  "stat-card-line-01": statCardLine01Files,
  "stat-card-choropleth-01": statCardChoropleth01Files,
} as const;

export type BlockSlug = keyof typeof blockFileManifests;

export const blockSlugs = Object.keys(blockFileManifests) as BlockSlug[];
