import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import {
  AGENT_MARKDOWN_EXPORT,
  remarkAgentMarkdown,
} from "../remark-agent-markdown";

/**
 * Docs code is what users (and agents, via /docs/<slug>.md and
 * /llms-full.txt) copy. It must import the files `shadcn add` installs, never
 * the private `@bklitui/ui` monorepo package.
 */
const webRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const docsRoot = join(webRoot, "content/docs");
const PRIVATE_PACKAGE = "@bklitui/ui";
const CHART_IMPORT_RE = /from\s+["']@\/components\/charts\/([^"']+)["']/g;
const SOURCE_EXT_RE = /\.tsx?$/;
const INDEX_RE = /\/index$/;

function agentMarkdown(mdx: string): string {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMdx)
    .use(remarkGfm)
    .use(remarkAgentMarkdown, { siteUrl: "https://bklit.com" });
  const file = { data: {} as Record<string, unknown>, value: mdx };
  processor.runSync(processor.parse(mdx), file as any);
  return String(file.data[AGENT_MARKDOWN_EXPORT]);
}

function installedChartFiles(): Set<string> {
  const registry = JSON.parse(
    readFileSync(join(webRoot, "../../packages/ui/registry.json"), "utf8")
  ) as { items: { files?: { target?: string }[] }[] };
  const files = new Set<string>();
  for (const item of registry.items) {
    for (const { target = "" } of item.files ?? []) {
      if (target.startsWith("components/charts/")) {
        files.add(
          target
            .slice("components/charts/".length)
            .replace(SOURCE_EXT_RE, "")
            .replace(INDEX_RE, "")
        );
      }
    }
  }
  return files;
}

const pages = readdirSync(docsRoot, { recursive: true })
  .map(String)
  .filter((path) => path.endsWith(".mdx"));

test("docs code imports installed files, not @bklitui/ui", () => {
  assert.ok(pages.length > 0);
  const installed = installedChartFiles();
  const problems: string[] = [];
  for (const page of pages) {
    const md = agentMarkdown(readFileSync(join(docsRoot, page), "utf8"));
    if (md.includes(PRIVATE_PACKAGE)) {
      problems.push(`${page}: mentions ${PRIVATE_PACKAGE}`);
    }
    for (const [, file] of md.matchAll(CHART_IMPORT_RE)) {
      if (!(file && installed.has(file))) {
        problems.push(`${page}: @/components/charts/${file} is not installed`);
      }
    }
  }
  assert.deepEqual(problems, []);
});
