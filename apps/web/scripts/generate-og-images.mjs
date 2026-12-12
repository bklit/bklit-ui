#!/usr/bin/env node
/**
 * Generate the static Open Graph cards after a production deploy.
 *
 * og:image on the site points at `/og-images/v{version}/{key}.png` (see
 * `lib/chart-og.ts`), which `next.config.mjs` rewrites to Vercel Blob. This
 * script fills that store: it reads the sitemap, collects every advertised
 * `/og-images/` URL, screenshots the matching render page `/og/{key}` on the
 * live site in local Chrome, and uploads the PNG to `og/v{version}/{key}.png`.
 *
 * By default only cards missing from the store are captured (a new chart,
 * docs page or changelog post). A `CHART_OG_VERSION` bump changes every path,
 * so all cards count as missing. `--all` recaptures everything at the current
 * version (the `og-generate` PR label in CI).
 *
 * Usage:
 *   node apps/web/scripts/generate-og-images.mjs [--all] [--dry-run] [baseUrl]
 *     baseUrl  defaults to $OG_BASE_URL or https://bklit.com
 *     --all    recapture every card, not just missing ones
 *     --dry-run  list what would be captured; no Chrome, no upload
 * Env:
 *   BLOB_READ_WRITE_TOKEN  Vercel Blob token (required unless --dry-run)
 *   CHROME_PATH            Chrome binary (default /usr/bin/google-chrome)
 * Exits 1 if any card fails after retries.
 */

import { list, put } from "@vercel/blob";
import puppeteer from "puppeteer-core";

const args = process.argv.slice(2);
const ALL = args.includes("--all");
const DRY_RUN = args.includes("--dry-run");
const BASE = (
  args.find((arg) => !arg.startsWith("--")) ??
  process.env.OG_BASE_URL ??
  "https://bklit.com"
).replace(/\/$/, "");
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const CHROME_PATH = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";

const OG_IMAGES_PATH = "/og-images/";
const BLOB_PREFIX = "og/";
/** Overwrites (`--all`) reach browsers and crawlers within the hour. */
const BLOB_MAX_AGE_SECONDS = 3600;

const PAGE_CONCURRENCY = 8;
const CAPTURE_CONCURRENCY = 3;
const ATTEMPTS = 3;

/** Mirrors `lib/og-capture.ts` / `lib/chart-og.ts`. */
const CARD_SELECTOR = "[data-og-card]";
const READY_SELECTOR = '[data-og-card][data-og-ready="true"]';
const WIDE = { width: 1200, height: 630 };
const NAVIGATION_TIMEOUT_MS = 30_000;
// The home card (25 tiles + world map) needs ~30s+ on a 2-core runner.
const READY_TIMEOUT_MS = 90_000;
const NETWORK_IDLE_TIMEOUT_MS = 5000;
const ANIMATIONS_TIMEOUT_MS = 4000;
const STABLE_FRAME_INTERVAL_MS = 150;
const STABLE_FRAME_MAX_ATTEMPTS = 16;
/** Choropleth world data (`lib/world-data-url.ts`); the only third party. */
const ALLOWED_THIRD_PARTY = ["https://raw.githubusercontent.com/"];

const LOC = /<loc>([^<]+)<\/loc>/g;
const META_IMAGE =
  /<meta[^>]+(?:property|name)="(?:og:image|twitter:image)"[^>]+content="([^"]+)"/g;
const AMP = /&amp;/g;
/** `v9/charts/area-chart.png` → `charts/area-chart`. */
const VERSIONED_KEY = /^v[^/]+\/(.+)\.png$/;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Run `task` over `items`, at most `limit` at a time. */
async function pool(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

async function sitemapPages() {
  const res = await fetch(`${BASE}/sitemap.xml`);
  if (!res.ok) {
    throw new Error(`sitemap.xml answered ${res.status}`);
  }
  const xml = await res.text();
  return [...xml.matchAll(LOC)].map((m) => {
    const { pathname, search } = new URL(m[1]);
    return `${BASE}${pathname}${search}`;
  });
}

/** Advertised image pathnames on `page`, e.g. `/og-images/v9/home.png`. */
async function pageImages(page) {
  try {
    const res = await fetch(page, { redirect: "follow" });
    if (!res.ok) {
      console.warn(`  page ${res.status}  ${page}`);
      return [];
    }
    const html = await res.text();
    return [...html.matchAll(META_IMAGE)].map(
      (m) => new URL(m[1].replace(AMP, "&"), BASE).pathname
    );
  } catch (error) {
    console.warn(`  page failed  ${page}: ${error.message}`);
    return [];
  }
}

/** `/og-images/v9/charts/area-chart.png` → blob path and render page. */
function cardFor(imagePath) {
  const rel = imagePath.slice(OG_IMAGES_PATH.length);
  const match = VERSIONED_KEY.exec(rel);
  if (!match) {
    return null;
  }
  return {
    imagePath,
    blobPath: `${BLOB_PREFIX}${rel}`,
    renderUrl: `${BASE}/og/${match[1]}`,
  };
}

async function existingBlobPaths() {
  const paths = new Set();
  let cursor;
  do {
    const page = await list({ prefix: BLOB_PREFIX, cursor, token: TOKEN });
    for (const blob of page.blobs) {
      paths.add(blob.pathname);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return paths;
}

/** Same-origin requests and the world data load; analytics etc. don't. */
function handleRequest(request) {
  const url = request.url();
  if (
    url.startsWith("data:") ||
    url.startsWith("blob:") ||
    ALLOWED_THIRD_PARTY.some((prefix) => url.startsWith(prefix))
  ) {
    request.continue();
    return;
  }
  const { origin, pathname } = new URL(url);
  if (origin !== BASE || pathname.startsWith("/api/op")) {
    request.abort();
    return;
  }
  request.continue();
}

async function waitForAnimations(page) {
  await Promise.race([
    page.evaluate(async () => {
      const finite = document.getAnimations().filter((animation) => {
        const iterations = animation.effect?.getComputedTiming().iterations;
        return iterations !== Number.POSITIVE_INFINITY;
      });
      await Promise.all(
        finite.map((animation) => animation.finished.catch(() => undefined))
      );
    }),
    sleep(ANIMATIONS_TIMEOUT_MS),
  ]);
}

/** Screenshot until two consecutive frames match (looping charts hit the cap). */
async function captureStableCard(page) {
  const card = await page.$(CARD_SELECTOR);
  if (!card) {
    throw new Error("OG card root not found");
  }
  let previous;
  for (let attempt = 0; attempt < STABLE_FRAME_MAX_ATTEMPTS; attempt++) {
    const frame = await card.screenshot({ type: "png" });
    if (previous && Buffer.compare(previous, frame) === 0) {
      return frame;
    }
    previous = frame;
    await sleep(STABLE_FRAME_INTERVAL_MS);
  }
  return previous;
}

async function capture(browser, renderUrl) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ ...WIDE, deviceScaleFactor: 1 });
    await page.emulateMediaFeatures([
      { name: "prefers-color-scheme", value: "dark" },
      { name: "prefers-reduced-motion", value: "reduce" },
    ]);
    // A retry in the same browser would get a 304 for the cached HTML.
    await page.setCacheEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", handleRequest);

    const response = await page.goto(renderUrl, {
      waitUntil: "domcontentloaded",
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    if (!response?.ok()) {
      throw new Error(`render page answered ${response?.status() ?? "none"}`);
    }
    await page.waitForSelector(READY_SELECTOR, { timeout: READY_TIMEOUT_MS });
    await page
      .waitForNetworkIdle({ idleTime: 250, timeout: NETWORK_IDLE_TIMEOUT_MS })
      .catch(() => undefined);
    await waitForAnimations(page);
    return await captureStableCard(page);
  } finally {
    await page.close().catch(() => undefined);
  }
}

async function generate(browser, card) {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const started = Date.now();
    try {
      const png = await capture(browser, card.renderUrl);
      await put(card.blobPath, Buffer.from(png), {
        access: "public",
        contentType: "image/png",
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: BLOB_MAX_AGE_SECONDS,
        token: TOKEN,
      });
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`  ok ${seconds}s  ${card.imagePath}`);
      return true;
    } catch (error) {
      console.warn(
        `  error (attempt ${attempt})  ${card.renderUrl}: ${error.message}`
      );
      await sleep(3000 * attempt);
    }
  }
  return false;
}

if (!(DRY_RUN || TOKEN)) {
  console.error("BLOB_READ_WRITE_TOKEN is not set.");
  process.exit(1);
}

const pages = await sitemapPages();
console.log(`Reading og:image from ${pages.length} pages on ${BASE}`);
const imagePaths = [
  ...new Set((await pool(pages, PAGE_CONCURRENCY, pageImages)).flat()),
];
const cards = imagePaths
  .filter((path) => path.startsWith(OG_IMAGES_PATH))
  .map(cardFor)
  .filter(Boolean);

if (cards.length === 0) {
  // OG_IMAGES_BASE_URL isn't set on the deployment, so og:image still uses
  // the on-demand /api/og routes. Nothing to generate.
  console.log(
    `No ${OG_IMAGES_PATH} images advertised on ${BASE}; is OG_IMAGES_BASE_URL set on Vercel?`
  );
  process.exit(0);
}

let targets = cards;
if (!ALL && TOKEN) {
  const existing = await existingBlobPaths();
  targets = cards.filter((card) => !existing.has(card.blobPath));
}
console.log(
  `${cards.length} cards advertised, ${targets.length} to generate` +
    (ALL ? " (--all)" : " (missing)")
);

if (DRY_RUN || targets.length === 0) {
  for (const card of targets) {
    console.log(`  ${card.blobPath}  ←  ${card.renderUrl}`);
  }
  process.exit(0);
}

const browser = await puppeteer.launch({
  executablePath: CHROME_PATH,
  headless: true,
  // SwiftShader WebGL fallback: the runner has no GPU, and shader reveal
  // tiles draw with WebGL.
  args: ["--no-sandbox", "--hide-scrollbars", "--enable-unsafe-swiftshader"],
});
let ok;
try {
  ok = await pool(targets, CAPTURE_CONCURRENCY, (card) =>
    generate(browser, card)
  );
} finally {
  await browser.close();
}
const failed = targets.filter((_, i) => !ok[i]);
console.log(
  `Done: ${targets.length - failed.length}/${targets.length} generated` +
    (failed.length
      ? `, failed:\n${failed.map((card) => card.renderUrl).join("\n")}`
      : "")
);
process.exit(failed.length ? 1 : 0);
