"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Pointer presence for hover-reactive effects. Tracks the pointer over
 * `target` in client px and eases a 0–1 presence in and out, so the effect
 * swells under the cursor and lets go softly when it leaves.
 */
export interface PointerState {
  clientX: number;
  clientY: number;
  inside: boolean;
  presence: number;
}

const PRESENCE_IN_S = 0.15;
const PRESENCE_OUT_S = 0.45;

export function usePointerPresence(
  target: HTMLElement | null | undefined,
  enabled: boolean,
  onActivity: () => void
) {
  const state = useRef<PointerState>({
    clientX: 0,
    clientY: 0,
    inside: false,
    presence: 0,
  });
  const activity = useRef(onActivity);
  activity.current = onActivity;

  useEffect(() => {
    if (!(target && enabled)) {
      state.current.inside = false;
      return;
    }
    const move = (event: PointerEvent) => {
      state.current.clientX = event.clientX;
      state.current.clientY = event.clientY;
      state.current.inside = true;
      activity.current();
    };
    const leave = () => {
      state.current.inside = false;
      activity.current();
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerdown", move);
    target.addEventListener("pointerleave", leave);
    target.addEventListener("pointercancel", leave);
    return () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerdown", move);
      target.removeEventListener("pointerleave", leave);
      target.removeEventListener("pointercancel", leave);
      state.current.inside = false;
    };
  }, [target, enabled]);

  return state;
}

/** Ease presence toward the pointer's in/out state. True while still non-zero. */
export function stepPresence(
  pointer: PointerState,
  dt: number,
  inside = pointer.inside
) {
  const goal = inside ? 1 : 0;
  const tau = inside ? PRESENCE_IN_S : PRESENCE_OUT_S;
  pointer.presence += (goal - pointer.presence) * (1 - Math.exp(-dt / tau));
  if (!inside && pointer.presence < 0.004) {
    pointer.presence = 0;
  }
  return pointer.presence > 0;
}

/** Content-box size of an element, kept current with a ResizeObserver. */
export function useElementSize(element: HTMLElement | null | undefined) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  );
  useLayoutEffect(() => {
    if (!element) {
      setSize(null);
      return;
    }
    const measure = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      setSize((prev) =>
        prev && prev.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(element);
    return () => ro.disconnect();
  }, [element]);
  return size;
}

/**
 * Geometry shared by both plugins: where the plot sits inside the GL canvas,
 * and where the mask texture sits. `origin` is the canvas's top-left in
 * client px; `plot` is the plot (or svg) rect in client px.
 */
export function placeInCanvas(
  origin: { x: number; y: number },
  plot: { left: number; top: number },
  plotSize: { width: number; height: number },
  bleed: number
) {
  const plotX = plot.left - origin.x;
  const plotY = plot.top - origin.y;
  return {
    plotX,
    plotY,
    maskRect: [
      plotX - bleed,
      plotY - bleed,
      plotSize.width + bleed * 2,
      plotSize.height + bleed * 2,
    ] as [number, number, number, number],
  };
}

/** Chart UI the effect leaves alone: the tooltip panel and the axis pills. */
const KEEP_SELECTOR =
  '[data-slot="tooltip-panel"], [data-slot="date-pill"], [data-shader-keep]';
const KEEP_PAD = 2;

/**
 * Rects (canvas CSS px, flat [x, y, w, h, …], at most 4) of visible chart UI
 * under `root` that the shader should neither light nor bend.
 */
export function collectKeepRects(
  root: Element | null | undefined,
  origin: { x: number; y: number }
) {
  const out: number[] = [];
  if (!root) {
    return out;
  }
  for (const el of root.querySelectorAll(KEEP_SELECTOR)) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) {
      continue;
    }
    out.push(
      r.left - origin.x - KEEP_PAD,
      r.top - origin.y - KEEP_PAD,
      r.width + KEEP_PAD * 2,
      r.height + KEEP_PAD * 2
    );
    if (out.length >= 16) {
      break;
    }
  }
  return out;
}

/**
 * A point that glides after a target, like the tooltip's spring dot: jumps
 * when it has nothing to glide from, else eases with a short time constant.
 */
export interface Glide {
  x: number;
  y: number;
  live: boolean;
}

const GLIDE_S = 0.07;

export function stepGlide(g: Glide, x: number, y: number, dt: number) {
  if (!g.live) {
    g.x = x;
    g.y = y;
    g.live = true;
    return;
  }
  const k = 1 - Math.exp(-dt / GLIDE_S);
  g.x += (x - g.x) * k;
  g.y += (y - g.y) * k;
}
