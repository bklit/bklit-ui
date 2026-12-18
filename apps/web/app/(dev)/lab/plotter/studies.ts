import { comparisonProfiles } from "@/components/compare/compare-features";
import {
  drawBlocks,
  drawEffects,
  drawGallery,
  drawReleases,
} from "@/components/design/plotter/fields";
import type { plotterWidths } from "@/components/design/plotter/plotter";
import {
  drawProfiles,
  drawShowcase,
  drawTiming,
} from "@/components/design/plotter/radial";
import { drawRecipes, drawSpring } from "@/components/design/plotter/redesigns";
import {
  cycle,
  type Frame,
  morphDuration,
} from "@/components/design/precision-geometry";
import { drawMorph } from "@/components/design/precision-surface";
import { RECIPES_HERO_DESCRIPTION } from "@/components/recipes/recipes-hero";

const profiles = comparisonProfiles("recharts");

export interface Study {
  id: string;
  group: "Redesigns" | "New placements" | "Reference";
  page: string;
  href: string;
  title: string;
  description: string;
  heading: string;
  lead: string;
  placement: string;
  size?: keyof typeof plotterWidths;
  draw: (frame: Frame) => void;
  duration: number;
}

export const studies: Study[] = [
  {
    id: "compare",
    group: "Redesigns",
    page: "Compare",
    href: "/compare",
    title: "Spring field",
    description:
      "A moving cross-section traces the spring’s overshoot and return across the original seven points.",
    heading: "Compare React chart libraries",
    lead: "How Bklit UI compares with the other React chart libraries, feature by feature. Every claim about another library is checked against its own docs, and the only performance numbers we quote come from our open benchmark.",
    placement:
      "The Compare header uses the original spring data, now shown as a surface up to 512px wide.",
    size: "wide",
    draw: drawSpring,
    duration: cycle,
  },
  {
    id: "recipes",
    group: "Redesigns",
    page: "Recipes",
    href: "/recipes",
    title: "Printing plates",
    description:
      "A moving ridge lifts five treatments of the same nine-point chart: grid, hatching, dots, range band and forecast.",
    heading: "Recipes",
    lead: RECIPES_HERO_DESCRIPTION,
    placement:
      "The five plates fill up to 560px beside the Recipes filters on desktop.",
    size: "feature",
    draw: drawRecipes,
    duration: cycle,
  },
  {
    id: "effects",
    group: "New placements",
    page: "Effects",
    href: "/effects",
    title: "Light loom",
    description:
      "A pulse of light follows the contours of a twisting sheet of chart lines.",
    heading: "Effects",
    lead: "GPU light for the charts you already have. Each effect rides the chart’s own enter animation, then wakes around the pointer on hover.",
    placement:
      "Use the open side of the Effects header to demonstrate a reveal before the live shader demos.",
    size: "wide",
    draw: drawEffects,
    duration: cycle,
  },
  {
    id: "blocks",
    group: "New placements",
    page: "Blocks",
    href: "/blocks",
    title: "Assembly",
    description:
      "Four modules slide into a single bar field. One ridge of data passes across their seams.",
    heading: "Blocks",
    lead: "Ready-to-go chart blocks for dashboards and analytics.",
    placement:
      "Keep the illustration small enough to show the first row of blocks without scrolling.",
    draw: drawBlocks,
    duration: cycle,
  },
  {
    id: "charts",
    group: "New placements",
    page: "Charts",
    href: "/charts",
    title: "Changing coordinates",
    description:
      "A row of columns bends into a radial chart, keeping the same continuous line across its tips.",
    heading: "React Chart Examples",
    lead: "Copy-paste examples for every Bklit UI chart, built for React and shadcn/ui. Preview each one live, copy the code or open it in Studio.",
    placement:
      "Use the gallery index only. Keep individual chart pages focused on the examples and controls.",
    draw: drawGallery,
    duration: cycle,
  },
  {
    id: "showcase",
    group: "New placements",
    page: "Showcase",
    href: "/showcase",
    title: "Constellation",
    description:
      "A moving point weaves through orbital paths around a globe. The points are illustrative, not user locations.",
    heading: "Showcase",
    lead: "Real dashboards and data experiences built with Bklit UI.",
    placement:
      "Introduce the community gallery on the right side of the Showcase header.",
    draw: drawShowcase,
    duration: cycle * 1.5,
  },
  {
    id: "benchmarks",
    group: "New placements",
    page: "Benchmarks",
    href: "/benchmarks",
    title: "Split times",
    description:
      "A needle tracks one of 38 running arcs. The lengths illustrate timing, not benchmark results.",
    heading: "Benchmarks",
    lead: "Every run uses the same seeded data, size, and chart type. Enter animations are shown for reference but never counted in the scores.",
    placement:
      "Beside the methodology introduction. Freeze it before a benchmark runs so it never competes for frame time.",
    size: "feature",
    draw: drawTiming,
    duration: cycle,
  },
  {
    id: "changelog",
    group: "New placements",
    page: "Changelog",
    href: "/changelog",
    title: "Release branches",
    description:
      "Individual changes diverge from a shared line and meet again at each release.",
    heading: "Changelog",
    lead: "New charts, primitives and fixes shipped to Bklit UI.",
    placement:
      "Beside the search field on the index. Keep the article covers and the scrollable date rail unchanged.",
    draw: drawReleases,
    duration: cycle,
  },
  {
    id: "profiles",
    group: "New placements",
    page: "Head to head",
    href: "/compare/recharts",
    title: "Feature profiles",
    description:
      "Two radar profiles separate along eight real feature axes. The accent marks Bklit UI; the second outline is Recharts.",
    heading: "Bklit UI vs Recharts",
    lead: "Compare the same two-series line chart, feature support and installation in both libraries.",
    placement:
      "A reusable header for /compare/[library]. This example reads the same coverage matrix as the profile dialog.",
    size: "wide",
    draw: (frame) => drawProfiles(frame, profiles),
    duration: cycle,
  },
  {
    id: "home",
    group: "Reference",
    page: "Homepage",
    href: "/",
    title: "Surface to Orbit",
    description:
      "The original homepage animation. Each ridge bends into a ring without breaking the highlighted trace.",
    heading: "Design engineered charts for React and React Native",
    lead: "Open-source, animated charts for shadcn/ui and Expo (beta).",
    placement:
      "Live reference. All studies use the same projection, palette and canvas sizing as this hero.",
    size: "home",
    draw: drawMorph,
    duration: morphDuration,
  },
];
