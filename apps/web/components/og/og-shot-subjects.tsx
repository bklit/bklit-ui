"use client";

import { chartLabels } from "@bklitui/studio";
import {
  type FeaturedChartExample,
  getChartPageExamples,
} from "@/components/charts/chart-examples";
import { validChartSlugs } from "@/components/charts/chart-slugs";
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
}

/** Examples that never tile well (interactive chrome that overflows a tile). */
const EXCLUDED_TITLES = new Set(["Line Chart - Trio with Brush"]);
const LOADING_TITLE = / - Loading\b/;

/**
 * Featured example per chart page when the page's first example doesn't read
 * well as a card: the line hero's legend + brush overflow a tile, and the
 * patterned donut says more than the plain pie.
 */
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
    label: chartLabels[slug as keyof typeof chartLabels] ?? slug,
    path: `/charts/${slug}`,
    section: "Charts",
    examples,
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
];

export const OG_SHOT_SUBJECTS: OgShotSubject[] = [
  ...validChartSlugs.map(chartSubject),
  ...DOCS_SUBJECTS,
];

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
 * pages, so short docs pages still fill the plane.
 */
export function fillerExamples(subject: OgShotSubject): FeaturedChartExample[] {
  const own = subject.examples.slice(1);
  if (own.length >= 6) {
    return own;
  }
  const extra = ["area-chart", "bar-chart", "line-chart", "pie-chart"]
    .filter((slug) => `chart:${slug}` !== subject.id)
    .flatMap((slug) => chartSubject(slug).examples.slice(0, 2));
  return [...own, ...extra];
}
