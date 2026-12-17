import { cn } from "@/lib/utils";
import type { RecipeFilterOption } from "./recipes-filters";

/** Tags shown before the rest are left to the Filters menu. */
const MAX_TAGS = 18;

/**
 * Soft edges, as a mask (not an overlay) so it works on any background. On
 * phones the tags are one scrolling row that fades at both sides; from `sm`
 * up they wrap into a cloud that also fades toward the bottom row. The mask
 * drops while a tag has keyboard focus, so a focused tag is never faded.
 */
const FADE = [
  "[mask-image:linear-gradient(to_right,transparent,#000_2.5rem,#000_calc(100%-2.5rem),transparent)]",
  "[mask-composite:intersect]",
  "sm:[mask-image:linear-gradient(to_right,transparent,#000_2.5rem,#000_calc(100%-2.5rem),transparent),linear-gradient(to_bottom,#000_40%,transparent_115%)]",
  "has-[:focus-visible]:[mask-image:none]",
  "sm:has-[:focus-visible]:[mask-image:none]",
].join(" ");

/**
 * Chart types and categories as one-click filters (same keys and URL state as
 * the Filters menu). `options` arrive in a fixed order (biggest groups first),
 * so the first row — the one that isn't faded — holds what most people want,
 * and tags don't jump around as filters change. A selected tag past the cap
 * is still shown.
 */
export function RecipesTagCloud({
  options,
  onToggle,
  className,
}: {
  options: RecipeFilterOption[];
  onToggle: (key: string) => void;
  className?: string;
}) {
  const tags = options.filter(
    (option, index) => option.checked || index < MAX_TAGS
  );

  return (
    <ul
      aria-label="Filter by chart type or category"
      className={cn(
        "flex gap-1.5 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-4",
        FADE,
        className
      )}
    >
      {tags.map((option) => {
        const empty = !option.checked && option.facet.count === 0;
        return (
          <li className="shrink-0" key={option.key}>
            <button
              aria-pressed={option.checked}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-48",
                option.checked
                  ? "border-foreground/40 bg-foreground/10 text-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/16 hover:text-foreground"
              )}
              disabled={empty}
              onClick={() => onToggle(option.key)}
              type="button"
            >
              {option.label}
              <span className="text-muted-foreground/72 text-xs tabular-nums">
                {option.facet.added ? "+" : ""}
                {option.facet.count}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
