"use client";

import { Icon } from "@bklitui/icons";
import type { SortedResult } from "fumadocs-core/search";
import { useDocsSearch } from "fumadocs-core/search/client";
import { useOnChange } from "fumadocs-core/utils/use-on-change";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogOverlay,
  TagsList,
  TagsListItem,
} from "fumadocs-ui/components/dialog/search";
import type { DefaultSearchDialogProps } from "fumadocs-ui/components/dialog/search-default";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { useRouter } from "next/navigation";
import {
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { searchGroups } from "@/components/docs/search-destinations";
import { consumeSearchOpenSource } from "@/lib/analytics/search-source";
import { trackEvent } from "@/lib/analytics/track-client";

function ResultLabel({ item }: { item: SortedResult }) {
  if (item.type === "page") {
    return (
      <>
        <Icon
          className="shrink-0 text-muted-foreground"
          name={
            item.url.startsWith("/docs/components/")
              ? "IconChart5"
              : "IconArrowRight"
          }
          size={16}
        />
        <span className="truncate">{item.content}</span>
      </>
    );
  }
  const section = item.type === "text" && item.url.split("#")[1];
  return (
    <>
      <span className="ml-2 truncate border-l pl-4 text-muted-foreground">
        {item.contentWithHighlights?.map(({ content, styles }, i) =>
          styles?.highlight ? (
            <strong
              className="font-medium text-foreground"
              key={`${i}-${content}`}
            >
              {content}
            </strong>
          ) : (
            content
          )
        ) ?? item.content}
      </span>
      {section && (
        <span className="ml-auto max-w-1/3 shrink-0 truncate text-muted-foreground text-xs">
          {section.replaceAll("-", " ")}
        </span>
      )}
    </>
  );
}

export function DocsSearchDialog({
  defaultTag,
  tags = [],
  api = "/api/search",
  delayMs = 100,
  type = "fetch",
  allowClear = false,
  links,
  footer,
  open,
  onOpenChange,
  ...props
}: DefaultSearchDialogProps) {
  const { locale } = useI18n();
  const [tag, setTag] = useState(defaultTag);
  const router = useRouter();
  const listId = useId();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const selectedRef = useRef<HTMLButtonElement>(null);
  const lastTrackedQueryRef = useRef("");
  const {
    search: requested,
    setSearch: request,
    query,
  } = useDocsSearch(
    type === "fetch"
      ? {
          type: "fetch",
          api,
          locale,
          tag,
          delayMs: 0,
        }
      : {
          type: "static",
          from: api,
          locale,
          tag,
          delayMs: 0,
        }
  );

  const term = search.trim();
  const loading = term !== requested || query.isLoading;
  const groups = useMemo(
    () =>
      searchGroups(
        term,
        links ?? [],
        !(loading || query.error) && Array.isArray(query.data) ? query.data : []
      ),
    [term, links, loading, query.error, query.data]
  );
  const items = groups.flatMap((group) => group.items);
  const active = items.find((item) => item.id === selectedId) ?? items[0];
  const emptyMessage = query.error
    ? "Documentation search is unavailable."
    : "No results found.";

  useEffect(() => {
    const timer = setTimeout(() => request(term), delayMs);
    return () => clearTimeout(timer);
  }, [term, delayMs, request]);

  useEffect(() => {
    if (open && active?.id) {
      selectedRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [open, active?.id]);

  function openResult(item: SortedResult) {
    trackEvent("search_select", {
      query: term,
      result_url: item.url,
      result_title: item.content,
      result_type: item.type,
    });
    onOpenChange(false);
    router.push(item.url);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || !active) {
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      openResult(active);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const next =
        (items.indexOf(active) + delta + items.length) % items.length;
      setSelectedId(items[next]?.id);
    }
  }

  useOnChange(defaultTag, (value) => {
    setTag(value);
  });

  useEffect(() => {
    if (!open) {
      setSearch("");
      setSelectedId(undefined);
      lastTrackedQueryRef.current = "";
      return;
    }
    trackEvent("search_open", { source: consumeSearchOpenSource() });
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const trimmed = search.trim();
    if (trimmed.length < 2 || trimmed === lastTrackedQueryRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      lastTrackedQueryRef.current = trimmed;
      trackEvent("search_query", { query: trimmed });
    }, 500);

    return () => clearTimeout(timer);
  }, [open, search]);

  return (
    <SearchDialog
      isLoading={loading}
      onOpenChange={onOpenChange}
      onSearchChange={setSearch}
      open={open}
      search={search}
      {...props}
    >
      <SearchDialogOverlay className="bg-black/20 motion-reduce:animate-none" />
      <SearchDialogContent className="flex max-h-[85dvh] max-w-xl flex-col rounded-2xl shadow-black/20 motion-reduce:animate-none md:top-[max(1rem,calc(50dvh-16rem))]">
        <SearchDialogHeader className="m-2 shrink-0 rounded-lg border bg-muted/50 px-3 py-2">
          <SearchDialogIcon />
          <input
            aria-activedescendant={
              active ? `${listId}-${active.id}` : undefined
            }
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded
            aria-label="Search charts and documentation"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            onChange={(event) => {
              setSearch(event.target.value);
              setSelectedId(undefined);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search charts and docs…"
            role="combobox"
            value={search}
          />
          <SearchDialogClose aria-label="Close search" />
        </SearchDialogHeader>
        <div
          aria-label="Search results"
          className="h-[min(27rem,60dvh)] min-w-0 flex-auto overflow-y-auto overscroll-contain px-2 pb-2"
          id={listId}
          role="listbox"
        >
          {groups.map(
            ({ label, items: rows }) =>
              rows.length > 0 && (
                <fieldset aria-label={label} className="min-w-0" key={label}>
                  <div
                    aria-hidden
                    className="px-3 py-2 font-medium text-muted-foreground text-xs"
                  >
                    {label}
                  </div>
                  {rows.map((item) => (
                    <button
                      aria-selected={item === active}
                      className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm aria-selected:bg-accent aria-selected:ring-1 aria-selected:ring-border aria-selected:ring-inset"
                      id={`${listId}-${item.id}`}
                      key={item.id}
                      onClick={() => openResult(item)}
                      onPointerMove={() => setSelectedId(item.id)}
                      ref={item === active ? selectedRef : undefined}
                      role="option"
                      tabIndex={-1}
                      type="button"
                    >
                      <ResultLabel item={item} />
                    </button>
                  ))}
                </fieldset>
              )
          )}
          {!active && (
            <p
              className="px-3 py-12 text-center text-muted-foreground text-sm"
              role="status"
            >
              {loading ? "Searching…" : emptyMessage}
            </p>
          )}
        </div>
        <SearchDialogFooter className="flex shrink-0 items-center gap-4 px-4 text-muted-foreground text-xs [&_kbd]:mr-1 [&_kbd]:rounded [&_kbd]:border [&_kbd]:bg-background [&_kbd]:px-1 [&_kbd]:py-0.5">
          <span>
            <kbd>↑ ↓</kbd> Navigate
          </span>
          <span>
            <kbd>↵</kbd> Open
          </span>
          {tags.length > 0 ? (
            <TagsList allowClear={allowClear} onTagChange={setTag} tag={tag}>
              {tags.map((tagItem) => (
                <TagsListItem key={tagItem.value} value={tagItem.value}>
                  {tagItem.name}
                </TagsListItem>
              ))}
            </TagsList>
          ) : null}
          {footer}
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  );
}
