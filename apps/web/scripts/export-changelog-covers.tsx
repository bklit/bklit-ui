/**
 * Export the changelog's Plotter drawings to `public/changelog/<slug>.svg`:
 * flat 1600×900 masks, black on transparent. The Open Graph cards, and any
 * place that needs a plain image file, use these.
 *
 *   pnpm --filter web changelog:covers           # all of them
 *   pnpm --filter web changelog:covers <slug>…   # just these
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { changelogDrawings } from "@/components/changelog/changelog-drawings";
import { Choropleth } from "@/components/docs/component-gallery/choropleth";

/** Stronger than on the site: a card shows these lines at a smaller size. */
const OPACITY = { primary: 1, secondary: 0.4, guide: 0.18 };

// tsx compiles the drawings with the classic JSX runtime.
Object.assign(globalThis, { React });

const drawings: typeof changelogDrawings = {
  ...changelogDrawings,
  // Lazy on the site, and static markup can't wait for it.
  "2026-11-08-choropleth-camera": Choropleth,
};
const requested = process.argv.slice(2);

for (const slug of requested.length ? requested : Object.keys(drawings)) {
  const Drawing = drawings[slug];
  if (!Drawing) {
    throw new Error(`No drawing for ${slug} in changelog-drawings.tsx`);
  }
  let marks = renderToStaticMarkup(React.createElement(Drawing)).replaceAll(
    ' vector-effect="non-scaling-stroke"',
    ""
  );
  for (const [role, opacity] of Object.entries(OPACITY)) {
    marks = marks.replaceAll(
      `data-plotter-role="${role}"`,
      `opacity="${opacity}"`
    );
  }
  writeFileSync(
    join(import.meta.dirname, `../public/changelog/${slug}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="-111.1 0 782.2 440" fill="none" stroke="#000" stroke-width="1.1">${marks}</svg>\n`
  );
  console.log(slug);
}
