"use client";

import { useEffect, useRef } from "react";
import { seededRandom } from "@/components/og/og-shot-config";

/**
 * Vignette and light spill for the OG "product shot", painted per pixel on
 * canvases with dithered alpha. CSS radial gradients over a near-black card
 * quantise to visible rings; adding sub-LSB noise before rounding spreads each
 * step into grain the eye reads as a smooth falloff.
 */

/** Vignette shape, as the CSS it replaces: ellipse 75% × 85%, 30% → 100%. */
const VIGNETTE_RX = 0.75;
const VIGNETTE_RY = 0.85;
const VIGNETTE_START = 0.3;

/** `--sidebar` as RGB (any CSS colour syntax, via a 1px canvas). */
function resolveRgb(node: Element, variable: string): [number, number, number] {
  const value = getComputedStyle(node).getPropertyValue(variable).trim();
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!(ctx && value)) {
    return [0, 0, 0];
  }
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function paint(
  canvas: HTMLCanvasElement,
  scale: number,
  alphaAt: (x: number, y: number) => number,
  rgb: [number, number, number],
  seed: number
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const rand = seededRandom(seed);
  for (let py = 0; py < h; py++) {
    const y = (py + 0.5) / scale;
    for (let px = 0; px < w; px++) {
      const a = alphaAt((px + 0.5) / scale, y);
      const i = (py * w + px) * 4;
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      // Dither: rounding with uniform noise keeps the mean exact.
      data[i + 3] = a <= 0 ? 0 : Math.min(255, Math.floor(a * 255 + rand()));
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** One full-card canvas, repainted when `deps` change. */
function DitheredLayer({
  width,
  height,
  seed,
  blend,
  rgbFrom,
  alphaAt,
  deps,
}: {
  width: number;
  height: number;
  seed: number;
  blend?: "screen";
  /** A CSS colour variable, or a fixed RGB. */
  rgbFrom: string | [number, number, number];
  alphaAt: (x: number, y: number) => number;
  deps: readonly unknown[];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) {
      return;
    }
    const scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const rgb =
      typeof rgbFrom === "string" ? resolveRgb(canvas, rgbFrom) : rgbFrom;
    paint(canvas, scale, alphaAt, rgb, seed);
  }, [width, height, seed, ...deps]);
  return (
    <canvas
      aria-hidden
      className={
        blend === "screen"
          ? "pointer-events-none absolute inset-0 mix-blend-screen"
          : "pointer-events-none absolute inset-0"
      }
      ref={ref}
      style={{ width, height }}
    />
  );
}

/** Darkens toward `--sidebar` around the camera point. */
export function OgVignette({
  width,
  height,
  seed,
  centerX,
  centerY,
  strength,
}: {
  width: number;
  height: number;
  seed: number;
  centerX: number;
  centerY: number;
  strength: number;
}) {
  if (strength <= 0) {
    return null;
  }
  const rx = width * VIGNETTE_RX;
  const ry = height * VIGNETTE_RY;
  return (
    <DitheredLayer
      alphaAt={(x, y) => {
        const d = Math.hypot((x - centerX) / rx, (y - centerY) / ry);
        const t = (d - VIGNETTE_START) / (1 - VIGNETTE_START);
        return strength * Math.min(1, Math.max(0, t));
      }}
      deps={[centerX, centerY, strength]}
      height={height}
      rgbFrom="--sidebar"
      seed={seed + 101}
      width={width}
    />
  );
}

/** Soft white spill, screen-blended. */
export function OgLight({
  width,
  height,
  seed,
  x,
  y,
  size,
  intensity,
}: {
  width: number;
  height: number;
  seed: number;
  /** 0–1 of the card. */
  x: number;
  y: number;
  /** Radius, % of the distance to the farthest corner (CSS `circle`). */
  size: number;
  intensity: number;
}) {
  if (intensity <= 0) {
    return null;
  }
  const lx = x * width;
  const ly = y * height;
  const corner = Math.max(
    Math.hypot(lx, ly),
    Math.hypot(width - lx, ly),
    Math.hypot(lx, height - ly),
    Math.hypot(width - lx, height - ly)
  );
  const radius = (size / 100) * corner;
  return (
    <DitheredLayer
      alphaAt={(px, py) =>
        intensity * Math.max(0, 1 - Math.hypot(px - lx, py - ly) / radius)
      }
      blend="screen"
      deps={[lx, ly, radius, intensity]}
      height={height}
      rgbFrom={[255, 255, 255]}
      seed={seed + 211}
      width={width}
    />
  );
}
