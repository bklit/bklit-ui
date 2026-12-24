import type { Metadata } from "next";
import type { ChartSlug } from "@/components/charts/chart-slugs";
import {
  CHART_OG_SIZES,
  type ChartOgFormat,
  chartOgImagePath,
  docsOgImagePath,
  effectsOgImagePath,
  homeOgImagePath,
  type OgDocsSlug,
} from "@/lib/chart-og";
import { SITE_NAME as BASE_SITE_NAME } from "@/lib/site-name";
import { SITE_URL } from "@/lib/site-url";

export const SITE_NAME = BASE_SITE_NAME;

export const SITE_TITLE = "Bklit UI – Animated React Charts for shadcn/ui";

export const SITE_DESCRIPTION =
  "Open-source, animated chart components for React and React Native (Expo, beta). 25 chart types for shadcn/ui, built with d3 and Motion, themed with Tailwind CSS.";

/**
 * Platforms Bklit UI runs on, for structured data. The React Native charts
 * are in beta (`/docs/react-native`): tested on iOS, expected to work on
 * Android.
 */
export const SITE_PLATFORMS = [
  "React",
  "React Native",
  "Expo",
  "Web browsers",
  "iOS",
  "Android",
] as const;

export const GITHUB_URL = "https://github.com/bklit/bklit-ui";

/** Root `app/opengraph-image.png` (1200×630), served by the file convention. */
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: SITE_TITLE,
  type: "image/png",
} as const;

export interface OgImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
  type?: string;
}

interface PageMetadataOptions {
  /** Page title; the root `%s | Bklit UI` template is applied to `<title>`. */
  title: string;
  description: string;
  /** Path (starting with `/`) used for the canonical and `og:url`. */
  path: string;
  /** Defaults to the site-wide Open Graph image. */
  images?: OgImage[];
  ogType?: "website" | "article";
  /** Mark the page `noindex, follow`. */
  noIndex?: boolean;
  /** Use `title` verbatim (skip the `%s | Bklit UI` template). */
  absoluteTitle?: boolean;
}

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

/**
 * Per-route metadata with canonical, Open Graph, and Twitter card fields.
 * Open Graph / Twitter objects are replaced (not merged) by Next.js when a
 * child segment sets them, so every field is filled explicitly here.
 */
export function pageMetadata({
  title,
  description,
  path,
  images,
  ogType = "website",
  noIndex = false,
  absoluteTitle = false,
}: PageMetadataOptions): Metadata {
  const socialTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  const resolvedImages = (images ?? [DEFAULT_OG_IMAGE]).map((image) => ({
    ...image,
    alt: image.alt ?? socialTitle,
  }));

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: socialTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_US",
      type: ogType,
      images: resolvedImages,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      // The first image only: `summary_large_image` wants the 1.91:1 card.
      images: resolvedImages.slice(0, 1).map(({ url, alt }) => ({ url, alt })),
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/**
 * The 1200×630 letterbox card from a versioned capture route, as og:image and
 * twitter:image. The capture routes can also render a 1200×1200 card
 * (`format: "square"`), but it isn't listed: platforms such as Discord show
 * every og:image as a gallery, so a second image appears next to the first.
 */
function ogImages(
  path: (format: ChartOgFormat) => string,
  alt?: string
): OgImage[] {
  return [
    {
      url: path("wide"),
      ...CHART_OG_SIZES.wide,
      alt,
      type: "image/png",
    },
  ];
}

/**
 * `/charts/[chart]` (and its docs page) OG images: the page's examples as a
 * product shot (`/api/og/charts/[chart]`). Studio share links keep their
 * own `/api/og/studio` image.
 */
export function chartOgImages(slug: ChartSlug, alt: string): OgImage[] {
  return ogImages((format) => chartOgImagePath(slug, format), alt);
}

/**
 * `/docs/utility/[slug]` OG images: the page's demos as a product shot
 * (`/api/og/docs/[slug]`), for pages listed in `OG_DOCS_SLUGS`.
 */
export function docsOgImages(slug: OgDocsSlug, alt: string): OgImage[] {
  return ogImages((format) => docsOgImagePath(slug, format), alt);
}

/**
 * Homepage OG images: the homepage showcase charts on the same perspective
 * floor (`/api/og/home`). Other pages keep `DEFAULT_OG_IMAGE`.
 */
export function homeOgImages(alt?: string): OgImage[] {
  return ogImages(homeOgImagePath, alt);
}

/** `/effects` OG images: lit shader reveal charts under an "Effects" title. */
export function effectsOgImages(alt?: string): OgImage[] {
  return ogImages(effectsOgImagePath, alt);
}

/**
 * `SoftwareSourceCode` + `SoftwareApplication` for the library itself, shared
 * by the homepage and `/compare`, so search engines and LLMs read the same
 * platform list (web React and React Native) everywhere.
 */
export function softwareJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      "@id": `${SITE_URL}/#source`,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      url: SITE_URL,
      codeRepository: GITHUB_URL,
      programmingLanguage: ["TypeScript", "React", "React Native"],
      runtimePlatform: [...SITE_PLATFORMS],
      keywords:
        "React charts, React chart library, React Native charts, Expo charts, animated charts, shadcn/ui charts, shadcn chart registry, dashboard charts, data visualization",
      license: "https://opensource.org/licenses/MIT",
      isAccessibleForFree: true,
      image: absoluteUrl("/opengraph-image.png"),
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      url: SITE_URL,
      applicationCategory: "DeveloperApplication",
      applicationSubCategory: "Chart and data visualization component library",
      operatingSystem: "Web, iOS, Android",
      softwareRequirements:
        "React with shadcn/ui (web); React Native or Expo with Skia and Reanimated (mobile, beta)",
      license: "https://opensource.org/licenses/MIT",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      sameAs: [GITHUB_URL],
      image: absoluteUrl("/opengraph-image.png"),
    },
  ];
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
