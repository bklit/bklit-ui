import type * as PageTree from "fumadocs-core/page-tree";
import { SITE_SUMMARY } from "@/lib/agent/site-markdown";
import { getReferenceHeadline } from "@/lib/benchmark-reference";
import { compareLibraries } from "@/lib/compare";
import { siteNavLinks } from "@/lib/site-nav-links";
import { SITE_URL } from "@/lib/site-url";
import { source } from "@/lib/source";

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

interface Section {
  title: string;
  entries: DocEntry[];
}

const pagesByUrl = new Map(
  source.getPages().map((page) => [page.url, page] as const)
);

function toEntry(url: string): DocEntry | undefined {
  const page = pagesByUrl.get(url);
  if (!page) {
    return;
  }
  return {
    title: page.data.title ?? page.url,
    url: page.url,
    description: page.data.description,
  };
}

function collectEntries(node: PageTree.Node, entries: DocEntry[]) {
  if (node.type === "page") {
    const entry = toEntry(node.url);
    if (entry) {
      entries.push(entry);
    }
    return;
  }
  if (node.type === "folder") {
    if (node.index) {
      collectEntries(node.index, entries);
    }
    for (const child of node.children) {
      if (child.type === "page" && child.url === node.index?.url) {
        continue;
      }
      collectEntries(child, entries);
    }
  }
}

function buildSections(): Section[] {
  const sections: Section[] = [];
  for (const node of source.pageTree.children) {
    if (node.type === "separator") {
      sections.push({ title: String(node.name ?? "Docs"), entries: [] });
      continue;
    }
    if (sections.length === 0) {
      sections.push({ title: "Docs", entries: [] });
    }
    const current = sections.at(-1);
    if (current) {
      collectEntries(node, current.entries);
    }
  }

  // Docs pages that aren't in the sidebar tree (introduction, installation,
  // components overview), ordered like the sidebar's "Getting Started" links.
  const listed = new Set(
    sections.flatMap((section) => section.entries.map((entry) => entry.url))
  );
  const navRank = (url: string) => {
    if (url === "/docs") {
      return -1;
    }
    const index = siteNavLinks.findIndex((link) => link.url === url);
    return index === -1 ? siteNavLinks.length : index;
  };
  const gettingStarted = [...pagesByUrl.keys()]
    .filter((url) => !listed.has(url))
    .sort((a, b) => navRank(a) - navRank(b) || a.localeCompare(b))
    .map(toEntry)
    .filter((entry): entry is DocEntry => Boolean(entry));

  return [
    { title: "Getting Started", entries: gettingStarted },
    ...sections,
  ].filter((section) => section.entries.length > 0);
}

function formatEntry({ title, url, description }: DocEntry) {
  const link = `- [${title}](${SITE_URL}${url})`;
  return description ? `${link}: ${description}` : link;
}

export function GET() {
  const lines = ["# Bklit UI", "", `> ${SUMMARY}`, ""];

  for (const section of buildSections()) {
    lines.push(`## ${section.title}`, "", ...section.entries.map(formatEntry));
    lines.push("");
  }

  lines.push(
    "## Platforms",
    "",
    `- [React (web)](${SITE_URL}/docs/installation): SVG charts for any React app set up for shadcn/ui (Next.js, Vite, React Router, TanStack Start).`,
    `- [React Native and Expo (beta)](${SITE_URL}/docs/react-native): The same components and props on iOS and Android, drawn with Skia and animated with Reanimated. Bklit UI is not React-web-only.`,
    "",
    "## Compare",
    "",
    `- [Compare React chart libraries](${SITE_URL}/compare): Feature matrix of Bklit UI and ${compareLibraries.length} other chart libraries, with sourced facts.`,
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
    `- [Blocks](${SITE_URL}/blocks): Dashboard blocks composed from Bklit charts.`,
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
