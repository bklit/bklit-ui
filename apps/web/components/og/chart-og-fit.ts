import type { ChartExamplePreviewLayout } from "@/components/charts/chart-example-preview";
import { CHART_OG_CARD_ATTR } from "@/lib/chart-og";

/**
 * Helpers for the OG cards (`og-shot.tsx`, `home-og-card.tsx`): motion
 * freezing and the logic that fits a chart into a tile.
 */

/**
 * CSS keyframe / transition reveals (clip-path wipes, fades) also settle on
 * their final frame. Interactive-only chrome is dropped: `data-og-hide`
 * controls (curve pickers) and live hint text ("Click a segment…").
 * Scroll-driven animations (`.scroll-fade-x` edge fades on wide heatmaps)
 * never finish, so they move to the document timeline and end at once too.
 * Scoped to the card so nothing else on the page changes.
 */
export const freezeMotionCss = `[${CHART_OG_CARD_ATTR}] *, [${CHART_OG_CARD_ATTR}] *::before, [${CHART_OG_CARD_ATTR}] *::after {
  animation-delay: 0s !important;
  animation-duration: 0s !important;
  animation-iteration-count: 1 !important;
  transition-delay: 0s !important;
  transition-duration: 0s !important;
}
[${CHART_OG_CARD_ATTR}] [data-og-hide] { display: none !important; }
[${CHART_OG_CARD_ATTR}] [aria-live] { visibility: hidden !important; }
[${CHART_OG_CARD_ATTR}] * { animation-timeline: auto !important; }`;

/**
 * How an example fills its chart box, per gallery layout. Responsive
 * time-series charts stretch to the box (height from `--og-stretch-height`).
 * The rest are laid out at their gallery width (`designWidth`), then CSS
 * `zoom`ed (vector-sharp) until they fill the box. Compact charts (pie, radar,
 * ring, gauge, sunburst) draw inside fixed-size squares with built-in
 * whitespace, so they are instead scaled until their painted SVG marks fill
 * the box.
 */
export const stretchClassName =
  "w-full [&_.relative.w-full]:!aspect-auto [&_.relative.w-full]:!h-[var(--og-stretch-height)]";

export const designWidth: Record<ChartExamplePreviewLayout, number | null> = {
  cartesian: null,
  "time-series": null,
  compact: 300,
  funnel: 640,
  wide: 760,
  heatmap: 860,
  inline: 600,
  flush: 960,
};

const GRAPHIC_SELECTOR =
  "svg :is(path, circle, ellipse, rect, line, polyline, polygon, text)";

function isPainted(paint: string) {
  return (
    paint !== "none" &&
    paint !== "transparent" &&
    !paint.startsWith("rgba(0, 0, 0, 0)")
  );
}

/** Visible HTML text outside SVGs (legends, centre labels), as rects. */
function htmlTextRects(root: HTMLElement): DOMRect[] {
  const rects: DOMRect[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (!(parent && node.textContent?.trim()) || parent.closest("svg")) {
      continue;
    }
    const style = getComputedStyle(parent);
    if (style.visibility === "hidden" || style.display === "none") {
      continue;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    rects.push(range.getBoundingClientRect());
  }
  return rects;
}

/**
 * Union of the visible SVG marks and HTML text (legends) under `root`, in
 * viewport px.
 */
export function paintedGraphicsRect(root: HTMLElement) {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const rect of htmlTextRects(root)) {
    if (rect.width === 0 && rect.height === 0) {
      continue;
    }
    left = Math.min(left, rect.left);
    top = Math.min(top, rect.top);
    right = Math.max(right, rect.right);
    bottom = Math.max(bottom, rect.bottom);
  }
  for (const element of root.querySelectorAll(GRAPHIC_SELECTOR)) {
    if (element.closest("defs, clipPath, mask, pattern, marker")) {
      continue;
    }
    const style = getComputedStyle(element);
    if (
      style.visibility === "hidden" ||
      Number(style.opacity) === 0 ||
      !(isPainted(style.fill) || isPainted(style.stroke))
    ) {
      continue;
    }
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      continue;
    }
    left = Math.min(left, rect.left);
    top = Math.min(top, rect.top);
    right = Math.max(right, rect.right);
    bottom = Math.max(bottom, rect.bottom);
  }
  if (!(Number.isFinite(left) && right > left && bottom > top)) {
    return null;
  }
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * How far (CSS px, per side) a stretched chart paints past its box: marks
 * drawn outside the plot with `overflow: visible` (the live line's value
 * badge). Its gutter grows by this much so nothing clips at the tile edge.
 */
export function measureStretchOverflow(
  box: HTMLElement,
  content: HTMLElement
): { left: number; right: number } {
  const painted = paintedGraphicsRect(content);
  if (!painted || box.offsetWidth <= 0) {
    return { left: 0, right: 0 };
  }
  const boxRect = box.getBoundingClientRect();
  const ancestorScale = boxRect.width / box.offsetWidth;
  return {
    left: Math.max(0, boxRect.left - painted.left) / ancestorScale,
    right:
      Math.max(0, painted.left + painted.width - boxRect.right) / ancestorScale,
  };
}

export interface ContentFit {
  zoom?: number;
  transform?: string;
  transformOrigin?: string;
}

export interface FitLimits {
  maxZoom: number;
  maxCompactScale: number;
}

/**
 * Zoom / scale that makes the laid-out example fill the chart box. Measures
 * with `getBoundingClientRect`, so call it before any 3D transform applies.
 */
export function measureFit(
  box: HTMLElement,
  content: HTMLElement,
  layout: ChartExamplePreviewLayout,
  width: number,
  limits: FitLimits,
  padding: number
): ContentFit {
  // Client rects include any ancestor scale (the OG shot plane is
  // `scale(zoom)` while tiles fit); divide it out so every number below is in
  // the content's own CSS px, like `width` and `offsetHeight`.
  const boxRect = box.getBoundingClientRect();
  const ancestorScale =
    box.offsetWidth > 0 ? boxRect.width / box.offsetWidth : 1;
  const boxWidth = box.offsetWidth - padding * 2;
  const boxHeight = box.offsetHeight - padding * 2;

  const painted = layout === "compact" ? paintedGraphicsRect(content) : null;
  if (painted) {
    const scale = Math.min(
      boxWidth / (painted.width / ancestorScale),
      boxHeight / (painted.height / ancestorScale),
      limits.maxCompactScale
    );
    const contentRect = content.getBoundingClientRect();
    const centerX = painted.left + painted.width / 2;
    const centerY = painted.top + painted.height / 2;
    const shiftX = (boxRect.left + boxRect.width / 2 - centerX) / ancestorScale;
    const shiftY = (boxRect.top + boxRect.height / 2 - centerY) / ancestorScale;
    const originX = (centerX - contentRect.left) / ancestorScale;
    const originY = (centerY - contentRect.top) / ancestorScale;
    return {
      transform: `translate(${shiftX}px, ${shiftY}px) scale(${scale})`,
      transformOrigin: `${originX}px ${originY}px`,
    };
  }

  const height = content.offsetHeight;
  if (height <= 0) {
    return {};
  }
  return {
    zoom: Math.min(boxWidth / width, boxHeight / height, limits.maxZoom),
  };
}

/** How long the painted marks must hold still before a compact chart is measured. */
const SETTLE_WINDOW_MS = 300;
/** Upper bound on the wait, so a chart that never settles still renders. */
const SETTLE_TIMEOUT_MS = 4000;

function sameRect(
  a: ReturnType<typeof paintedGraphicsRect>,
  b: ReturnType<typeof paintedGraphicsRect>
) {
  return (
    a != null &&
    b != null &&
    Math.abs(a.left - b.left) <= 1 &&
    Math.abs(a.top - b.top) <= 1 &&
    Math.abs(a.width - b.width) <= 1 &&
    Math.abs(a.height - b.height) <= 1
  );
}

/**
 * Resolves once the painted SVG marks under `root` stop changing for
 * `SETTLE_WINDOW_MS`. Compact charts (ring, sunburst, radar) grow their marks
 * in on mount with JS-driven motion that `freezeMotionCss` can't stop, so
 * measuring them on the first frames fits a fraction of the final chart (the
 * ring's centre label alone) and the settled chart overflows its tile.
 */
export async function waitForSettledPaint(root: HTMLElement): Promise<void> {
  const start = performance.now();
  const samples: {
    time: number;
    rect: ReturnType<typeof paintedGraphicsRect>;
  }[] = [];
  while (performance.now() - start < SETTLE_TIMEOUT_MS) {
    await nextFrame();
    const time = performance.now();
    const rect = paintedGraphicsRect(root);
    samples.push({ time, rect });
    // Oldest sample still inside the window; settled when it matches now and
    // every sample since does too.
    const windowStart = samples.findIndex(
      (sample) => time - sample.time <= SETTLE_WINDOW_MS
    );
    if (windowStart > 0 && samples[windowStart - 1]) {
      const recent = samples.slice(windowStart - 1);
      if (recent.every((sample) => sameRect(sample.rect, rect))) {
        return;
      }
    }
  }
}

export function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}
