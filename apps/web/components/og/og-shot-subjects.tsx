"use client";

import {
  type FeaturedChartExample,
  getChartPageExamples,
} from "@/components/charts/chart-examples";
import {
  chartLabels,
  isChartSlug,
  validChartSlugs,
} from "@/components/charts/chart-slugs";
import {
  CalloutAreaDemo,
  CalloutBarDemo,
  CalloutMarkersDemo,
} from "@/components/docs/callout-demo";
import {
  DitherBarDemo,
  DitherDonutDemo,
  DitherHeroDemo,
  DitherHorizontalBarDemo,
  DitherRingsDemo,
  DitherStackedAreaDemo,
} from "@/components/docs/dither-demo";
import {
  MarkersCompactDemo,
  MarkersDemo,
} from "@/components/docs/markers-demo";
import {
  ShaderRevealOgArea,
  ShaderRevealOgElectric,
  ShaderRevealOgLines,
  ShaderRevealOgMatrix,
  ShaderRevealOgStrings,
} from "@/components/effects/shader-reveal-snapshots";
import { HomeAreaChart } from "@/components/home-area-chart";
import {
  HomeShowcaseChart,
  type HomeShowcaseId,
} from "@/components/home-components";

/**
 * What an OG shot photographs: a route's real examples, featured first.
 * Chart pages use their gallery examples; docs utility pages list their
 * page demos explicitly (they have no example registry).
 */
export interface OgShotSubject {
  id: string;
  label: string;
  /** Route shown in the path pill. */
  path: string;
  /** Section name in the window mode sidebar. */
  section: string;
  examples: FeaturedChartExample[];
  /** Title block over the plane (changelog, home, default cards). */
  headline?: OgShotHeadline;
  /** Some tile is a world map: wait for the world data before fitting. */
  needsWorld?: boolean;
}

export interface OgShotHeadline {
  /** Small line above the title (section, date). */
  eyebrow?: string;
  title: string;
}

/** Examples that never tile well (interactive chrome that overflows a tile). */
const EXCLUDED_TITLES = new Set(["Line Chart - Trio with Brush"]);
const LOADING_TITLE = / - Loading\b/;
/** "Area Chart - Interactive" → "Interactive" (picker labels). */
const EXAMPLE_PREFIX = /^.* - /;

/**
 * Featured example per chart page when the page's first example doesn't read
 * well as a card: the line hero's legend + brush overflow a tile, and the
 * patterned donut says more than the plain pie.
 */
/** Chart pages whose examples draw the world map (choropleth, globe). */
const WORLD_MAP_SLUGS = new Set(["choropleth-chart", "globe-chart"]);

const FEATURED_OVERRIDES: Partial<Record<string, string>> = {
  "line-chart": "Line Chart - Multiple Lines",
  "pie-chart": "Donut Chart - Patterns",
};

function chartSubject(slug: string): OgShotSubject {
  const examples = getChartPageExamples(slug).filter(
    (e) => !(EXCLUDED_TITLES.has(e.title) || LOADING_TITLE.test(e.title))
  );
  const override = FEATURED_OVERRIDES[slug];
  const index = override ? examples.findIndex((e) => e.title === override) : -1;
  if (index > 0) {
    examples.unshift(...examples.splice(index, 1));
  }
  return {
    id: `chart:${slug}`,
    label: isChartSlug(slug) ? chartLabels[slug] : slug,
    path: `/charts/${slug}`,
    section: "Charts",
    examples,
    needsWorld: WORLD_MAP_SLUGS.has(slug),
  };
}

function demo(
  title: string,
  Component: () => React.ReactNode,
  previewLayout: FeaturedChartExample["previewLayout"] = "cartesian"
): FeaturedChartExample {
  return { title, previewLayout, render: () => <Component /> };
}

const DOCS_SUBJECTS: OgShotSubject[] = [
  {
    id: "docs:dither",
    label: "Dither",
    path: "/docs/utility/dither",
    section: "Utility",
    examples: [
      demo("Dither", DitherHeroDemo),
      demo("Stacked", DitherStackedAreaDemo),
      demo("Bars", DitherBarDemo),
      demo("Donut", DitherDonutDemo, "compact"),
      demo("Horizontal", DitherHorizontalBarDemo),
      demo("Rings", DitherRingsDemo, "compact"),
    ],
  },
  {
    id: "docs:callout",
    label: "Callout",
    path: "/docs/utility/callout",
    section: "Utility",
    examples: [
      demo("Callout", CalloutAreaDemo),
      demo("Markers", CalloutMarkersDemo),
      demo("Bars", CalloutBarDemo),
    ],
  },
  {
    id: "docs:markers",
    label: "Markers",
    path: "/docs/utility/markers",
    section: "Utility",
    examples: [
      demo("Markers", MarkersDemo),
      demo("Compact", MarkersCompactDemo),
    ],
  },
  {
    id: "docs:shader-reveal",
    label: "Shader Reveal",
    path: "/docs/utility/shader-reveal",
    section: "Utility",
    examples: shaderRevealExamples(),
  },
];

/** Shader reveal tiles, each a still, lit frame (the capture can't animate). */
function shaderRevealExamples(): FeaturedChartExample[] {
  return [
    demo("Aurora", ShaderRevealOgLines),
    demo("Area", ShaderRevealOgArea),
    demo("Strings", ShaderRevealOgStrings),
    demo("Electric", ShaderRevealOgElectric),
    demo("Matrix", ShaderRevealOgMatrix),
  ];
}

/**
 * The homepage showcase charts, in an order where wide and round charts
 * alternate. Home and the site-wide default card photograph these.
 */
const SHOWCASE: {
  id: HomeShowcaseId;
  title: string;
  layout: FeaturedChartExample["previewLayout"];
}[] = [
  { id: "line", title: "Area", layout: "time-series" },
  { id: "pie", title: "Pie", layout: "compact" },
  { id: "bar", title: "Bar", layout: "cartesian" },
  { id: "gauge", title: "Gauge", layout: "compact" },
  { id: "choropleth", title: "Choropleth", layout: "wide" },
  { id: "radar", title: "Radar", layout: "compact" },
  { id: "heatmap", title: "Heatmap", layout: "heatmap" },
  { id: "ring", title: "Ring", layout: "compact" },
];

const showcaseExamples: FeaturedChartExample[] = SHOWCASE.map(
  ({ id, title, layout }) => ({
    title: `Showcase - ${title}`,
    previewLayout: layout,
    // The area chart without its scripted cursor / drag-to-select demo.
    render: () =>
      id === "line" ? (
        <HomeAreaChart aspectRatio="5 / 2" />
      ) : (
        <HomeShowcaseChart id={id} />
      ),
  })
);

/**
 * Site cards (home, default) fill a dense grid: the showcase first, then the
 * featured example of every chart page, so neighbours rarely repeat.
 */
const siteExamples: FeaturedChartExample[] = [
  ...showcaseExamples,
  ...validChartSlugs.flatMap((slug) => chartSubject(slug).examples.slice(0, 1)),
];

export interface SiteChartOption {
  /** Stored in the pick's `charts` list. */
  id: string;
  label: string;
  group: string;
  example: FeaturedChartExample;
}

/**
 * Charts a site card can show: the homepage showcase, then the featured
 * example of every chart and docs card (what their own OG images lead with).
 */
export const SITE_CHART_OPTIONS: SiteChartOption[] = [
  ...SHOWCASE.map(({ id, title }, i) => ({
    id: `showcase:${id}`,
    label: title,
    group: "Homepage showcase",
    example: showcaseExamples[i] as FeaturedChartExample,
  })),
  ...[...validChartSlugs.map(chartSubject), ...DOCS_SUBJECTS].flatMap(
    (subject) => {
      const [example] = subject.examples;
      return example
        ? [
            {
              id: subject.id,
              label: `${subject.label} · ${example.title.replace(EXAMPLE_PREFIX, "")}`,
              group:
                subject.section === "Charts"
                  ? "Chart OG cards"
                  : "Docs OG cards",
              example,
            },
          ]
        : [];
    }
  ),
];

/**
 * The home card, also the site-wide default (no headline, only charts).
 * `charts` picks and orders its tiles (first = featured; ids from
 * `SITE_CHART_OPTIONS`); empty uses every option.
 */
export function siteSubject(charts: readonly string[] = []): OgShotSubject {
  const chosen = charts
    .map((id) => SITE_CHART_OPTIONS.find((option) => option.id === id))
    .filter((option): option is SiteChartOption => option !== undefined);
  const examples =
    chosen.length > 0 ? chosen.map((option) => option.example) : siteExamples;
  return {
    id: "site:home",
    label: "Home",
    path: "/",
    section: "Site",
    examples,
    needsWorld:
      chosen.length === 0 ||
      chosen.some(
        (o) =>
          o.id === "showcase:choropleth" ||
          (o.id.startsWith("chart:") && WORLD_MAP_SLUGS.has(o.id.slice(6)))
      ),
  };
}

/** The `/effects` card: lit shader reveal charts under an "Effects" title. */
export const EFFECTS_SUBJECT: OgShotSubject = {
  id: "site:effects",
  label: "Effects",
  path: "/effects",
  section: "Site",
  examples: shaderRevealExamples(),
  headline: { eyebrow: "Shader reveal", title: "Effects" },
};

const SITE_SUBJECTS: OgShotSubject[] = [siteSubject()];

export const OG_SHOT_SUBJECTS: OgShotSubject[] = [
  ...validChartSlugs.map(chartSubject),
  ...DOCS_SUBJECTS,
  ...SITE_SUBJECTS,
];

/** What a changelog card needs from its entry (plain data, server-safe). */
export interface OgChangelogEntry {
  slug: string;
  title: string;
  /** Formatted date, e.g. "Dec 7, 2026". */
  date?: string;
  /** Cover illustration under `public/changelog/` (black on transparent). */
  image?: string;
}

/**
 * A changelog cover, painted in the card's ink through a mask (covers are
 * black-on-transparent 16:9 SVGs). It fills the whole tile panel (the fit
 * box is the nearest positioned ancestor), scaled by the config's
 * `illustrationScale` and clipped at the tile edge.
 */
function ChangelogIllustration({ src }: { src: string }) {
  const mask = `url("${src}") center / calc(var(--og-illustration-scale, 1) * 100%) auto no-repeat`;
  return (
    <div
      className="absolute inset-0 bg-foreground/85"
      style={{ mask, WebkitMask: mask }}
    />
  );
}

function illustrationExample(
  entry: OgChangelogEntry
): FeaturedChartExample | null {
  const { image } = entry;
  if (!image) {
    return null;
  }
  return {
    title: `Changelog - ${entry.title}`,
    previewLayout: "cartesian",
    render: () => <ChangelogIllustration src={image} />,
  };
}

/** Neighbour tiles: the entries nearest this one in the changelog. */
const CHANGELOG_NEIGHBOURS = 8;

/**
 * A changelog card: the entry's cover illustration as the featured tile,
 * neighbouring entries' covers around it (the homepage showcase when the
 * entry has no cover). `title` / `eyebrow` override the headline (the
 * changelog index card). `entries` is the whole changelog, newest first.
 */
export function changelogSubject(
  entry: OgChangelogEntry | undefined,
  {
    title,
    eyebrow,
    entries = [],
  }: { title?: string; eyebrow?: string; entries?: OgChangelogEntry[] } = {}
): OgShotSubject {
  const featured = entry ? illustrationExample(entry) : null;
  const index = entry ? entries.findIndex((e) => e.slug === entry.slug) : -1;
  const neighbours = entries
    .map((e, i) => ({ e, distance: Math.abs(i - index) }))
    .filter(({ e }) => e.slug !== entry?.slug)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, CHANGELOG_NEIGHBOURS)
    .map(({ e }) => illustrationExample(e))
    .filter((example): example is FeaturedChartExample => example !== null);
  return {
    id: entry ? `changelog:${entry.slug}` : "changelog",
    label: title ?? entry?.title ?? "Changelog",
    path: entry ? `/changelog/${entry.slug}` : "/changelog",
    section: "Changelog",
    examples: featured ? [featured, ...neighbours] : showcaseExamples,
    headline: {
      eyebrow:
        eyebrow ?? ["Changelog", entry?.date].filter(Boolean).join(" · "),
      title: title ?? entry?.title ?? "Changelog",
    },
    needsWorld: !featured,
  };
}

export function getOgShotSubject(id: string): OgShotSubject {
  return (
    OG_SHOT_SUBJECTS.find((s) => s.id === id) ??
    (OG_SHOT_SUBJECTS[0] as OgShotSubject)
  );
}

/** Sidebar entries for the window mode: the section's sibling pages. */
export function sidebarEntries(subject: OgShotSubject): string[] {
  return OG_SHOT_SUBJECTS.filter((s) => s.section === subject.section).map(
    (s) => s.label
  );
}

/**
 * Neighbour tiles beyond the page's own examples come from other chart
 * pages, so short docs pages still fill the plane. Site cards (home,
 * default) keep to their picked charts.
 */
export function fillerExamples(subject: OgShotSubject): FeaturedChartExample[] {
  const own = subject.examples.slice(1);
  // Site cards show exactly the charts their pick lists (repeating them).
  if (own.length >= 6 || (subject.section === "Site" && own.length > 0)) {
    return own;
  }
  const extra = ["area-chart", "bar-chart", "line-chart", "pie-chart"]
    .filter((slug) => `chart:${slug}` !== subject.id)
    .flatMap((slug) => chartSubject(slug).examples.slice(0, 2));
  return [...own, ...extra];
}
