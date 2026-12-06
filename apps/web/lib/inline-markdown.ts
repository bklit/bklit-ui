/**
 * Tiny inline-markdown parser for short UI copy (FAQ answers, chart example
 * captions): `[text](/href)` links, `` `code` `` spans, and bare site paths
 * such as `/docs/utility/band` (turned into links so captions pass link
 * equity instead of printing a path).
 */
export type InlineSegment =
  | { type: "text"; value: string }
  | { type: "link"; value: string; href: string }
  | { type: "code"; value: string };

const inlinePattern =
  /\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|(?<![\w/])(\/(?:docs|charts|recipes)\/[\w/#-]*[\w-])/g;

export function parseInlineMarkdown(source: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let last = 0;
  for (const match of source.matchAll(inlinePattern)) {
    const index = match.index ?? 0;
    if (index > last) {
      segments.push({ type: "text", value: source.slice(last, index) });
    }
    const [whole, linkText, linkHref, code, path] = match;
    if (code !== undefined) {
      segments.push({ type: "code", value: code });
    } else if (path === undefined) {
      segments.push({
        type: "link",
        value: linkText ?? "",
        href: linkHref ?? "",
      });
    } else {
      segments.push({ type: "link", value: path, href: path });
    }
    last = index + whole.length;
  }
  if (last < source.length) {
    segments.push({ type: "text", value: source.slice(last) });
  }
  return segments;
}

/** Plain text (for meta tags and structured data). */
export function inlineMarkdownText(source: string): string {
  return parseInlineMarkdown(source)
    .map((segment) => segment.value)
    .join("");
}
