import { flattenTree } from "fumadocs-core/server";
import type { TOCItemType } from "fumadocs-core/toc";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { isChartSlug } from "@/components/charts/chart-slugs";
import { ComponentGallery } from "@/components/docs/component-gallery/gallery";
import { ComponentPreview } from "@/components/docs/component-preview";
import { ComponentShowcase } from "@/components/docs/component-showcase";
import { ComponentsList } from "@/components/docs/components-list";
import { DocsCallout } from "@/components/docs/docs-callout";
import { DocsTable } from "@/components/docs/docs-table";
import { InstallationTabs } from "@/components/docs/installation-tabs";
import { PackageManagerTabs } from "@/components/docs/package-manager-tabs";
import { PageActions } from "@/components/docs/page-actions";
import { PageFooter } from "@/components/docs/page-footer";
import { PlatformBadges } from "@/components/docs/platform-badges";
import { ExpoPreview } from "@/components/docs/react-native/expo-preview";
import { PlatformCompat } from "@/components/docs/react-native/platform-compat";
import { SocialLinks } from "@/components/docs/social-links";
import { StudioEmbedPreview } from "@/components/docs/studio-embed-preview";
import { TableOfContents } from "@/components/docs/toc";
import { JsonLd } from "@/components/seo/json-ld";
import { Frame, FramePanel } from "@/components/ui/frame";
import { docsMarkdownPath, docsPageMarkdown } from "@/lib/agent/docs-markdown";
import { isOgDocsSlug } from "@/lib/chart-og";
import {
  breadcrumbJsonLd,
  chartOgImages,
  pageMetadata,
  SITE_NAME,
  docsOgImages as utilityOgImages,
} from "@/lib/seo";
import { isFileUrl } from "@/lib/site-nav-links";
import { SITE_URL } from "@/lib/site-url";
import { source } from "@/lib/source";
import { cn } from "@/lib/utils";

// Extended page data types from fumadocs-mdx
interface PageData {
  title: string;
  description?: string;
  body: ComponentType<Record<string, unknown>>;
  toc: TOCItemType[];
  full?: boolean;
  lastModified?: Date;
  seoTitle?: string;
}

export default async function Page(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) {
    notFound();
  }

  const data = page.data as PageData;
  const MDX = data.body;
  // Prev/next walk docs pages only — skip sidebar file links like /llms.txt.
  const docPages = flattenTree(source.pageTree.children).filter(
    (node) => !(node.external || isFileUrl(node.url))
  );
  const pageIndex = docPages.findIndex((node) => node.url === page.url);
  const neighbours =
    pageIndex === -1
      ? {}
      : { previous: docPages[pageIndex - 1], next: docPages[pageIndex + 1] };

  // Include the same Markdown as `/docs/<slug>.md` for agents without web access.
  const pageMarkdown = docsPageMarkdown(page);

  const slugs = params.slug ?? [];
  const heading = docsHeading(slugs, data.title);
  const pageUrl = `${SITE_URL}${page.url}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: heading,
      description: data.description,
      url: pageUrl,
      mainEntityOfPage: pageUrl,
      ...(data.lastModified
        ? { dateModified: new Date(data.lastModified).toISOString() }
        : {}),
      inLanguage: "en",
      isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
      publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    },
    breadcrumbJsonLd(docsBreadcrumbs(slugs, data.title)),
  ];
  const actions = (
    <PageActions
      content={pageMarkdown}
      markdownPath={docsMarkdownPath(page.url)}
      title={data.title}
      url={page.url}
    />
  );

  if (page.url === "/docs/components") {
    return (
      <div className="component-index" data-slot="docs">
        <JsonLd data={jsonLd} />
        <MDX
          components={{
            ComponentsList: () => <ComponentGallery actions={actions} />,
          }}
        />
        <PageFooter next={neighbours.next} previous={neighbours.previous} />
      </div>
    );
  }

  // Layout adapted from coss ui docs (https://coss.com/ui, MIT): the article
  // sits in a Frame on the tinted docs canvas; prev/next live in the frame foot.
  return (
    <div className="flex items-stretch xl:w-full" data-slot="docs">
      <JsonLd data={jsonLd} />
      <div className="relative flex w-full min-w-0 flex-1 flex-col lg:my-6">
        <Frame className="max-lg:rounded-none max-lg:bg-transparent max-lg:p-0">
          <FramePanel className="px-4 pt-8 pb-12 max-lg:rounded-none max-lg:border-0 max-lg:shadow-none max-lg:before:hidden sm:px-6 lg:px-10 lg:pt-12 lg:pb-16">
            <article
              className={cn(
                "mx-auto w-full",
                data.full
                  ? "max-w-(--docs-article-full-max)"
                  : "max-w-(--docs-article-max)"
              )}
            >
              <header className="@container mb-10">
                <div className="grid @min-[38rem]:grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h1 className="m-0 scroll-m-20 text-balance font-bold font-heading text-3xl text-foreground xl:text-4xl">
                      {heading}
                    </h1>
                    <PlatformBadges slugs={slugs} />
                  </div>
                  {data.description && (
                    <p className="col-span-full m-0 max-w-(--docs-prose-max) text-balance text-muted-foreground sm:text-lg">
                      {data.description}
                    </p>
                  )}
                  <div className="@min-[38rem]:col-start-2 @min-[38rem]:row-start-1 @min-[38rem]:mt-1 mt-2 flex flex-wrap items-center gap-2">
                    {actions}
                  </div>
                </div>
              </header>
              <div className="docs-prose prose prose-neutral dark:prose-invert max-w-none">
                <MDX
                  components={{
                    ...defaultMdxComponents,
                    Callout: DocsCallout,
                    ComponentPreview,
                    ComponentShowcase,
                    ComponentsList,
                    ExpoPreview,
                    InstallationTabs,
                    PackageManagerTabs,
                    PlatformCompat,
                    SocialLinks,
                    StudioEmbedPreview,
                    table: DocsTable,
                  }}
                />
              </div>
            </article>
          </FramePanel>
          <PageFooter next={neighbours.next} previous={neighbours.previous} />
        </Frame>
      </div>
      {/* `full: true` frontmatter: no TOC rail, wider article column. */}
      {data.full ? null : <TableOfContents items={data.toc} />}
    </div>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

/**
 * On-page heading. Chart pages say "React Funnel Chart"; the sidebar, search,
 * breadcrumbs and Markdown keep the plain frontmatter title.
 */
function docsHeading([section, name]: string[], title: string): string {
  return section === "components" && name && isChartSlug(name)
    ? `React ${title}`
    : title;
}

/**
 * `<title>` for a docs page. Chart pages use the phrase people search for
 * ("React Area Chart for shadcn/ui"); `seoTitle` frontmatter overrides it.
 */
function docsTitle(slugs: string[], data: PageData): string {
  if (data.seoTitle) {
    return data.seoTitle;
  }
  const { title } = data;
  const [section, name] = slugs;
  if (section === "components") {
    if (!name) {
      return "React Chart Components";
    }
    return isChartSlug(name)
      ? `${docsHeading(slugs, title)} for shadcn/ui`
      : title;
  }
  if (section === "utility") {
    return `${title} – React Chart Utility`;
  }
  return title;
}

function docsOgImages(slugs: string[], alt: string) {
  const [section, name] = slugs;
  if (section === "components" && name && isChartSlug(name)) {
    return chartOgImages(name, alt);
  }
  if (section === "utility" && name && isOgDocsSlug(name)) {
    return utilityOgImages(name, alt);
  }
  return undefined;
}

/** Docs › (section index) › page, skipping segments without their own page. */
function docsBreadcrumbs(slugs: string[], title: string) {
  const items = [{ name: "Docs", path: "/docs" }];
  for (let i = 1; i < slugs.length; i++) {
    const parent = source.getPage(slugs.slice(0, i));
    if (parent) {
      items.push({ name: (parent.data as PageData).title, path: parent.url });
    }
  }
  if (slugs.length > 0) {
    items.push({ name: title, path: `/docs/${slugs.join("/")}` });
  }
  return items;
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) {
    notFound();
  }

  const data = page.data as PageData;
  const slugs = params.slug ?? [];
  const title = docsTitle(slugs, data);
  const description =
    data.description ?? `${data.title} — Bklit UI documentation.`;

  // Don't repeat the brand: "Bklit UI Documentation | Bklit UI".
  const absoluteTitle = title.startsWith(SITE_NAME);
  const metadata = pageMetadata({
    title,
    absoluteTitle,
    description,
    path: page.url,
    ogType: "article",
    images: docsOgImages(
      slugs,
      absoluteTitle ? title : `${title} | ${SITE_NAME}`
    ),
  });
  // <link rel="alternate" type="text/markdown"> for agents.
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { "text/markdown": docsMarkdownPath(page.url) },
    },
  };
}
