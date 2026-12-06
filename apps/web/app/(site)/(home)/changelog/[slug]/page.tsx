import { Icon } from "@bklitui/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChangelogArticle } from "@/components/changelog/changelog-article";
import { ChangelogPostNav } from "@/components/changelog/changelog-post-nav";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { JsonLd } from "@/components/seo/json-ld";
import {
  changelogPageHref,
  getChangelogEntries,
  getChangelogEntry,
  getChangelogNeighbours,
  getChangelogPageForSlug,
} from "@/lib/changelog";
import {
  changelogEntryJsonLd,
  changelogEntryMetadata,
} from "@/lib/changelog-seo";
import { breadcrumbJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";

interface Props {
  params: Promise<{ slug: string }>;
}

/** A single changelog post, with links to the older and newer posts. */
export default async function ChangelogEntryPage({ params }: Props) {
  const { slug } = await params;
  const entry = getChangelogEntry(slug);
  if (!entry) {
    notFound();
  }
  const { previous, next } = getChangelogNeighbours(entry.slug);

  return (
    <main className="flex flex-1 flex-col">
      <JsonLd
        data={[
          changelogEntryJsonLd(entry),
          breadcrumbJsonLd([
            { name: "Changelog", path: "/changelog" },
            { name: entry.title, path: entry.url },
          ]),
        ]}
      />
      <div
        className={cn(
          siteContainerClassName,
          "flex max-w-3xl flex-col gap-10 pt-10 pb-16 lg:pt-16 lg:pb-24"
        )}
      >
        <Link
          className="inline-flex w-fit items-center gap-1.5 text-muted-foreground text-sm transition-colors hover:text-foreground"
          href={changelogPageHref(getChangelogPageForSlug(entry.slug))}
        >
          <Icon className="size-4" name="IconChevronLeft" />
          Changelog
        </Link>
        <ChangelogArticle entry={entry} />
        <ChangelogPostNav next={next} previous={previous} />
      </div>
    </main>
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
