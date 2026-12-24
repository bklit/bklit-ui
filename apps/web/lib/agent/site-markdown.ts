import { SITE_URL } from "../site-url";
import { MARKDOWN_CONTENT_TYPE } from "./markdown-negotiation";

/** One-paragraph product summary shared by `/llms.txt` and the Markdown homepage. */
export const SITE_SUMMARY =
  "Bklit UI is an open-source (MIT), animated chart and data-viz component library for React, shadcn/ui and React Native, with 25 chart types. Install any chart from the shadcn registry, for example `npx shadcn@latest add @bklit/area-chart`, or run `npx @bklit/add area-chart` in a Tailwind CSS project that doesn't use shadcn/ui. Without Tailwind CSS, install the same charts as an npm package with its own CSS: `npm install @bklit/ui@beta`. It is not React-web-only: the web charts render SVG with d3, animate with Motion and theme with Tailwind 4 and CSS variables, and the React Native charts (beta) bring the same components and props to Expo apps on iOS and Android, drawn with Skia and animated with Reanimated. Charts are composable primitives (area, bar, box plot, candlestick, choropleth, composed, funnel, Gantt, gauge, globe, heatmap, line, live line, pie, profit/loss, radar, radial, ring, sankey, scatter, sparkline, sunburst, treemap, violin and waterfall, plus tiny inline Line/Area/Bar sparklines for tables and KPI cards, and utilities like Band, Weekends, Deadline, Trend Line, markers, and tooltips) installed as source, styled with gradients, patterns, dither fills or WebGL shader reveals. Line and area charts downsample long series to about 1.5 points per pixel. The interactive Studio tunes chart props and records animations; public Agent Skills (`npx skills add bklit/bklit-ui`) teach coding agents the API.";

const GITHUB_URL = "https://github.com/bklit/bklit-ui";

/** Markdown version of the homepage, served for `Accept: text/markdown`. */
export function homeMarkdown(): string {
  return `# Bklit UI - Charts for React and React Native

> ${SITE_SUMMARY}

## Install

Bklit UI ships through the shadcn registry under the \`@bklit\` namespace:

\`\`\`bash
npx shadcn@latest add @bklit/area-chart
\`\`\`

In a project that doesn't use shadcn/ui, use the Bklit CLI. It needs Tailwind CSS and sets up the rest (\`--yes\` skips its questions):

\`\`\`bash
npx @bklit/add area-chart
\`\`\`

Without Tailwind CSS, install the charts as a package (beta), import \`@bklit/ui/styles.css\` once and import the components from \`@bklit/ui\`:

\`\`\`bash
npm install @bklit/ui@beta
\`\`\`

Every component is a JSON registry item at \`${SITE_URL}/r/{name}.json\`; the full index is [registry.json](${SITE_URL}/r/registry.json).

## Explore

- [Documentation](${SITE_URL}/docs): Installation, theming, and the API of every chart primitive.
- [Installation](${SITE_URL}/docs/installation): Add charts with or without shadcn/ui, and the \`@bklit\` registry.
- [npm package](${SITE_URL}/docs/npm-package): The charts as \`@bklit/ui\`, with plain CSS and no Tailwind (beta).
- [Components](${SITE_URL}/docs/components): Every chart and utility component.
- [Charts gallery](${SITE_URL}/charts): Copy-paste examples for every chart type and variation.
- [Blocks](${SITE_URL}/blocks): Installable SaaS analytics, finance and stat card blocks composed from Bklit charts.
- [Recipes](${SITE_URL}/recipes): Ready-made chart recipes.
- [Studio](${SITE_URL}/studio): Interactive editor to tune chart props, palettes, and motion, then copy the code.
- [Benchmarks](${SITE_URL}/benchmarks): Live in-browser performance benchmarks against other React chart libraries.
- [Compare](${SITE_URL}/compare): Feature matrix and side-by-side comparisons with Recharts, Chart.js, ECharts, TanStack Charts, Nivo, visx, ApexCharts, MUI X Charts, Highcharts, Plotly and Tremor.
- [React Native](${SITE_URL}/docs/react-native): The same charts for Expo on iOS and Android (beta).
- [Showcase](${SITE_URL}/showcase): Real dashboards built with Bklit UI.
- [Changelog](${SITE_URL}/changelog): Release notes ([RSS](${SITE_URL}/changelog/rss.xml)).
- [GitHub](${GITHUB_URL}): Source code, issues, and MIT license.

## For agents

- [llms.txt](${SITE_URL}/llms.txt): Index of every docs page.
- [llms-full.txt](${SITE_URL}/llms-full.txt): Full content of every docs page as Markdown. Any single docs page is also available at its URL plus \`.md\`.
- [Agent Skills](${SITE_URL}/docs/skills): \`npx skills add bklit/bklit-ui\` installs skills for building, styling and migrating charts.
- [OpenAPI spec](${SITE_URL}/openapi.json): Docs search, registry, and Open Graph image endpoints.
- [Sitemap](${SITE_URL}/sitemap.xml)
`;
}

/** Markdown 404 body: what happened and where to go instead. */
export function notFoundMarkdown(pathname: string): string {
  // Percent-encode anything outside a conservative path alphabet so the
  // requested path can't inject Markdown.
  const safePath = pathname.replace(/[^A-Za-z0-9/._~-]/g, (char) =>
    encodeURIComponent(char)
  );
  return `# 404 - Page not found

There is no page at \`${safePath}\` on Bklit UI. It may have moved or never existed.

Try one of these instead:

- [Documentation](${SITE_URL}/docs)
- [llms.txt](${SITE_URL}/llms.txt): Index of every docs page.
- [Sitemap](${SITE_URL}/sitemap.xml)
- [Homepage](${SITE_URL}/)
`;
}

/** A Markdown response that tells caches it was chosen by the Accept header. */
export function markdownResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": MARKDOWN_CONTENT_TYPE,
      Vary: "Accept",
      ...(status === 404 ? { "X-Robots-Tag": "noindex" } : {}),
    },
  });
}
