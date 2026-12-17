// PROTO(recipes-hero): throwaway alternatives to the production RecipesHero
// ("Split"). Delete this folder once a direction is chosen.
import { siteContainerClassName } from "@/components/design/site-chrome";
import { Button } from "@/components/ui/button";
import { Frame, FrameFooter, FramePanel } from "@/components/ui/frame";
import { cn } from "@/lib/utils";
import {
  RECIPES_HERO_DESCRIPTION,
  RECIPES_HERO_TITLE,
  RecipesCount,
  type RecipesHeroSlots,
} from "../recipes-hero";
import { RecipesTreatmentsIllustration } from "../recipes-treatments-illustration";

/**
 * "Bar": a slim title bar. Title and lead on the left, the search as the main
 * element on the right of the same row. No drawing — the gallery starts
 * immediately below.
 */
export function RecipesHeroBar({
  search,
  filterMenu,
  activeFilters,
  count,
}: RecipesHeroSlots) {
  return (
    <section
      className={cn(siteContainerClassName, "flex flex-col gap-3 py-6 md:py-8")}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <div className="flex max-w-xl flex-col gap-1.5">
          <h1 className="font-bold font-heading text-3xl">
            {RECIPES_HERO_TITLE}
          </h1>
          <p className="text-pretty text-muted-foreground text-sm">
            {RECIPES_HERO_DESCRIPTION}
          </p>
        </div>
        <div className="flex w-full items-center gap-2 lg:max-w-lg">
          <div className="min-w-0 flex-1">{search}</div>
          {filterMenu}
        </div>
      </div>
      <div className="flex min-h-7 flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">{activeFilters}</div>
        <RecipesCount count={count} />
      </div>
    </section>
  );
}

/**
 * "Index": browse by category. Search sits under the lead, every category is
 * a one-click toggle with its count, and the drawing sits in a Frame with a
 * caption that states what a recipe is.
 */
export function RecipesHeroIndex({
  search,
  filterMenu,
  activeFilters,
  count,
  categories,
  onToggleFilter,
}: RecipesHeroSlots) {
  return (
    <section
      className={cn(
        siteContainerClassName,
        "grid gap-8 py-8 md:py-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-center lg:gap-12"
      )}
    >
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex max-w-xl flex-col gap-2">
          <h1 className="text-balance font-bold font-heading text-3xl lg:text-4xl">
            {RECIPES_HERO_TITLE}
          </h1>
          <p className="text-pretty text-muted-foreground">
            {RECIPES_HERO_DESCRIPTION}
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex w-full items-center gap-2 sm:max-w-md">
              <div className="min-w-0 flex-1">{search}</div>
              {filterMenu}
            </div>
            <RecipesCount count={count} />
          </div>
          <ul
            aria-label="Browse by category"
            className="flex flex-wrap gap-1.5"
          >
            {categories.map((option) => (
              <li key={option.key}>
                <Button
                  aria-pressed={option.checked}
                  disabled={!option.checked && option.facet.count === 0}
                  onClick={() => onToggleFilter(option.key)}
                  size="sm"
                  type="button"
                  variant={option.checked ? "secondary" : "outline"}
                >
                  {option.label}
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {option.facet.added ? "+" : ""}
                    {option.facet.count}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
          {activeFilters}
        </div>
      </div>
      <Frame className="hidden lg:flex">
        <FramePanel className="p-0">
          <RecipesTreatmentsIllustration className="pointer-events-none w-full select-none text-foreground" />
        </FramePanel>
        <FrameFooter className="py-2.5 text-muted-foreground text-sm">
          Same data, three treatments. A recipe changes the look, never the
          numbers.
        </FrameFooter>
      </Frame>
    </section>
  );
}
