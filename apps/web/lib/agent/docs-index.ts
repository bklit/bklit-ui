import type * as PageTree from "fumadocs-core/page-tree";
import { siteNavLinks } from "@/lib/site-nav-links";
import { source } from "@/lib/source";

/**
 * Docs pages grouped and ordered like the sidebar. Shared by `/llms.txt`
 * (links) and `/llms-full.txt` (full Markdown) so both list the same pages in
 * the same order.
 */

export type DocsPage = ReturnType<typeof source.getPages>[number];

export interface DocsSection {
  title: string;
  pages: DocsPage[];
}

function collectPages(
  node: PageTree.Node,
  pagesByUrl: Map<string, DocsPage>,
  pages: DocsPage[]
) {
  if (node.type === "page") {
    const page = pagesByUrl.get(node.url);
    if (page) {
      pages.push(page);
    }
    return;
  }
  if (node.type === "folder") {
    if (node.index) {
      collectPages(node.index, pagesByUrl, pages);
    }
    for (const child of node.children) {
      if (child.type === "page" && child.url === node.index?.url) {
        continue;
      }
      collectPages(child, pagesByUrl, pages);
    }
  }
}

export function docsSections(): DocsSection[] {
  const pagesByUrl = new Map(
    source.getPages().map((page) => [page.url, page] as const)
  );
  const sections: DocsSection[] = [];
  for (const node of source.pageTree.children) {
    if (node.type === "separator") {
      sections.push({ title: String(node.name ?? "Docs"), pages: [] });
      continue;
    }
    if (sections.length === 0) {
      sections.push({ title: "Docs", pages: [] });
    }
    const current = sections.at(-1);
    if (current) {
      collectPages(node, pagesByUrl, current.pages);
    }
  }

  // Docs pages that aren't in the sidebar tree (introduction, installation,
  // components overview), ordered like the sidebar's "Getting Started" links.
  const listed = new Set(
    sections.flatMap((section) => section.pages.map((page) => page.url))
  );
  const navRank = (url: string) => {
    if (url === "/docs") {
      return -1;
    }
    const index = siteNavLinks.findIndex((link) => link.url === url);
    return index === -1 ? siteNavLinks.length : index;
  };
  const gettingStarted = [...pagesByUrl.values()]
    .filter((page) => !listed.has(page.url))
    .sort(
      (a, b) => navRank(a.url) - navRank(b.url) || a.url.localeCompare(b.url)
    );

  return [
    { title: "Getting Started", pages: gettingStarted },
    ...sections,
  ].filter((section) => section.pages.length > 0);
}
