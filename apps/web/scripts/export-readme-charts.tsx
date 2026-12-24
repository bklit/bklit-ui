/**
 * Export the line drawings from `/docs/components` for the root README, and
 * rewrite the chart grid between its `charts:start` and `charts:end` comments.
 *
 *   pnpm --filter web readme:charts
 *
 * Each drawing is written twice. GitHub swaps `<picture>` sources to match the
 * reader's GitHub theme, while a media query inside one SVG would follow their
 * operating system instead.
 */
import "./ignore-css";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getPlate } from "@/components/docs/component-gallery/catalogue";
import { isChartSlug } from "../../../packages/studio/src/chart-slugs";

const COLUMNS = 4;
/** Display size. The stroke is scaled so that lines are 1px wide here. */
const WIDTH = 180;
const VIEW_BOX = { x: 24, y: 12, width: 512, height: 416 };
const HEIGHT = Math.round((WIDTH * VIEW_BOX.height) / VIEW_BOX.width);
const STROKE = Math.round((VIEW_BOX.width / WIDTH) * 100) / 100;
/** GitHub's default text colors. */
const INK = { light: "#1f2328", dark: "#f0f6fc" };
/** Stronger than on the site, because the drawings are smaller here. */
const OPACITY = { primary: 1, secondary: 0.4, guide: 0.18 };

const START =
  "<!-- charts:start (generated: pnpm --filter web readme:charts) -->";
const END = "<!-- charts:end -->";
const TITLE = /^title:\s*"?(.+?)"?\s*$/m;

const root = join(import.meta.dirname, "../../..");
const docsDir = join(root, "apps/web/content/docs/components");
const readmePath = join(root, "README.md");

// tsx compiles the drawings with the classic JSX runtime.
Object.assign(globalThis, { React });

function drawingMarks(slug: string) {
  const plate = getPlate(slug);
  if (!plate) {
    throw new Error(
      `No drawing for ${slug} in component-gallery/catalogue.tsx`
    );
  }
  let marks = renderToStaticMarkup(React.createElement(plate[0])).replaceAll(
    ' vector-effect="non-scaling-stroke"',
    ""
  );
  for (const [role, opacity] of Object.entries(OPACITY)) {
    marks = marks.replaceAll(
      `data-plotter-role="${role}"`,
      `opacity="${opacity}"`
    );
  }
  return marks;
}

function cell({ slug, title }: { slug: string; title: string }) {
  const docs = `https://bklit.com/docs/components/${slug}`;
  const image = `apps/web/public/readme/${slug}`;
  const studio = isChartSlug(slug)
    ? ` · <a href="https://bklit.com/studio?chart=${slug}">Studio</a>`
    : "";
  return `    <td align="center" valign="top" width="${100 / COLUMNS}%">
      <a href="${docs}">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="${image}-dark.svg" />
          <img src="${image}-light.svg" alt="${title}" width="${WIDTH}" />
        </picture>
      </a>
      <br />
      <strong>${title}</strong><br />
      <a href="${docs}">Docs</a>${studio}
    </td>`;
}

const charts = readdirSync(docsDir)
  .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
  .map((file) => {
    const title = readFileSync(join(docsDir, file), "utf8").match(TITLE)?.[1];
    if (!title) {
      throw new Error(`No title in ${file}`);
    }
    return { slug: file.replace(".mdx", ""), title };
  })
  .sort((a, b) => a.title.localeCompare(b.title));

for (const { slug } of charts) {
  const marks = drawingMarks(slug);
  for (const [theme, ink] of Object.entries(INK)) {
    writeFileSync(
      join(root, `apps/web/public/readme/${slug}-${theme}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="${Object.values(VIEW_BOX).join(" ")}" fill="none" stroke="${ink}" stroke-width="${STROKE}">${marks}</svg>\n`
    );
  }
}

const rows: string[] = [];
for (let i = 0; i < charts.length; i += COLUMNS) {
  const cells = charts.slice(i, i + COLUMNS).map(cell);
  rows.push(`  <tr>\n${cells.join("\n")}\n  </tr>`);
}

const readme = readFileSync(readmePath, "utf8");
const start = readme.indexOf(START);
const end = readme.indexOf(END);
if (start === -1 || end < start) {
  throw new Error(
    "README.md is missing its charts:start or charts:end comment"
  );
}
writeFileSync(
  readmePath,
  `${readme.slice(0, start)}${START}\n<table>\n${rows.join("\n")}\n</table>\n${readme.slice(end)}`
);
console.log(`${charts.length} charts written to README.md`);
