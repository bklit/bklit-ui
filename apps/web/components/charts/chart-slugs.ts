import {
  type ChartSlug as StudioChartSlug,
  chartLabels as studioChartLabels,
  validChartSlugs as studioChartSlugs,
} from "@bklitui/studio";

// biome-ignore lint/performance/noBarrelFile: Studio's slug guard, for "Open in Studio" links
export {
  type ChartSlug as StudioChartSlug,
  isChartSlug as isStudioChartSlug,
} from "@bklitui/studio";

/**
 * Gallery charts without a Studio chart type: they get a `/charts/[slug]`
 * page, docs and OG cards, but no "Open in Studio" link.
 */
const galleryOnlyChartSlugs = ["globe-chart"] as const;

type GalleryOnlyChartSlug = (typeof galleryOnlyChartSlugs)[number];

/** Every chart with a gallery page: Studio charts plus gallery-only ones. */
export type ChartSlug = StudioChartSlug | GalleryOnlyChartSlug;

export const validChartSlugs: readonly ChartSlug[] = [
  ...studioChartSlugs,
  ...galleryOnlyChartSlugs.filter(
    (slug) => !(studioChartSlugs as readonly string[]).includes(slug)
  ),
];

export function isChartSlug(name: string): name is ChartSlug {
  return (validChartSlugs as readonly string[]).includes(name);
}

/** Display name per chart ("Area Chart"), Studio's labels plus gallery-only charts. */
export const chartLabels: Record<ChartSlug, string> = {
  "globe-chart": "Globe Chart",
  ...studioChartLabels,
};
