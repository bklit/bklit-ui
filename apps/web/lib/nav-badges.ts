/**
 * Navigation badges — the single place to mark nav items as "New",
 * "Beta" (orange) or "Featured". Keyed by URL so the docs sidebar, the site header's mobile
 * menu, the site nav links and the site footer all pick up the same badge. Remove an entry
 * once the item is no longer new.
 */
export type NavBadgeKind = "beta" | "featured" | "new";

const navBadgesByUrl: Record<string, NavBadgeKind> = {
  "/charts/globe-chart": "new",
  "/docs/components/globe-chart": "new",
  "/charts/treemap-chart": "new",
  "/docs/components/treemap-chart": "new",
  "/docs/components/violin-chart": "new",
  "/charts/violin-chart": "new",
  "/docs/accessibility": "new",
  "/docs/react-native": "beta",
  "/docs/utility/callout": "new",
  "/docs/utility/particle-reveal": "new",
  "/docs/utility/shader-reveal": "new",
  "/effects": "new",
};

export function getNavBadge(url: string | undefined): NavBadgeKind | undefined {
  return url ? navBadgesByUrl[url] : undefined;
}
