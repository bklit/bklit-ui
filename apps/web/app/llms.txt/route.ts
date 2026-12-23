import { docsSections } from "@/lib/agent/docs-index";
import { SITE_SUMMARY } from "@/lib/agent/site-markdown";
import { getReferenceHeadline } from "@/lib/benchmark-reference";
import { compareLibraries } from "@/lib/compare";
import {
  SHADCN_CHARTS_PATH,
  shadcnChartsPage,
} from "@/lib/shadcn-charts-compare";
import { SITE_URL } from "@/lib/site-url";

/**
 * `/llms.txt` (https://llmstxt.org) — generated at build time from the docs
 * source and page tree, so every docs page is listed in sidebar order without
 * a hand-maintained file. The repo-root `llms.txt` (source-file links) is
 * generated separately by `scripts/generate-llms.mjs`.
 */
export const dynamic = "force-static";

const SUMMARY = SITE_SUMMARY;

interface DocEntry {
  title: string;
  url: string;
  description?: string;
}

function formatEntry({ title, url, description }: DocEntry) {
  const link = `- [${title}](${SITE_URL}${url})`;
  return description ? `${link}: ${description}` : link;
}

export function GET() {
  const lines = [
    "# Bklit UI",
    "",
    `> ${SUMMARY}`,
    "",
    `Every docs page is also available as Markdown: add \`.md\` to its URL (e.g. ${SITE_URL}/docs/installation.md) or request it with \`Accept: text/markdown\`. [llms-full.txt](${SITE_URL}/llms-full.txt) has the full content of every docs page in one file.`,
    "",
  ];

  for (const section of docsSections()) {
    const entries: DocEntry[] = section.pages.map((page) => ({
      title: page.data.title ?? page.url,
      url: page.url,
      description: page.data.description,
    }));
    lines.push(`## ${section.title}`, "", ...entries.map(formatEntry));
    lines.push("");
  }

  lines.push(
    "## Platforms",
    "",
    `- [React (web)](${SITE_URL}/docs/installation): SVG charts for any React app with Tailwind CSS, with or without shadcn/ui (Next.js, Vite, React Router, TanStack Start).`,
    `- [React (web) without Tailwind CSS (beta)](${SITE_URL}/docs/npm-package): The same charts as an npm package with its own CSS, \`npm install @bklit/ui@beta\`.`,
    `- [React Native and Expo (beta)](${SITE_URL}/docs/react-native): The same components and props on iOS and Android, drawn with Skia and animated with Reanimated. Bklit UI is not React-web-only.`,
    "",
    "## Compare",
    "",
    `- [Compare React chart libraries](${SITE_URL}/compare): Feature matrix of Bklit UI and ${compareLibraries.length} other chart libraries, with sourced facts.`,
    `- [${shadcnChartsPage.title}](${SITE_URL}${SHADCN_CHARTS_PATH}): ${shadcnChartsPage.description}`,
    ...compareLibraries.map(
      (library) =>
        `- [${library.heading}](${SITE_URL}/compare/${library.slug}): ${library.description}`
    ),
    ""
  );

  lines.push(
    "## Optional",
    "",
    `- [Charts gallery](${SITE_URL}/charts): Copy-paste examples for every chart type and variation.`,
    `- [Blocks](${SITE_URL}/blocks): Installable SaaS analytics, finance and stat card blocks composed from Bklit charts.`,
    `- [Studio](${SITE_URL}/studio): Interactive editor to tune chart props, palettes, and motion, then copy the code.`,
    `- [Benchmarks](${SITE_URL}/benchmarks): Dated reference run and live in-browser benchmarks (mount, update, hover, DOM size, bundle size) of Bklit UI vs Recharts, TanStack Charts, ECharts, Nivo, Chart.js, ApexCharts, visx, MUI X Charts, Highcharts and Plotly. ${getReferenceHeadline()}`,
    `- [Showcase](${SITE_URL}/showcase): Real dashboards and data experiences built with Bklit UI.`,
    `- [OpenAPI spec](${SITE_URL}/openapi.json): Machine-readable description of the docs search, shadcn registry, and Open Graph image endpoints.`,
    ""
  );

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
