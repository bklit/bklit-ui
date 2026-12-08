#!/usr/bin/env node
/**
 * Tell IndexNow search engines (Bing, Yandex, Seznam, Naver, Yep) which pages
 * changed, so they recrawl now instead of on their own schedule. Bing's index
 * also feeds Copilot and ChatGPT search. Google does not use IndexNow.
 *
 * Reads the live sitemap and submits every URL whose `<lastmod>` falls within
 * the last `--days` days (default 3), or every URL with `--all`. Submitting a
 * page that has not changed is harmless, but resubmitting the whole site on
 * every deploy is what IndexNow asks sites not to do.
 *
 * Ownership is proven by the key file at `${BASE}/${KEY}.txt`
 * (apps/web/public/). The key is public by design.
 *
 * Usage: node apps/web/scripts/indexnow.mjs [--all] [--days N] [--dry-run]
 *   Site defaults to $INDEXNOW_BASE_URL or https://bklit.com.
 * Exits 1 if the submission is rejected.
 */

const KEY = "cff20d1eef50466da9ae9910beded120";
const ENDPOINT = "https://api.indexnow.org/indexnow";
/** IndexNow accepts at most 10,000 URLs per request. */
const MAX_URLS = 10_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const BASE = (process.env.INDEXNOW_BASE_URL ?? "https://bklit.com").replace(
  /\/$/,
  ""
);
const args = process.argv.slice(2);
const all = args.includes("--all");
const dryRun = args.includes("--dry-run");
const daysIndex = args.indexOf("--days");
const days = daysIndex === -1 ? 3 : Number(args[daysIndex + 1]);

if (!Number.isFinite(days) || days <= 0) {
  console.error("--days needs a positive number");
  process.exit(1);
}

const URL_ENTRY = /<url>([\s\S]*?)<\/url>/g;
const LOC = /<loc>([^<]+)<\/loc>/;
const LASTMOD = /<lastmod>([^<]+)<\/lastmod>/;

async function main() {
  const sitemapResponse = await fetch(`${BASE}/sitemap.xml`);
  if (!sitemapResponse.ok) {
    throw new Error(`sitemap: HTTP ${sitemapResponse.status}`);
  }
  const xml = await sitemapResponse.text();

  const since = Date.now() - days * DAY_MS;
  const entries = [...xml.matchAll(URL_ENTRY)].map(([, body]) => ({
    loc: body.match(LOC)?.[1]?.trim(),
    lastmod: body.match(LASTMOD)?.[1]?.trim(),
  }));
  const urls = entries
    .filter(({ loc }) => loc)
    .filter(
      ({ lastmod }) =>
        all || (lastmod !== undefined && Date.parse(lastmod) >= since)
    )
    .map(({ loc }) => loc)
    .slice(0, MAX_URLS);

  const scope = all ? "all pages" : `pages changed in the last ${days} days`;
  console.log(`${urls.length} of ${entries.length} URLs (${scope})`);
  if (urls.length === 0) {
    return;
  }
  for (const url of urls) {
    console.log(`  ${url}`);
  }
  if (dryRun) {
    console.log("Dry run: nothing submitted.");
    return;
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(BASE).host,
      key: KEY,
      keyLocation: `${BASE}/${KEY}.txt`,
      urlList: urls,
    }),
  });
  // 200 = accepted; 202 = accepted, key validation pending.
  if (response.status !== 200 && response.status !== 202) {
    const body = await response.text();
    throw new Error(`IndexNow: HTTP ${response.status} ${body}`.trim());
  }
  console.log(`Submitted (HTTP ${response.status}).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
