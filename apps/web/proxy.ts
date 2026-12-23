import { after, type NextRequest, NextResponse } from "next/server";
import { compareMarkdown } from "@/lib/agent/compare-markdown";
import {
  docsMarkdownRewritePath,
  isUnknownTopLevelPath,
  prefersMarkdown,
} from "@/lib/agent/markdown-negotiation";
import {
  homeMarkdown,
  markdownResponse,
  notFoundMarkdown,
} from "@/lib/agent/site-markdown";
import { registryItemName, trackRegistryFetch } from "@/lib/registry-analytics";
import { SITE_URL } from "@/lib/site-url";

const canonicalUrl = new URL(SITE_URL);
const CANONICAL_HOST = canonicalUrl.host;

export function proxy(request: NextRequest) {
  const requestHost = (
    request.headers.get("host") ?? request.nextUrl.host
  ).toLowerCase();
  const canonicalHost = CANONICAL_HOST.toLowerCase();

  if (
    process.env.VERCEL_ENV === "production" &&
    requestHost !== canonicalHost &&
    requestHost.endsWith(".vercel.app")
  ) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.protocol = canonicalUrl.protocol;
    redirectUrl.host = CANONICAL_HOST;
    redirectUrl.port = "";

    return NextResponse.redirect(redirectUrl, 308);
  }

  const { pathname } = request.nextUrl;

  const registryItem = registryItemName(pathname);
  if (registryItem) {
    if (request.method === "GET") {
      after(() => trackRegistryFetch(request.headers, registryItem));
    }
    return NextResponse.next();
  }

  const canonicalPageUrl = new URL(pathname, SITE_URL);

  // Markdown content negotiation (https://acceptmarkdown.com): agents that
  // ask for `text/markdown` get the homepage, the docs, the `/compare` pages,
  // and 404s for paths no route can match, as Markdown. Everyone else keeps
  // getting HTML.
  if (prefersMarkdown(request.headers.get("accept"))) {
    const docsPath = docsMarkdownRewritePath(pathname);
    if (docsPath) {
      const response = NextResponse.rewrite(new URL(docsPath, request.url));
      response.headers.set("Vary", "Accept");
      response.headers.set(
        "Link",
        `<${canonicalPageUrl.href}>; rel="canonical"`
      );
      return response;
    }
    if (pathname === "/") {
      const response = markdownResponse(homeMarkdown());
      response.headers.set(
        "Link",
        `<${canonicalPageUrl.href}>; rel="canonical"`
      );
      return response;
    }
    const compareBody = compareMarkdown(pathname);
    if (compareBody) {
      const response = markdownResponse(compareBody);
      response.headers.set(
        "Link",
        `<${canonicalPageUrl.href}>; rel="canonical"`
      );
      return response;
    }
    if (isUnknownTopLevelPath(pathname)) {
      return markdownResponse(notFoundMarkdown(pathname), 404);
    }
  }

  const response = NextResponse.next();
  // These responses vary by Accept (HTML vs Markdown); say so to caches.
  // Next (and Vercel's prerender output) replace Vary on app page responses,
  // so the HTML usually reaches clients without it. The Markdown variants
  // carry their own `Vary: Accept`, which keeps shared caches from serving
  // Markdown to browsers; Vercel's CDN keys on Accept anyway.
  if (
    pathname === "/" ||
    pathname === "/compare" ||
    pathname.startsWith("/compare/") ||
    docsMarkdownRewritePath(pathname) ||
    isUnknownTopLevelPath(pathname)
  ) {
    response.headers.set("Vary", "Accept");
  }
  response.headers.set("Link", `<${canonicalPageUrl.href}>; rel="canonical"`);

  return response;
}

export const config = {
  matcher: [
    "/r/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
    "/robots.txt",
    "/sitemap.xml",
  ],
};
