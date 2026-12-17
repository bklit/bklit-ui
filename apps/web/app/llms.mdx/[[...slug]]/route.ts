import { docsPageMarkdown } from "@/lib/agent/docs-markdown";
import { MARKDOWN_CONTENT_TYPE } from "@/lib/agent/markdown-negotiation";
import { markdownResponse, notFoundMarkdown } from "@/lib/agent/site-markdown";
import { SITE_URL } from "@/lib/site-url";
import { source } from "@/lib/source";

/**
 * Markdown for one docs page. Reached through `/docs/<slug>.md` (rewrite in
 * `next.config.mjs`) and through `/docs/<slug>` with `Accept: text/markdown`
 * (middleware rewrite). Prerendered for every docs page at build time.
 *
 * Unknown slugs fall through to the handler (`dynamicParams`) and get a
 * Markdown 404 instead of the site's HTML not-found page. `source` is the
 * compiled MDX bundle, so this never reads `content/` at request time.
 */
export const dynamic = "force-static";
export const dynamicParams = true;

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
    return markdownResponse(
      notFoundMarkdown(`/docs${slug?.length ? `/${slug.join("/")}` : ""}`),
      404
    );
  }
  return new Response(docsPageMarkdown(page), {
    headers: {
      "Content-Type": MARKDOWN_CONTENT_TYPE,
      // Also served for `/docs/<slug>` when the client asks for Markdown.
      Vary: "Accept",
      Link: `<${SITE_URL}${page.url}>; rel="canonical"`,
    },
  });
}
