import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChangelogBody } from "@/components/changelog/changelog-body";
import { ChangelogPostView } from "@/components/changelog/changelog-post";
import { JsonLd } from "@/components/seo/json-ld";
import {
  getChangelogEntries,
  getChangelogEntry,
  getChangelogPageForSlug,
  toChangelogPost,
} from "@/lib/changelog";
import { changelogPageHref } from "@/lib/changelog-format";
import {
  changelogEntryJsonLd,
  changelogEntryMetadata,
} from "@/lib/changelog-seo";
import { breadcrumbJsonLd } from "@/lib/seo";

interface Props {
  params: Promise<{ slug: string }>;
}

/** A single changelog post, on the thread that runs through all of them. */
export default async function ChangelogEntryPage({ params }: Props) {
  const { slug } = await params;
  const entry = getChangelogEntry(slug);
  if (!entry) {
    notFound();
  }

  return (
    <>
      <JsonLd
        data={[
          changelogEntryJsonLd(entry),
          breadcrumbJsonLd([
            { name: "Changelog", path: "/changelog" },
            { name: entry.title, path: entry.url },
          ]),
        ]}
      />
      <ChangelogPostView
        backHref={changelogPageHref(getChangelogPageForSlug(entry.slug))}
        posts={getChangelogEntries().map(toChangelogPost)}
        slug={entry.slug}
      >
        <ChangelogBody entry={entry} />
      </ChangelogPostView>
    </>
  );
}

export function generateStaticParams() {
  return getChangelogEntries().map((entry) => ({ slug: entry.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = getChangelogEntry((await params).slug);
  return entry ? changelogEntryMetadata(entry) : {};
}
