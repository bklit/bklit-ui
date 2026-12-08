#!/usr/bin/env node
/**
 * Warm the Open Graph image cache after a deploy.
 *
 * OG images (`/api/og/*`) are headless-Chrome captures that take 6–9 s cold.
 * Vercel's CDN caches them after the first request, but a new deployment
 * starts cold, and social crawlers (Facebook, LinkedIn) give up after a few
 * seconds. This requests every og:image the site advertises once, so the
 * crawlers hit a warm cache.
 *
 * Reads the sitemap, collects each page's og:image / twitter:image (only
 * `/api/og/` URLs; static images need no warming), then requests each image
 * a few at a time with retries.
 *
 * Usage: node apps/web/scripts/warm-og-images.mjs [baseUrl]
 *   baseUrl defaults to $OG_WARM_BASE_URL or https://bklit.com
 * Exits 1 if any image still fails after retries.
 */

const BASE = (
  process.argv[2] ??
  process.env.OG_WARM_BASE_URL ??
  "https://bklit.com"
).replace(/\/$/, "");
const PAGE_CONCURRENCY = 8;
/**
 * Each cold image is a Chrome capture. Concurrent requests share a function
 * instance's Chrome, and at 4 at a time heavy charts (gantt, heatmap,
 * sunburst) time out; 2 at a time keeps every capture well under its limit.
 */
const IMAGE_CONCURRENCY = 2;
const IMAGE_TIMEOUT_MS = 60_000;
const ATTEMPTS = 3;

const LOC = /<loc>([^<]+)<\/loc>/g;
const META_IMAGE =
  /<meta[^>]+(?:property|name)="(?:og:image|twitter:image)"[^>]+content="([^"]+)"/g;
const AMP = /&amp;/g;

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

/** Same path on BASE, so a preview base URL warms its own images. */
function onBase(url) {
  const { pathname, search } = new URL(url, BASE);
  return `${BASE}${pathname}${search}`;
}

async function sitemapPages() {
  const res = await fetch(`${BASE}/sitemap.xml`);
  if (!res.ok) {
    throw new Error(`sitemap.xml answered ${res.status}`);
  }
  const xml = await res.text();
  return [...xml.matchAll(LOC)].map((m) => onBase(m[1]));
}

async function pageImages(page) {
  try {
    const res = await fetch(page, { redirect: "follow" });
    if (!res.ok) {
      console.warn(`  page ${res.status}  ${page}`);
      return [];
    }
    const html = await res.text();
    return [...html.matchAll(META_IMAGE)]
      .map((m) => onBase(m[1].replace(AMP, "&")))
      .filter((url) => new URL(url).pathname.startsWith("/api/og/"));
  } catch (error) {
    console.warn(`  page failed  ${page}: ${error.message}`);
    return [];
  }
}

async function warm(url) {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const started = Date.now();
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
      });
      await res.arrayBuffer();
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      const cache = res.headers.get("x-vercel-cache") ?? "-";
      if (res.ok) {
        console.log(`  ${res.status} ${cache.padEnd(5)} ${seconds}s  ${url}`);
        return true;
      }
      console.warn(`  ${res.status} (attempt ${attempt}) ${seconds}s  ${url}`);
    } catch (error) {
      console.warn(`  error (attempt ${attempt})  ${url}: ${error.message}`);
    }
    await sleep(5000 * attempt);
  }
  return false;
}

const pages = await sitemapPages();
console.log(`Reading og:image from ${pages.length} pages on ${BASE}`);
const images = [
  ...new Set((await pool(pages, PAGE_CONCURRENCY, pageImages)).flat()),
];
console.log(`Warming ${images.length} OG images`);
const ok = await pool(images, IMAGE_CONCURRENCY, warm);
const failed = images.filter((_, i) => !ok[i]);
console.log(
  `Done: ${images.length - failed.length}/${images.length} warm` +
    (failed.length ? `, failed:\n${failed.join("\n")}` : "")
);
process.exit(failed.length ? 1 : 0);
