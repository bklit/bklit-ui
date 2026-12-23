"use client";

import { Icon } from "@bklitui/icons";
import { type MouseEvent, useDeferredValue, useMemo, useState } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { changelogPageHref } from "@/lib/changelog-format";
import { cn } from "@/lib/utils";

const whitespacePattern = /\s+/;

export function ChangelogTags({
  tags,
  max = 3,
}: {
  tags: string[];
  max?: number;
}) {
  return (
    <p className="text-muted-foreground text-xs">
      {tags.slice(0, max).join(" · ")}
      {tags.length > max ? ` +${tags.length - max}` : null}
    </p>
  );
}

/** Every word must appear somewhere in the post; null while not searching. */
export function useChangelogSearch<T extends { searchText: string }>(
  posts: T[]
) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const results = useMemo(() => {
    const terms = deferred.trim().toLowerCase().split(whitespacePattern);
    return terms.some(Boolean)
      ? posts.filter((post) =>
          terms.every((term) => post.searchText.includes(term))
        )
      : null;
  }, [posts, deferred]);
  return { query, setQuery, results };
}

export function ChangelogSearch({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (query: string) => void;
}) {
  return (
    <InputGroup className="w-full sm:w-72">
      <InputGroupAddon>
        <Icon className="size-4" name="IconQuickSearch" />
      </InputGroupAddon>
      <InputGroupInput
        aria-label="Search the changelog"
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search updates…"
        type="search"
        value={query}
      />
    </InputGroup>
  );
}

export function ChangelogEmpty({
  query,
  onClear,
}: {
  query: string;
  onClear: () => void;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-medium text-lg">No updates match “{query.trim()}”</p>
      <p className="max-w-sm text-pretty text-muted-foreground text-sm">
        Search covers titles, tags and the full text of every post.
      </p>
      <button
        className="min-h-11 text-sm underline underline-offset-4"
        onClick={onClear}
        type="button"
      >
        Clear search
      </button>
    </div>
  );
}

const pagerLink =
  "inline-flex h-11 min-w-11 items-center justify-center gap-1.5 px-3 text-sm tabular-nums transition-colors";

/** Real links for crawlers and new tabs; a plain click turns the page in place. */
export function ChangelogPager({
  page,
  count,
  onTurn,
}: {
  /** 1-based. */
  page: number;
  count: number;
  onTurn: (page: number) => void;
}) {
  if (count < 2) {
    return null;
  }
  const link = (to: number) => ({
    href: changelogPageHref(to),
    onClick: (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      onTurn(to);
    },
  });
  return (
    <nav
      aria-label="Changelog pages"
      className="flex items-center justify-between py-6 text-muted-foreground"
    >
      {page > 1 ? (
        <a
          className={cn(pagerLink, "-ml-3 hover:text-foreground")}
          rel="prev"
          {...link(page - 1)}
        >
          <Icon className="size-4" name="IconChevronLeft" />
          Newer
        </a>
      ) : (
        <span className={cn(pagerLink, "-ml-3 opacity-35")}>
          <Icon className="size-4" name="IconChevronLeft" />
          Newer
        </span>
      )}
      <span className="flex">
        {Array.from({ length: count }, (_, index) => index + 1).map(
          (number) => (
            <a
              aria-current={number === page ? "page" : undefined}
              className={cn(
                pagerLink,
                number === page
                  ? "text-foreground underline decoration-2 decoration-chart-1 underline-offset-8"
                  : "hover:text-foreground"
              )}
              key={number}
              {...link(number)}
            >
              <span className="sr-only">Page </span>
              {number}
            </a>
          )
        )}
      </span>
      {page < count ? (
        <a
          className={cn(pagerLink, "-mr-3 hover:text-foreground")}
          rel="next"
          {...link(page + 1)}
        >
          Older
          <Icon className="size-4" name="IconChevronRight" />
        </a>
      ) : (
        <span className={cn(pagerLink, "-mr-3 opacity-35")}>
          Older
          <Icon className="size-4" name="IconChevronRight" />
        </span>
      )}
    </nav>
  );
}
