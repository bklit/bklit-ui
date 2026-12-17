import {
  PLATFORMS,
  STATUS_LABEL,
} from "@/components/docs/react-native/platform-compat";
import { SOCIAL_LINKS } from "@/components/docs/social-links";
import { SITE_URL } from "@/lib/site-url";
import { source } from "@/lib/source";
import { type DocsPage, docsSections } from "./docs-index";
import { SITE_SUMMARY } from "./site-markdown";

/**
 * Markdown versions of the docs for agents: `/docs/<slug>.md`, `Accept:
 * text/markdown` on `/docs/*`, and `/llms-full.txt`.
 *
 * The page body is the compiled `agentMarkdown` export (built from the MDX
 * by `remark-agent-markdown.ts` at compile time), so nothing here touches
 * `content/` on disk.
 */

interface AgentPageData {
  title?: string;
  description?: string;
  agentMarkdown?: string;
}

const TRAILING_SLASH = /\/$/;

/** `/docs` → `/docs.md`, `/docs/a/b` → `/docs/a/b.md`. */
export function docsMarkdownPath(url: string): string {
  return `${url.replace(TRAILING_SLASH, "")}.md`;
}

function componentsListMarkdown(section: string): string {
  return source
    .getPages()
    .filter((page) => page.slugs[0] === section && page.slugs.length > 1)
    .sort((a, b) => (a.data.title ?? "").localeCompare(b.data.title ?? ""))
    .map((page) => {
      const link = `- [${page.data.title}](${SITE_URL}${page.url})`;
      return page.data.description ? `${link}: ${page.data.description}` : link;
    })
    .join("\n");
}

function platformCompatMarkdown(): string {
  return [
    "| Platform | Status | Notes |",
    "| --- | --- | --- |",
    ...PLATFORMS.map(
      (platform) =>
        `| ${platform.name} | ${STATUS_LABEL[platform.status]} | ${platform.detail} |`
    ),
  ].join("\n");
}

function socialLinksMarkdown(): string {
  return SOCIAL_LINKS.map(({ label, href }) => `- [${label}](${href})`).join(
    "\n"
  );
}

const TOKEN = /<!-- bklit:([a-z-]+)(?::([a-z-]+))? -->/g;

/** Fill the `<!-- bklit:… -->` placeholders left by the remark plugin. */
export function resolveAgentTokens(markdown: string): string {
  return markdown.replace(TOKEN, (match, name: string, arg?: string) => {
    switch (name) {
      case "components-list":
        return componentsListMarkdown(arg ?? "components");
      case "platform-compat":
        return platformCompatMarkdown();
      case "social-links":
        return socialLinksMarkdown();
      default:
        return match;
    }
  });
}

function pageBody(page: DocsPage): string {
  const data = page.data as AgentPageData;
  return resolveAgentTokens(data.agentMarkdown ?? "").trim();
}

/** One docs page as a standalone Markdown document. */
export function docsPageMarkdown(page: DocsPage): string {
  const data = page.data as AgentPageData;
  const lines = [`# ${data.title ?? page.url}`, ""];
  if (data.description) {
    lines.push(`> ${data.description}`, "");
  }
  lines.push(`Source: ${SITE_URL}${page.url}`, "", pageBody(page), "");
  return lines.join("\n");
}

/** Every docs page, full content, in sidebar order (`/llms-full.txt`). */
export function llmsFullMarkdown(): string {
  const parts = [
    "# Bklit UI documentation",
    "",
    `> ${SITE_SUMMARY}`,
    "",
    `Every docs page as Markdown, in sidebar order. Index: ${SITE_URL}/llms.txt. Each page is also served on its own at its URL plus \`.md\`.`,
    "",
  ];
  for (const section of docsSections()) {
    for (const page of section.pages) {
      const data = page.data as AgentPageData;
      parts.push(
        "---",
        "",
        `# ${data.title ?? page.url}`,
        "",
        `URL: ${SITE_URL}${page.url}`,
        `Markdown: ${SITE_URL}${docsMarkdownPath(page.url)}`,
        `Section: ${section.title}`
      );
      if (data.description) {
        parts.push(`Description: ${data.description}`);
      }
      parts.push("", pageBody(page), "");
    }
  }
  return parts.join("\n");
}
