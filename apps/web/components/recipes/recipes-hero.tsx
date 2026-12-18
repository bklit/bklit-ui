import type { ReactNode } from "react";
import { Plotter } from "@/components/design/plotter/plotter";
import { drawRecipes } from "@/components/design/plotter/redesigns";
import {
  illustratedHeaderClassName,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { cn } from "@/lib/utils";

export const RECIPES_HERO_TITLE = "Recipes";
export const RECIPES_HERO_DESCRIPTION =
  "Visual style treatments for your charts — preview them, grab the code, or copy a prompt that tells your agent to restyle the charts you already have.";

/** Gallery controls the hero lays out. State and logic stay in the gallery. */
export interface RecipesHeroSlots {
  search: ReactNode;
  filterMenu: ReactNode;
  /** "63 recipes" or "3 recipes found". */
  count: string;
  /** Chart-type and category tags as one-click filters. */
  tagCloud: ReactNode;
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
 * Only the copy needs vertical padding: the drawing has its own margins.
 */
export function RecipesHero({
  search,
  filterMenu,
  count,
  tagCloud,
}: RecipesHeroSlots) {
  return (
    <section className={cn(siteContainerClassName, illustratedHeaderClassName)}>
      <div className="flex min-w-0 flex-col gap-6 py-8 md:gap-8 md:py-10">
        <div className="flex max-w-xl flex-col gap-2">
          <h1 className="text-balance font-bold font-heading text-3xl lg:text-4xl">
            {RECIPES_HERO_TITLE}
          </h1>
          <p className="text-pretty text-muted-foreground">
            {RECIPES_HERO_DESCRIPTION}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex w-full items-center gap-2 sm:max-w-md">
            <div className="min-w-0 flex-1">{search}</div>
            {filterMenu}
          </div>
          <RecipesCount count={count} />
        </div>
        <div className="max-w-2xl">{tagCloud}</div>
      </div>
      <Plotter draw={drawRecipes} size="feature" />
    </section>
  );
}
