"use client";

import { type RefObject, useCallback, useRef } from "react";
import type { BenchRow } from "../types";

/** The same palette in every adapter. */
export const SERIES_COLORS = [
  "var(--chart-line-primary)",
  "var(--chart-line-secondary)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

const FALLBACK_COLORS = ["#60a5fa", "#a78bfa", "#34d399", "#fbbf24", "#f87171"];

export function seriesKeys(seriesCount: number): `s${number}`[] {
  return Array.from(
    { length: seriesCount },
    (_, index) => `s${index}` as `s${number}`
  );
}

export function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length] as string;
}

const dateTickFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
});

/** "Jan 20": the x tick format every adapter uses. */
export function formatDateTick(value: number | Date): string {
  return dateTickFormat.format(value);
}

const resolved = new Map<string, string>();

/**
 * Canvas libraries can't read CSS variables, so resolve the palette (and the
 * grid/text colors) to computed values. Cached per theme (the root class), so
 * runs don't pay for a style recalc on every render.
 */
export function resolveCssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") {
    return fallback;
  }
  const cacheKey = `${document.documentElement.className}|${name}`;
  let value = resolved.get(cacheKey);
  if (value === undefined) {
    value = readCssVar(name, fallback);
    resolved.set(cacheKey, value);
  }
  return value;
}

let colorContext: CanvasRenderingContext2D | null | undefined;

/**
 * Reads a color token as plain `rgb()`/`rgba()`: canvas and several chart
 * libraries (d3-color, tinycolor, Highcharts) can't parse `oklch()` or
 * `var()`. Painting one pixel and reading it back works for any CSS color.
 */
function readCssVar(name: string, fallback: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${name}, ${fallback})`;
  document.body.append(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  colorContext ??= document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!(colorContext && computed)) {
    return computed || fallback;
  }
  colorContext.clearRect(0, 0, 1, 1);
  colorContext.fillStyle = computed;
  colorContext.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = colorContext.getImageData(0, 0, 1, 1).data;
  return a === 255
    ? `rgb(${r}, ${g}, ${b})`
    : `rgba(${r}, ${g}, ${b}, ${((a ?? 0) / 255).toFixed(3)})`;
}

export function resolvedSeriesColor(index: number): string {
  const token = seriesColor(index).slice(4, -1);
  return resolveCssVar(
    token,
    FALLBACK_COLORS[index % FALLBACK_COLORS.length] as string
  );
}

/** Epoch-ms x with one series' values, as [x, y] pairs. */
export function xyPairs(
  data: BenchRow[],
  key: `s${number}`
): [number, number][] {
  return data.map((row) => [row.t, row[key] as number]);
}

/**
 * Canvas charts leave no DOM to inspect, so the runner can't see when they
 * draw. Each canvas adapter calls the returned function from its library's
 * own "frame drawn" hook (ECharts `rendered`, a Chart.js `afterDraw` plugin),
 * which bumps a counter attribute on a wrapper element. The runner treats
 * that attribute as the chart's "marks are drawn" signal, and its
 * MutationObserver sees every draw, so multi-frame draws and animations are
 * followed the same way as SVG DOM changes. Cost: one setAttribute per frame.
 */
export function useDrawSignal<T extends HTMLElement>(): [
  RefObject<T | null>,
  () => void,
] {
  const ref = useRef<T>(null);
  const frames = useRef(0);
  const signal = useCallback(() => {
    frames.current += 1;
    ref.current?.setAttribute("data-bench-drawn", String(frames.current));
  }, []);
  return [ref, signal];
}

const RGB_PATTERN = /^rgba?\((\d+), (\d+), (\d+)/;

/** A resolved `rgb()` color at `alpha` opacity, for canvas fills. */
export function withAlpha(color: string, alpha: number): string {
  const match = RGB_PATTERN.exec(color);
  return match
    ? `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
    : color;
}
