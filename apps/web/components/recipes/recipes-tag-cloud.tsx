"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { RecipeFilterOption } from "./recipes-filters";

/** Tags shown before the rest are left to the Filters menu. */
const MAX_TAGS = 17;
/** Width of the right-edge fade, px. */
const FADE_X = 48;
/** Bottom fade: full opacity above 40% of the height, zero at 115%. */
const FADE_Y_FROM = 0.4;
const FADE_Y_TO = 1.15;
/** Disabled tags (no recipes left) sit at this share of their fade. */
const DISABLED = 0.48;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Each tag gets its own opacity from where it sits: fading toward the right
 * edge of the visible cloud and, once it wraps, toward the bottom row. Per-tag
 * (not a container mask) so a hovered, focused or selected tag can step out
 * of the fade to full opacity.
 */
function applyFade(list: HTMLUListElement) {
  const width = list.clientWidth;
  const height = list.scrollHeight;
  const buttons = [...list.querySelectorAll<HTMLButtonElement>("button")];
  const wrapped = new Set(buttons.map((b) => b.offsetTop)).size > 1;
  for (const button of buttons) {
    const cx = button.offsetLeft + button.offsetWidth / 2 - list.scrollLeft;
    const cy = button.offsetTop + button.offsetHeight / 2;
    const x = clamp01((width - cx) / FADE_X);
    const y = wrapped
      ? clamp01(
          (FADE_Y_TO * height - cy) / ((FADE_Y_TO - FADE_Y_FROM) * height)
        )
      : 1;
    const fade = x * y * (button.disabled ? DISABLED : 1);
    button.style.setProperty("--fade", fade.toFixed(3));
  }
}

/**
 * Chart types and categories as one-click filters (same keys and URL state as
 * the Filters menu). `options` arrive in a fixed order (biggest groups first),
 * so the first row — the one that isn't faded — holds what most people want,
 * and tags don't jump around as filters change. A selected tag past the cap
 * is still shown, toggled on (clicking it again turns it off), so the cloud is
 * the only place active filters appear. Counts are library totals in one
 * format; the live result is the "N recipes found" count. A tag that would
 * leave no results is dimmed and disabled. Flush left with the hero text; on phones one row that
 * scrolls sideways, from `sm` up a wrapping cloud.
 */
export function RecipesTagCloud({
  options,
  totals,
  onToggle,
  className,
}: {
  options: RecipeFilterOption[];
  /** Recipes per tag across the whole library (static, one count format). */
  totals: ReadonlyMap<string, number>;
  onToggle: (key: string) => void;
  className?: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const tags = options.filter(
    (option, index) => option.checked || index < MAX_TAGS
  );

  // Every render: facet counts change tag widths, so positions move.
  useLayoutEffect(() => {
    if (listRef.current) {
      applyFade(listRef.current);
    }
  });
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const observer = new ResizeObserver(() => applyFade(list));
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <ul
      aria-label="Filter by chart type or category"
      className={cn(
        "relative flex gap-1.5 overflow-x-auto py-0.5 ps-0.5 pe-10 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:ps-0 sm:pe-6",
        className
      )}
      onScroll={(event) => applyFade(event.currentTarget)}
      ref={listRef}
    >
      {tags.map((option) => {
        const empty = !option.checked && option.facet.count === 0;
        return (
          <li className="shrink-0" key={option.key}>
            <button
              aria-pressed={option.checked}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[13px] outline-none transition-[opacity,scale] duration-150 ease-[ease] focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] disabled:cursor-default disabled:active:scale-100",
                option.checked
                  ? "border-foreground/40 bg-foreground/10 text-foreground"
                  : "border-border bg-background text-muted-foreground opacity-(--fade) [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/16 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
              )}
              disabled={empty}
              onClick={() => onToggle(option.key)}
              // Default until measured; applyFade writes the real value.
              style={{ "--fade": 1 } as CSSProperties}
              type="button"
            >
              {option.label}
              <span className="text-muted-foreground/72 text-xs tabular-nums">
                {totals.get(option.key) ?? 0}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
