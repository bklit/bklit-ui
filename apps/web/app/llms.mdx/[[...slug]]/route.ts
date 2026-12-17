import { notFound } from "next/navigation";
import { docsPageMarkdown } from "@/lib/agent/docs-markdown";
import { MARKDOWN_CONTENT_TYPE } from "@/lib/agent/markdown-negotiation";
import { SITE_URL } from "@/lib/site-url";
import { source } from "@/lib/source";

/**
 * Markdown for one docs page. Reached through `/docs/<slug>.md` (rewrite in
 * `next.config.ts`) and through `/docs/<slug>` with `Accept: text/markdown`
 * (middleware rewrite). Prerendered for every docs page at build time.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return source.generateParams();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug?: string[] }> }
) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) {
    notFound();
  }
  return new Response(docsPageMarkdown(page), {
    headers: {
      "Content-Type": MARKDOWN_CONTENT_TYPE,
      Link: `<${SITE_URL}${page.url}>; rel="canonical"`,
    },
  });
}
