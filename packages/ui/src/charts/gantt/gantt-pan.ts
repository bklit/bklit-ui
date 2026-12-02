"use client";

import { animate, type MotionValue } from "motion/react";
import { type RefObject, useCallback, useEffect, useRef } from "react";

/*
 * Horizontal panning. The view is `base + pan`: zoom / Today reveal animate
 * the base range, panning moves `pan` (days). The two never fight, and
 * `pan = 0` is always "the scale's view of today".
 */

export interface GanttPanBounds {
  min: number;
  max: number;
}

/**
 * Pan limits (days) for a base view `[b0, b1]` so the view stays within the
 * data's extent plus `pad`. Panning to 0 (today's view) is always allowed.
 */
export function ganttPanBounds(
  extent: { start: number; end: number } | null,
  b0: number,
  b1: number,
  pad: number
): GanttPanBounds {
  if (!extent) {
    return { min: 0, max: 0 };
  }
  return {
    min: Math.min(0, extent.start - pad - b0),
    max: Math.max(0, extent.end + pad - b1),
  };
}

/**
 * Days to render around the view `[t0, t1]`: `buffer` days each side,
 * snapped outward to `chunk`-day steps so panning only changes it (and
 * re-renders ticks) every `chunk` days.
 */
export function ganttHorizon(
  t0: number,
  t1: number,
  buffer: number,
  chunk = 14
): { start: number; end: number } {
  return {
    start: Math.floor((t0 - buffer) / chunk) * chunk,
    end: Math.ceil((t1 + buffer) / chunk) * chunk,
  };
}

const clamp = (n: number, { min, max }: GanttPanBounds) =>
  Math.min(max, Math.max(min, n));

/** Pixels per wheel delta unit (`deltaMode`: px, lines, pages). */
function wheelPx(delta: number, mode: number, page: number): number {
  if (mode === 1) {
    return delta * 16;
  }
  if (mode === 2) {
    return delta * page;
  }
  return delta;
}

const DRAG_THRESHOLD_PX = 4;

/**
 * Trackpad / Shift+wheel and pointer-drag panning with inertia. Vertical
 * wheel scrolling is left alone (it scrolls the page or the rows body).
 */
export function useGanttPan({
  enabled,
  rootRef,
  plotRef,
  pan,
  t0,
  t1,
  plotWidth,
  bounds,
  zoomAt,
  reduceMotion,
  onDragStart,
}: {
  enabled: boolean;
  rootRef: RefObject<HTMLDivElement | null>;
  plotRef: RefObject<HTMLDivElement | null>;
  pan: MotionValue<number>;
  t0: MotionValue<number>;
  t1: MotionValue<number>;
  plotWidth: number;
  bounds: () => GanttPanBounds;
  /** Pinch: scale the range by `factor` around `anchor` (0–1 across). */
  zoomAt: (factor: number, anchor: number) => void;
  reduceMotion: boolean;
  onDragStart: () => void;
}) {
  const latest = useRef({
    plotWidth,
    bounds,
    zoomAt,
    onDragStart,
    reduceMotion,
  });
  latest.current = { plotWidth, bounds, zoomAt, onDragStart, reduceMotion };
  /** Touch points on the plot (two = a pinch). */
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef<number | null>(null);

  /** 0–1 across the plot for a client x (the pinch anchor). */
  const anchorAt = useCallback(
    (clientX: number) => {
      const rect = plotRef.current?.getBoundingClientRect();
      return rect && rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
    },
    [plotRef]
  );
  const inertia = useRef<{ stop: () => void } | null>(null);
  const drag = useRef<{
    id: number;
    x: number;
    pan: number;
    active: boolean;
  } | null>(null);

  const daysPerPx = useCallback(() => {
    const width = latest.current.plotWidth;
    return width > 0 ? (t1.get() - t0.get()) / width : 0;
  }, [t0, t1]);

  // Wheel: a non-passive listener, so horizontal swipes don't also trigger
  // the browser's back / forward gesture.
  useEffect(() => {
    const root = rootRef.current;
    if (!(enabled && root)) {
      return;
    }
    const onWheel = (e: WheelEvent) => {
      // Trackpad pinch (and Ctrl + wheel) arrive as wheel events with ctrlKey.
      if (e.ctrlKey) {
        e.preventDefault();
        inertia.current?.stop();
        latest.current.zoomAt(ganttPinchFactor(e.deltaY), anchorAt(e.clientX));
        return;
      }
      let dx = e.deltaX;
      if (e.shiftKey && dx === 0) {
        dx = e.deltaY;
      }
      if (dx === 0 || (!e.shiftKey && Math.abs(dx) < Math.abs(e.deltaY))) {
        return;
      }
      e.preventDefault();
      inertia.current?.stop();
      const px = wheelPx(dx, e.deltaMode, latest.current.plotWidth);
      pan.set(clamp(pan.get() + px * daysPerPx(), latest.current.bounds()));
    };
    // Safari sends trackpad pinches as gesture events (scale since start).
    let lastScale = 1;
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      lastScale = 1;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const g = e as Event & { scale: number; clientX: number };
      if (g.scale > 0) {
        latest.current.zoomAt(lastScale / g.scale, anchorAt(g.clientX));
        lastScale = g.scale;
      }
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("gesturestart", onGestureStart);
    root.addEventListener("gesturechange", onGestureChange);
    return () => {
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("gesturestart", onGestureStart);
      root.removeEventListener("gesturechange", onGestureChange);
    };
  }, [enabled, rootRef, pan, daysPerPx, anchorAt]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled || e.button !== 0) {
        return;
      }
      inertia.current?.stop();
      if (e.pointerType === "touch") {
        touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touches.current.size === 2) {
          // Second finger: a pinch replaces the one-finger pan.
          drag.current = null;
          pinchDist.current = touchDistance(touches.current);
          return;
        }
      }
      drag.current = {
        id: e.pointerId,
        x: e.clientX,
        pan: pan.get(),
        active: false,
      };
    },
    [enabled, pan]
  );

  /** Returns true while a drag owns the pointer (skip hover updates). */
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): boolean => {
      if (pinchDist.current !== null && touches.current.has(e.pointerId)) {
        touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const dist = touchDistance(touches.current);
        if (dist > 0 && pinchDist.current > 0) {
          const [a, b] = [...touches.current.values()];
          const midX = ((a?.x ?? 0) + (b?.x ?? 0)) / 2;
          latest.current.zoomAt(pinchDist.current / dist, anchorAt(midX));
        }
        pinchDist.current = dist;
        return true;
      }
      const d = drag.current;
      if (!d || d.id !== e.pointerId) {
        return false;
      }
      const dx = e.clientX - d.x;
      if (!d.active) {
        if (Math.abs(dx) < DRAG_THRESHOLD_PX) {
          return false;
        }
        d.active = true;
        plotRef.current?.setPointerCapture(e.pointerId);
        plotRef.current?.setAttribute("data-panning", "");
        latest.current.onDragStart();
      }
      pan.set(clamp(d.pan - dx * daysPerPx(), latest.current.bounds()));
      return true;
    },
    [pan, plotRef, daysPerPx, anchorAt]
  );

  /** Returns true when the pointer was dragging (not a click). */
  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): boolean => {
      if (touches.current.delete(e.pointerId) && pinchDist.current !== null) {
        if (touches.current.size < 2) {
          pinchDist.current = null;
        }
        return true;
      }
      const d = drag.current;
      drag.current = null;
      if (!(d?.active && d.id === e.pointerId)) {
        return false;
      }
      plotRef.current?.removeAttribute("data-panning");
      if (plotRef.current?.hasPointerCapture(e.pointerId)) {
        plotRef.current.releasePointerCapture(e.pointerId);
      }
      if (latest.current.reduceMotion) {
        return true;
      }
      const { min, max } = latest.current.bounds();
      // Glide on with the drag's velocity, settling inside the bounds.
      inertia.current = animate(pan, pan.get(), {
        type: "inertia",
        velocity: pan.getVelocity(),
        min,
        max,
        power: 0.5,
        timeConstant: 260,
        bounceStiffness: 400,
        bounceDamping: 40,
      });
      return true;
    },
    [pan, plotRef]
  );

  useEffect(() => () => inertia.current?.stop(), []);

  return { onPointerDown, onPointerMove, onPointerUp };
}

/** Distance between the first two touch points. */
function touchDistance(points: Map<number, { x: number; y: number }>) {
  const [a, b] = [...points.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}

/**
 * A pinch: scale the visible range `[t0, t1]` by `factor` (> 1 = zoom out)
 * around `anchor` (0–1 across the plot), clamped to `[minSpan, maxSpan]`
 * days. Returns the `zoom` (span multiplier on the base view `[b0, b1]`,
 * scaled about its middle) and `pan` that produce the new range.
 */
export function ganttPinchView({
  b0,
  b1,
  t0,
  t1,
  factor,
  anchor,
  minSpan,
  maxSpan,
}: {
  b0: number;
  b1: number;
  t0: number;
  t1: number;
  factor: number;
  anchor: number;
  minSpan: number;
  maxSpan: number;
}): { zoom: number; pan: number } {
  const span = t1 - t0;
  const baseSpan = b1 - b0;
  if (span <= 0 || baseSpan <= 0) {
    return { zoom: 1, pan: 0 };
  }
  const next = Math.min(maxSpan, Math.max(minSpan, span * factor));
  const f = Math.min(1, Math.max(0, anchor));
  // Keep the day under the fingers where it is.
  const start = t0 + f * span - f * next;
  const zoom = next / baseSpan;
  const mid = (b0 + b1) / 2;
  return { zoom, pan: start - (mid + (b0 - mid) * zoom) };
}

/** Wheel delta → zoom factor. Damped and capped so pinches feel calm. */
export function ganttPinchFactor(deltaY: number): number {
  const capped = Math.max(-PINCH_DELTA_CAP, Math.min(PINCH_DELTA_CAP, deltaY));
  return Math.exp(capped * PINCH_SENSITIVITY);
}

/** Larger = more zoom per pinch delta. */
const PINCH_SENSITIVITY = 0.006;
/** Mouse Ctrl + wheel sends ±100 per notch: cap it to a gentle step. */
const PINCH_DELTA_CAP = 30;
