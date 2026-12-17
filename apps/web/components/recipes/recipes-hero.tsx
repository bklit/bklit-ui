import type { ReactNode } from "react";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { cn } from "@/lib/utils";
import type { RecipeFilterOption } from "./recipes-filters";
import { RecipesTreatmentsIllustration } from "./recipes-treatments-illustration";

export const RECIPES_HERO_TITLE = "Recipes";
export const RECIPES_HERO_DESCRIPTION =
  "Visual style treatments for your charts — preview them, grab the code, or copy a prompt that tells your agent to restyle the charts you already have.";

/** Gallery controls the hero lays out. State and logic stay in the gallery. */
export interface RecipesHeroSlots {
  search: ReactNode;
  filterMenu: ReactNode;
  activeFilters: ReactNode;
  /** "63 recipes" or "3 recipes found". */
  count: string;
  /** Category filter options (same keys as the Filters menu). */
  categories: RecipeFilterOption[];
  onToggleFilter: (key: string) => void;
}

export function RecipesCount({
  count,
  className,
}: {
  count: string;
  className?: string;
}) {
  return (
    <p
      aria-live="polite"
      className={cn("text-muted-foreground text-sm tabular-nums", className)}
    >
      {count}
    </p>
  );
}

/**
 * /recipes header: title and lead, then search, filters and the result count
 * straight underneath, so the first recipe sits well inside the first screen.
 * The plotter drawing fills the empty right half from `lg` up, at 400px or
 * wider so its 11-unit labels stay legible; its own margins absorb the padding.
 */
export function RecipesHero({
  search,
  filterMenu,
  activeFilters,
  count,
}: RecipesHeroSlots) {
  return (
    <section
      className={cn(
        siteContainerClassName,
        "grid gap-8 py-8 md:py-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-center lg:gap-12 xl:grid-cols-[minmax(0,1fr)_28rem]"
      )}
    >
      <div className="flex min-w-0 flex-col gap-6 md:gap-8">
        <div className="flex max-w-xl flex-col gap-2">
          <h1 className="text-balance font-bold font-heading text-3xl lg:text-4xl">
            {RECIPES_HERO_TITLE}
          </h1>
          <p className="text-pretty text-muted-foreground">
            {RECIPES_HERO_DESCRIPTION}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex w-full items-center gap-2 sm:max-w-md">
              <div className="min-w-0 flex-1">{search}</div>
              {filterMenu}
            </div>
            <RecipesCount count={count} />
          </div>
          {activeFilters}
        </div>
      </div>
      <RecipesTreatmentsIllustration className="pointer-events-none hidden w-full select-none justify-self-end text-foreground lg:-my-6 lg:block" />
    </section>
  );
}
