"use client";

import { useCallback, useEffect, useRef } from "react";

/** What the changelog's client components need from an entry (plain data). */
export interface ChangelogPost {
  slug: string;
  url: string;
  title: string;
  description?: string;
  /** `YYYY-MM-DD` (UTC). */
  date: string;
  tags: string[];
  image?: string;
  imageAlt?: string;
}

const DAY = 86_400_000;

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, t: number) =>
  from + (to - from) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Exponential approach: interruptible and frame-rate independent. */
export function approach(from: number, to: number, rate: number, dt: number) {
  const next = from + (to - from) * (1 - Math.exp(-rate * dt));
  return Math.abs(to - next) < 0.0015 ? to : next;
}

/** Whole days since the epoch, and back. */
export const dayOf = (date: string) => Date.parse(date) / DAY;
export const dateOfDay = (day: number) => new Date(day * DAY);

export interface Frame {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  ink: string;
  accent: string;
  bg: string;
  /** Seconds since the last frame, capped. */
  dt: number;
  time: number;
  reduced: boolean;
}

/**
 * A canvas drawn in CSS pixels, in the page's own colours. `draw` returns true
 * while it still needs frames; `wake` asks for one. It rests when hidden.
 */
export function useStage(draw: (frame: Frame) => boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  const wake = useRef<(() => void) | null>(null);

  useEffect(() => {
    latest.current = draw;
    wake.current?.();
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!(canvas && ctx)) {
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let visible = true;

    const tick = (now: number) => {
      frame = 0;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!(w && h)) {
        return;
      }
      const dpr = Math.min(devicePixelRatio, 2);
      const width = Math.round(w * dpr);
      const height = Math.round(h * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const style = getComputedStyle(canvas);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const more = latest.current({
        ctx,
        w,
        h,
        dt,
        time: now / 1000,
        reduced: reduced.matches,
        ink: style.color,
        accent: style.getPropertyValue("--chart-1").trim() || style.color,
        bg: style.backgroundColor,
      });
      if (more && visible && !document.hidden) {
        frame = requestAnimationFrame(tick);
      } else {
        last = 0;
      }
    };
    const go = () => {
      frame ||= requestAnimationFrame(tick);
    };

    wake.current = go;
    const resize = new ResizeObserver(go);
    resize.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        go();
      }
    });
    seen.observe(canvas);
    // Theme and palette switches change the ink.
    const theme = new MutationObserver(go);
    theme.observe(document.documentElement, {
      attributeFilter: ["class", "style"],
    });
    document.addEventListener("visibilitychange", go);
    reduced.addEventListener("change", go);
    go();
    return () => {
      cancelAnimationFrame(frame);
      wake.current = null;
      resize.disconnect();
      seen.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", go);
      reduced.removeEventListener("change", go);
    };
  }, []);

  return { ref, wake: useCallback(() => wake.current?.(), []) };
}

/** Run `measure` now and, at most once a frame, on scroll and resize. */
export function onViewportChange(measure: () => void) {
  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  measure();
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("scroll", schedule);
    removeEventListener("resize", schedule);
  };
}
