import defaultMdxComponents from "fumadocs-ui/mdx";
import type { ComponentProps } from "react";
import { ChangelogImage } from "@/components/changelog/changelog-image";
import { ChangelogTags } from "@/components/changelog/changelog-summary";
import { DocsTable } from "@/components/docs/docs-table";
import type { ChangelogEntry } from "@/lib/changelog";
import { formatChangelogDate } from "@/lib/changelog-format";

type ImageSource = string | { src: string } | undefined;

/** fumadocs image (next/image for local and static-import sources). */
const MdxImage = defaultMdxComponents.img;

/** Markdown `![alt](/changelog/…svg)` → masked cover art; other images as-is. */
function ArticleImage(props: ComponentProps<typeof MdxImage>) {
  const src = props.src as ImageSource;
  const url = typeof src === "string" ? src : src?.src;
  if (url?.endsWith(".svg")) {
    return <ChangelogImage alt={props.alt} className="my-8" src={url} />;
  }
  return <MdxImage {...props} />;
}

/** A full changelog post, rendered on its own page (`/changelog/[slug]`). */
export function ChangelogArticle({ entry }: { entry: ChangelogEntry }) {
  const MDX = entry.body;

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <time
          className="text-muted-foreground text-sm tabular-nums"
          dateTime={entry.date}
        >
          {formatChangelogDate(entry.date)}
        </time>
        <h1 className="text-balance font-bold font-heading text-3xl text-foreground lg:text-4xl">
          {entry.title}
        </h1>
        {entry.description ? (
          <p className="text-pretty text-lg text-muted-foreground leading-relaxed">
            {entry.description}
          </p>
        ) : null}
        <ChangelogTags tags={entry.tags} />
      </header>
      {entry.image ? (
        <ChangelogImage alt={entry.imageAlt ?? ""} src={entry.image} />
      ) : null}
      <div className="docs-prose changelog-prose prose prose-neutral dark:prose-invert max-w-none">
        <MDX
          components={{
            ...defaultMdxComponents,
            img: ArticleImage,
            table: DocsTable,
            ChangelogImage,
          }}
        />
      </div>
    </article>
  );
}
