/**
 * Shared constants for the chart Open Graph images.
 *
 * Every card is a screenshot of an internal render page (`/og/charts/[chart]`,
 * `/og/docs/[slug]`, `/og/home`, `/og/changelog[/slug]`). Chart and docs cards
 * are the "product shot" (`components/og/og-shot.tsx`, tuned in `/lab/og`).
 *
 * In production the screenshots are static PNGs: CI captures them after each
 * deploy (`scripts/generate-og-images.mjs`), uploads them to Vercel Blob and
 * `/og-images/*` rewrites to the store (`next.config.mjs`). Without
 * `OG_IMAGES_BASE_URL` (local dev, previews) og:image falls back to the
 * on-demand headless Chrome routes under `/api/og/`.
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

/**
 * Public path of the CI-generated cards. `/og-images/v{version}/{key}.png` is
 * the screenshot of `/og/{key}`, stored in Blob at `og/v{version}/{key}.png`.
 * The version in the path means a `CHART_OG_VERSION` bump leaves every card
 * missing, so the next deploy regenerates them all.
 */
export const OG_IMAGES_PATH = "/og-images";

/** Whether og:image points at the CI-generated static cards. */
function staticOgImages(): boolean {
  return Boolean(process.env.OG_IMAGES_BASE_URL);
}

/**
 * og:image URL for render page `/og/{key}`: the static card when configured,
 * else the on-demand capture route. Only wide cards are generated (square
 * cards aren't advertised in metadata), so `square` always uses the route.
 */
function ogImageUrl(
  key: string,
  apiPath: string,
  format: ChartOgFormat
): string {
  if (format === "wide" && staticOgImages()) {
    return `${OG_IMAGES_PATH}/v${CHART_OG_VERSION}/${key}.png`;
  }
  return withFormat(`${apiPath}?v=${CHART_OG_VERSION}`, format);
}

/** `/charts/[chart]` og:image URL. */
export function chartOgImagePath(
  slug: string,
  format: ChartOgFormat = "wide"
): string {
  return ogImageUrl(`charts/${slug}`, `/api/og/charts/${slug}`, format);
}

/**
 * Docs utility pages with their own OG shot (`/og/docs/[slug]`). Each needs
 * its demos listed in `components/og/og-shot-subjects.tsx`.
 */
export const OG_DOCS_SLUGS = [
  "dither",
  "callout",
  "markers",
  "shader-reveal",
] as const;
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
  return ogImageUrl(`docs/${slug}`, `/api/og/docs/${slug}`, format);
}

/** Homepage og:image URL. */
export function homeOgImagePath(format: ChartOgFormat = "wide"): string {
  return ogImageUrl("home", "/api/og/home", format);
}

/** `/effects` og:image URL. */
export function effectsOgImagePath(format: ChartOgFormat = "wide"): string {
  return ogImageUrl("effects", "/api/og/effects", format);
}

/**
 * Internal render page the capture screenshots: `/og/charts/[chart]` for a
 * chart page, `/og/home` for the homepage (and the site-wide default PNG),
 * `/og/effects` for the effects page,
 * `/og/changelog[/slug]` for changelog cards. Not linked, noindex, disallowed in
 * robots.txt (`/og/`).
 */
export function chartOgRenderPath(
  subject: string,
  format: ChartOgFormat = "wide"
): string {
  let base = `/og/charts/${subject}`;
  if (subject === "home" || subject === "site:home") {
    base = "/og/home";
  } else if (subject === "site:effects") {
    base = "/og/effects";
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
  const key = slug ? `changelog/${slug}` : "changelog";
  return ogImageUrl(key, `/api/og/${key}`, "wide");
}
