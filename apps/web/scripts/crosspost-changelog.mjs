#!/usr/bin/env node
/**
 * Cross-post changelog entries to dev.to and Hashnode with a canonical URL
 * pointing back at bklit.com, so the copies send links (and readers) home
 * without competing with the original in search.
 *
 * Usage:
 *   node scripts/crosspost-changelog.mjs <entry.mdx | slug>... [--dry-run]
 *
 * Env (each platform is skipped when its secrets are missing):
 *   DEVTO_API_KEY                         dev.to → Settings → Extensions
 *   HASHNODE_TOKEN, HASHNODE_PUBLICATION_ID  Hashnode → Settings → Developer
 *   SITE_URL                              defaults to https://bklit.com
 *
 * Run by .github/workflows/crosspost-changelog.yml for entries added on main.
 */
import { readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
const FIELD_RE = /^(\w+):\s*(.*)$/;
const SVG_COVER_RE = /^!\[[^\]]*\]\(\/changelog\/[^)]+\.svg\)\s*$/gm;
const SITE_LINK_RE = /\]\(\//g;
const BLANK_LINES_RE = /\n{3,}/g;
const NON_ALNUM_RE = /[^a-z0-9]/g;
const MDX_EXT_RE = /\.mdx?$/;
const TRAILING_SLASH_RE = /\/$/;

const SITE_URL = (process.env.SITE_URL ?? "https://bklit.com").replace(
  TRAILING_SLASH_RE,
  ""
);
const CHANGELOG_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../content/changelog"
);
const DRY_RUN = process.argv.includes("--dry-run");

/** Minimal frontmatter reader for the fields changelog entries use. */
function parseEntry(source) {
  const match = source.match(FRONTMATTER_RE);
  if (!match) {
    throw new Error("Missing frontmatter");
  }
  const data = {};
  for (const line of match[1].split("\n")) {
    const field = line.match(FIELD_RE);
    if (!field) {
      continue;
    }
    const [, key, raw] = field;
    const value = raw.trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      data[key] = value
        .slice(1, -1)
        .split(",")
        .map((item) => item.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else {
      data[key] = value.replace(/^["']|["']$/g, "");
    }
  }
  return { data, body: match[2] };
}

/**
 * Markdown for other sites: drop the masked SVG cover art (it only renders
 * on bklit.com), make site links absolute, and credit the original.
 */
function toPortableMarkdown(body, url) {
  const portable = body
    .replace(SVG_COVER_RE, "")
    .replace(SITE_LINK_RE, `](${SITE_URL}/`)
    .replace(BLANK_LINES_RE, "\n\n")
    .trim();
  return `${portable}\n\n---\n\n*Originally published on the [Bklit UI changelog](${url}). Bklit UI is an open-source library of React chart components for shadcn/ui and React Native.*\n`;
}

/** dev.to: up to 4 lowercase alphanumeric tags. */
function devtoTags(tags) {
  const cleaned = tags
    .map((tag) => tag.toLowerCase().replace(NON_ALNUM_RE, ""))
    .filter(Boolean);
  return [...new Set(["react", ...cleaned])].slice(0, 4);
}

async function loadEntry(input) {
  const slug = basename(input).replace(MDX_EXT_RE, "");
  const source = await readFile(join(CHANGELOG_DIR, `${slug}.mdx`), "utf8");
  const { data, body } = parseEntry(source);
  const url = `${SITE_URL}/changelog/${slug}`;
  return {
    slug,
    url,
    title: data.title,
    description: data.description ?? "",
    tags: Array.isArray(data.tags) ? data.tags : [],
    coverImage: `${SITE_URL}/api/og/changelog/${slug}`,
    markdown: toPortableMarkdown(body, url),
  };
}

/** Retries for HTTP 429: dev.to only allows a few new articles per window. */
const MAX_RATE_LIMIT_RETRIES = 6;
const DEFAULT_RETRY_SECONDS = 60;

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

async function request(url, init, label) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, init);
    const text = await response.text();
    if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
      const retryAfter = Number(response.headers.get("retry-after"));
      const seconds =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter
          : DEFAULT_RETRY_SECONDS * (attempt + 1);
      console.log(`${label}: rate limited, retrying in ${seconds}s`);
      await sleep(seconds * 1000);
      continue;
    }
    if (!response.ok) {
      throw new Error(
        `${label}: HTTP ${response.status} ${text.slice(0, 500)}`
      );
    }
    return text ? JSON.parse(text) : {};
  }
}

async function postToDevto(entry) {
  const apiKey = process.env.DEVTO_API_KEY;
  if (!apiKey) {
    console.log("dev.to: DEVTO_API_KEY not set, skipping");
    return;
  }
  const headers = {
    "api-key": apiKey,
    "content-type": "application/json",
    accept: "application/vnd.forem.api-v1+json",
  };
  const existing = await request(
    "https://dev.to/api/articles/me/all?per_page=1000",
    { headers },
    "dev.to list"
  );
  if (existing.some((article) => article.canonical_url === entry.url)) {
    console.log(`dev.to: ${entry.slug} already posted, skipping`);
    return;
  }
  const article = {
    title: entry.title,
    body_markdown: entry.markdown,
    published: true,
    canonical_url: entry.url,
    description: entry.description,
    main_image: entry.coverImage,
    tags: devtoTags(entry.tags),
  };
  if (DRY_RUN) {
    console.log("dev.to (dry run):", JSON.stringify(article, null, 2));
    return;
  }
  const created = await request(
    "https://dev.to/api/articles",
    { method: "POST", headers, body: JSON.stringify({ article }) },
    "dev.to publish"
  );
  console.log(`dev.to: published ${created.url}`);
}

async function postToHashnode(entry) {
  const token = process.env.HASHNODE_TOKEN;
  const publicationId = process.env.HASHNODE_PUBLICATION_ID;
  if (!(token && publicationId)) {
    console.log(
      "Hashnode: HASHNODE_TOKEN / HASHNODE_PUBLICATION_ID not set, skipping"
    );
    return;
  }
  const input = {
    title: entry.title,
    subtitle: entry.description.slice(0, 250) || undefined,
    publicationId,
    contentMarkdown: entry.markdown,
    originalArticleURL: entry.url,
    coverImageOptions: { coverImageURL: entry.coverImage },
    tags: [
      { slug: "react", name: "React" },
      { slug: "data-visualization", name: "Data Visualization" },
    ],
  };
  if (DRY_RUN) {
    console.log("Hashnode (dry run):", JSON.stringify(input, null, 2));
    return;
  }
  const result = await request(
    "https://gql.hashnode.com",
    {
      method: "POST",
      headers: { authorization: token, "content-type": "application/json" },
      body: JSON.stringify({
        query:
          "mutation Publish($input: PublishPostInput!) { publishPost(input: $input) { post { url } } }",
        variables: { input },
      }),
    },
    "Hashnode publish"
  );
  if (result.errors?.length) {
    throw new Error(`Hashnode publish: ${JSON.stringify(result.errors)}`);
  }
  console.log(`Hashnode: published ${result.data.publishPost.post.url}`);
}

async function main() {
  const inputs = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  if (inputs.length === 0) {
    console.log("No changelog entries to cross-post.");
    return;
  }
  let failed = false;
  for (const input of inputs) {
    const entry = await loadEntry(input);
    console.log(`\n→ ${entry.title} (${entry.url})`);
    for (const post of [postToDevto, postToHashnode]) {
      try {
        await post(entry);
      } catch (error) {
        failed = true;
        console.error(error instanceof Error ? error.message : error);
      }
    }
  }
  if (failed) {
    process.exitCode = 1;
  }
}

await main();
