import type { EffectSettings } from "./effect-params";
import type { RGB, ShaderRevealEffect } from "./shader-reveal-gl";

/** Props every shader reveal variant shares — the look of the light. */
export interface ShaderLightProps {
  /** Named palette, `"series"` to derive from the chart's first colour, or four colours. */
  palette?:
    | ShaderRevealPaletteName
    | "series"
    | [string, string, string, string];
  /** Overall brightness. Default 1. */
  intensity?: number;
  /** Width of the leading wavefront, px. Default 28. */
  band?: number;
  /** Afterglow length behind the front, px (heat driver: ~px / 400 s). Default 160. */
  trail?: number;
  /** How far the front bends with noise, px. Default 36. */
  wobble?: number;
  /** Iridescent wash through filled shapes. Default 0.5. */
  wash?: number;
  /** Afterglow fade once the reveal lands, ms. Default 700. */
  linger?: number;
  /** Compositing: `plus-lighter` for dark surfaces, `normal` for light. */
  blend?: "plus-lighter" | "normal" | "screen";
  /** Canvas overhang, px — room for glow to spill. Default 24. */
  bleed?: number;
  /** Look of the reveal. Default `"aurora"`. */
  effect?: ShaderRevealEffect;
  /** Settings for the chosen effect, e.g. `{ bolts: 6, lead: 160 }` for electric. */
  fx?: EffectSettings;
  /** Halftone dot cell size, px. 0 = off. Default 0. */
  halftone?: number;
  /** Wake the effect around the pointer. Default true. */
  hover?: boolean;
  /** Size of the pointer's pool of light, px. Default 90. */
  hoverRadius?: number;
  /**
   * Inside a `<ShaderStage>` on browsers with html-in-canvas: bend the
   * chart's own pixels as well as lighting them. Default true.
   */
  capture?: boolean;
  /** How hard capture mode bends the chart's pixels, 0–2. Default 1. */
  distort?: number;
}

export const LIGHT_DEFAULTS = {
  palette: "siri",
  intensity: 1,
  band: 28,
  trail: 160,
  wobble: 36,
  wash: 0.5,
  linger: 700,
  blend: "plus-lighter",
  bleed: 24,
  effect: "aurora",
  halftone: 0,
  hover: true,
  hoverRadius: 90,
  capture: true,
  distort: 1,
} as const;

export const SHADER_REVEAL_PALETTES = {
  siri: ["#2f7bff", "#b14cff", "#ff4f9a", "#ff9a3c"],
  aurora: ["#22d3ee", "#34d399", "#a78bfa", "#60a5fa"],
  ember: ["#f97316", "#f43f5e", "#facc15", "#fb7185"],
} as const satisfies Record<string, readonly [string, string, string, string]>;

export type ShaderRevealPaletteName = keyof typeof SHADER_REVEAL_PALETTES;

export const MAX_DPR = 2;

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

export function currentDpr() {
  return typeof window === "undefined"
    ? 1
    : Math.min(window.devicePixelRatio || 1, MAX_DPR);
}

function parseColor(color: string, probe: CanvasRenderingContext2D): RGB {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

const FALLBACK: [RGB, RGB, RGB, RGB] = [
  [0.2, 0.5, 1],
  [0.7, 0.3, 1],
  [1, 0.3, 0.6],
  [1, 0.6, 0.25],
];

export function resolvePalette(
  palette: NonNullable<ShaderLightProps["palette"]>,
  seriesColor: string | undefined,
  host: Element | null
): [RGB, RGB, RGB, RGB] {
  if (typeof document === "undefined") {
    return FALLBACK;
  }
  const probe = document.createElement("canvas").getContext("2d", {
    willReadFrequently: true,
  });
  if (!probe) {
    return FALLBACK;
  }
  if (palette === "series") {
    // Resolve CSS vars through the DOM, then let canvas normalise the colour.
    let css = seriesColor ?? "currentColor";
    if (host && css.includes("var(")) {
      const el = document.createElement("span");
      el.style.color = css;
      host.appendChild(el);
      css = getComputedStyle(el).color;
      el.remove();
    }
    const base = parseColor(css, probe);
    const mixWhite = (c: RGB, t: number): RGB => [
      c[0] + (1 - c[0]) * t,
      c[1] + (1 - c[1]) * t,
      c[2] + (1 - c[2]) * t,
    ];
    return [base, mixWhite(base, 0.55), base, mixWhite(base, 0.25)];
  }
  const stops =
    typeof palette === "string" ? SHADER_REVEAL_PALETTES[palette] : palette;
  return stops.map((c) => parseColor(c, probe)) as [RGB, RGB, RGB, RGB];
}
