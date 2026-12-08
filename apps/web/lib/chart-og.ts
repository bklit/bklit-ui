/**
 * Shared constants for the chart Open Graph images.
 *
 * `/api/og/charts/[chart]`, `/api/og/docs/[slug]` and `/api/og/home`
 * screenshot internal render pages (`/og/charts/[chart]`, `/og/docs/[slug]`,
 * `/og/home`) in headless Chrome. Chart and docs cards are the "product shot"
 * (`components/og/og-shot.tsx`, tuned in `/lab/og`).
 */

/**
 * Bump when the card design changes so social caches (X, LinkedIn, Slack,
 * Discord) fetch a fresh image: it is part of every og:image URL.
 */
export const CHART_OG_VERSION = "9";

/**
 * `wide` is the 1200×630 letterbox card (og:image / twitter:image). `square`
 * is a purpose-built 1200×1200 card, listed as a second og:image for
 * platforms that show 1:1 link previews.
 */
export type ChartOgFormat = "wide" | "square";

export const CHART_OG_SIZES = {
  wide: { width: 1200, height: 630 },
  square: { width: 1200, height: 1200 },
} as const satisfies Record<ChartOgFormat, { width: number; height: number }>;

export function isChartOgFormat(value: unknown): value is ChartOgFormat {
  return value === "wide" || value === "square";
}

/** Set to `"true"` on the card root once data, fonts and first paint are in. */
export const CHART_OG_READY_ATTR = "data-og-ready";

/** Card root element the capture screenshots. */
export const CHART_OG_CARD_ATTR = "data-og-card";

function withFormat(base: string, format: ChartOgFormat): string {
  return format === "square" ? `${base}&format=square` : base;
}

/** `/charts/[chart]` og:image URL. */
export function chartOgImagePath(
  slug: string,
  format: ChartOgFormat = "wide"
): string {
  return withFormat(`/api/og/charts/${slug}?v=${CHART_OG_VERSION}`, format);
}

/**
 * Docs utility pages with their own OG shot (`/og/docs/[slug]`). Each needs
 * its demos listed in `components/og/og-shot-subjects.tsx`.
 */
export const OG_DOCS_SLUGS = ["dither", "callout", "markers"] as const;
export type OgDocsSlug = (typeof OG_DOCS_SLUGS)[number];

export function isOgDocsSlug(value: string): value is OgDocsSlug {
  return (OG_DOCS_SLUGS as readonly string[]).includes(value);
}

/** Capture subject for a docs page (`captureOgCard`, `chartOgRenderPath`). */
const DOCS_SUBJECT_PREFIX = "docs:";
const CHANGELOG_SUBJECT_PREFIX = "changelog:";

export function docsOgSubject(slug: OgDocsSlug): string {
  return `${DOCS_SUBJECT_PREFIX}${slug}`;
}

/** `/docs/utility/[slug]` og:image URL. */
export function docsOgImagePath(
  slug: OgDocsSlug,
  format: ChartOgFormat = "wide"
): string {
  return withFormat(`/api/og/docs/${slug}?v=${CHART_OG_VERSION}`, format);
}

/** Homepage og:image URL. */
export function homeOgImagePath(format: ChartOgFormat = "wide"): string {
  return withFormat(`/api/og/home?v=${CHART_OG_VERSION}`, format);
}

/**
 * Internal render page the capture screenshots: `/og/charts/[chart]` for a
 * chart page, `/og/home` for the homepage, `/og/site` for the site-wide
 * default, `/og/changelog[/slug]` for changelog cards. Not linked, noindex, disallowed in
 * robots.txt (`/og/`).
 */
export function chartOgRenderPath(
  subject: string,
  format: ChartOgFormat = "wide"
): string {
  let base = `/og/charts/${subject}`;
  if (subject === "home" || subject === "site:home") {
    base = "/og/home";
  } else if (subject === "site:default") {
    base = "/og/site";
  } else if (subject === "changelog") {
    base = "/og/changelog";
  } else if (subject.startsWith(CHANGELOG_SUBJECT_PREFIX)) {
    base = `/og/changelog/${subject.slice(CHANGELOG_SUBJECT_PREFIX.length)}`;
  } else if (subject.startsWith(DOCS_SUBJECT_PREFIX)) {
    base = `/og/docs/${subject.slice(DOCS_SUBJECT_PREFIX.length)}`;
  }
  return format === "square" ? `${base}/square` : base;
}

/** Capture subject for a changelog entry, or the index card without one. */
export function changelogOgSubject(slug?: string): string {
  return slug ? `${CHANGELOG_SUBJECT_PREFIX}${slug}` : "changelog";
}

/**
 * Changelog og:image URL: the entry's tagged charts as a product shot with
 * its title (`/api/og/changelog/[slug]`), or the index card.
 */
export function changelogOgImagePath(slug?: string): string {
  const base = slug ? `/api/og/changelog/${slug}` : "/api/og/changelog";
  return `${base}?v=${CHART_OG_VERSION}`;
}
