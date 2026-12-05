import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { ChangelogImage } from "@/components/changelog/changelog-image";
import type { ChangelogEntry } from "@/lib/changelog";
import { formatChangelogDate } from "@/lib/changelog-format";
import { cn } from "@/lib/utils";

function PostCard({
  entry,
  direction,
}: {
  entry: ChangelogEntry;
  direction: "previous" | "next";
}) {
  const isNext = direction === "next";
  return (
    <Link
      className={cn(
        "group flex h-full flex-col gap-4 rounded-xl border border-border/64 bg-card/48 p-4 transition-colors hover:border-border hover:bg-card",
        isNext && "sm:text-right"
      )}
      href={entry.url}
      rel={isNext ? "next" : "prev"}
    >
      <span
        className={cn(
          "inline-flex items-center gap-1.5 text-muted-foreground text-sm",
          isNext && "sm:justify-end"
        )}
      >
        {isNext ? null : (
          <Icon
            className="size-4 transition-transform group-hover:-translate-x-0.5"
            name="IconChevronLeft"
          />
        )}
        {isNext ? "Next post" : "Previous post"}
        {isNext ? (
          <Icon
            className="size-4 transition-transform group-hover:translate-x-0.5"
            name="IconChevronRight"
          />
        ) : null}
      </span>
      {entry.image ? (
        <ChangelogImage
          alt={entry.imageAlt ?? ""}
          className="rounded-lg"
          src={entry.image}
        />
      ) : null}
      <span className="flex flex-col gap-1">
        <time
          className="text-muted-foreground text-xs tabular-nums"
          dateTime={entry.date}
        >
          {formatChangelogDate(entry.date)}
        </time>
        <span className="text-balance font-heading font-semibold text-foreground text-lg group-hover:underline group-hover:underline-offset-4">
          {entry.title}
        </span>
        {entry.description ? (
          <span className="line-clamp-2 text-pretty text-muted-foreground text-sm">
            {entry.description}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

/** Older / newer post links with a cover and summary preview. */
export function ChangelogPostNav({
  previous,
  next,
}: {
  previous?: ChangelogEntry;
  next?: ChangelogEntry;
}) {
  if (!(previous || next)) {
    return null;
  }
  return (
    <nav
      aria-label="More posts"
      className="grid gap-4 border-border/64 border-t pt-10 sm:grid-cols-2"
    >
      {previous ? (
        <PostCard direction="previous" entry={previous} />
      ) : (
        <span className="max-sm:hidden" />
      )}
      {next ? <PostCard direction="next" entry={next} /> : null}
    </nav>
  );
}
