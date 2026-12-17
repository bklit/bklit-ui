import { llmsFullMarkdown } from "@/lib/agent/docs-markdown";

/**
 * `/llms-full.txt` — every docs page's full content as Markdown, in sidebar
 * order. Built at build time from the compiled MDX (`agentMarkdown` export).
 */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullMarkdown(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
