import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { ChangelogImage } from "@/components/changelog/changelog-image";
import type { ChangelogEntry } from "@/lib/changelog";
import { formatChangelogDate } from "@/lib/changelog-format";

/** Feed card: cover, date, title, summary and a "Read more" link to the post. */
export function ChangelogSummary({ entry }: { entry: ChangelogEntry }) {
  return (
    <article className="group/post flex flex-col gap-5">
      {entry.image ? (
        <Link
          aria-hidden
          className="block transition-opacity hover:opacity-90"
          href={entry.url}
          tabIndex={-1}
        >
          <ChangelogImage alt={entry.imageAlt ?? ""} src={entry.image} />
        </Link>
      ) : null}
      <header className="flex flex-col gap-2">
        <time
          className="text-muted-foreground text-sm tabular-nums"
          dateTime={entry.date}
        >
          {formatChangelogDate(entry.date)}
        </time>
        <h2 className="text-balance font-heading font-semibold text-2xl text-foreground lg:text-3xl">
          <Link className="underline-offset-4 hover:underline" href={entry.url}>
            {entry.title}
          </Link>
        </h2>
      </header>
      {entry.description ? (
        <p className="text-pretty text-lg text-muted-foreground leading-relaxed">
          {entry.description}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ChangelogTags tags={entry.tags} />
        <Link
          className="inline-flex items-center gap-1.5 font-medium text-foreground text-sm underline-offset-4 hover:underline"
          href={entry.url}
        >
          Read more<span className="sr-only">: {entry.title}</span>
          <Icon
            className="size-4 transition-transform group-hover/post:translate-x-0.5"
            name="IconArrowRight"
          />
        </Link>
      </div>
    </article>
  );
}

export function ChangelogTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) {
    return <span />;
  }
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
      {tags.map((tag) => (
        <li
          className="rounded-full border border-border/64 bg-muted/48 px-2.5 py-0.5 text-muted-foreground text-xs"
          key={tag}
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}
