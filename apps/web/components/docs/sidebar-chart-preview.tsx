"use client";

import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  type ReactElement,
  type ReactNode,
  Suspense,
} from "react";
import { SidebarChartPreviewLoader } from "@/components/docs/sidebar-chart-preview-loader";
import { getChartIllustration } from "@/components/illustrations/chart-illustrations";
import {
  PreviewCard,
  PreviewCardCreateHandle,
  PreviewCardPopup,
  PreviewCardTrigger,
} from "@/components/ui/preview-card";

interface SidebarChartPreviewPayload {
  slug: string;
  title: ReactNode;
  description?: ReactNode;
}

/** One popup shared by every component link, so hovering down the list glides it. */
const sidebarChartPreviewHandle =
  PreviewCardCreateHandle<SidebarChartPreviewPayload>();

const componentsPathPrefix = "/docs/components/";
const utilityPathPrefix = "/docs/utility/";

/**
 * Utility pages with a live preview in the card (they have no illustration or
 * gallery example). Each is its own lazy chunk and mounts when the card
 * opens, so its enter animation plays every time.
 */
const utilityPreviews: Record<string, LazyExoticComponent<ComponentType>> = {
  "particle-reveal": lazy(() =>
    import("@/components/effects/particle-reveal-chart").then((m) => ({
      default: m.ParticleRevealSidebarPreview,
    }))
  ),
  "shader-reveal": lazy(() =>
    import("@/components/effects/shader-reveal-snapshots").then((m) => ({
      default: m.ShaderRevealSidebarPreview,
    }))
  ),
};

/** Card content width (`w-72` minus the `p-1` frame). */
const PREVIEW_WIDTH = 280;
/** Chart area height in the card (the tile previews' 410×255 box at 280px). */
const PREVIEW_HEIGHT = 174;

/** Chart examples are a large module: load them the first time a card opens. */
const SidebarChartPreviewChart = lazy(
  () => import("@/components/docs/sidebar-chart-preview-chart")
);

/**
 * Slug for `/docs/components/<slug>` pages that have an illustration, and for
 * the utility pages in `utilityPreviewSlugs`.
 */
export function sidebarChartPreviewSlug(url: string): string | null {
  if (url.startsWith(utilityPathPrefix)) {
    const slug = url.slice(utilityPathPrefix.length);
    return Object.hasOwn(utilityPreviews, slug) ? slug : null;
  }
  if (!url.startsWith(componentsPathPrefix)) {
    return null;
  }
  const slug = url.slice(componentsPathPrefix.length);
  return slug && getChartIllustration(slug) ? slug : null;
}

export function SidebarChartPreviewTrigger({
  slug,
  title,
  description,
  render,
}: SidebarChartPreviewPayload & { render: ReactElement }) {
  return (
    <PreviewCardTrigger
      closeDelay={120}
      delay={250}
      handle={sidebarChartPreviewHandle}
      payload={{ slug, title, description }}
      render={render}
    />
  );
}

export function SidebarChartPreview() {
  return (
    <PreviewCard handle={sidebarChartPreviewHandle}>
      {({ payload }) => (
        <PreviewCardPopup align="center" side="right" sideOffset={-16}>
          {payload ? <SidebarChartPreviewCard {...payload} /> : null}
        </PreviewCardPopup>
      )}
    </PreviewCard>
  );
}

function SidebarChartPreviewCard({
  slug,
  title,
  description,
}: SidebarChartPreviewPayload) {
  return (
    <div className="flex w-72 flex-col gap-1 p-1">
      <div className="flex items-center justify-center overflow-hidden rounded-lg bg-[color-mix(in_srgb,var(--color-card),var(--color-sidebar))] dark:bg-background">
        <Suspense
          fallback={<SidebarChartPreviewLoader className="h-[174px]" />}
        >
          <PreviewChart slug={slug} />
        </Suspense>
      </div>
      <div className="flex flex-col gap-0.5 px-3 pt-2 pb-2.5">
        <p className="m-0 font-medium text-foreground text-sm">{title}</p>
        {description ? (
          <p className="m-0 line-clamp-2 text-muted-foreground text-xs">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function PreviewChart({ slug }: { slug: string }) {
  const Live = utilityPreviews[slug];
  if (Live) {
    return (
      <div
        aria-hidden
        className="pointer-events-none flex items-center px-3"
        style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT }}
      >
        <Live />
      </div>
    );
  }
  return (
    <SidebarChartPreviewChart
      fallback={<IllustrationFallback slug={slug} />}
      slug={slug}
      width={PREVIEW_WIDTH}
    />
  );
}

function IllustrationFallback({ slug }: { slug: string }) {
  return (
    <div className="flex h-[174px] w-full items-center justify-center px-6">
      {getChartIllustration(slug)}
    </div>
  );
}
