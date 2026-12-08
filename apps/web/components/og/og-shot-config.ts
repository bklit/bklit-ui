/**
 * Config for the "product shot" OG style: the page's real chart on a plane
 * tilted back *and* twisted (axonometric), shot with a shallow focus band,
 * greyscale except the featured chart, grain and a soft light spill.
 *
 * The render (`og-shot.tsx`) is a pure function of this object, seed
 * included. Tuned in `/lab/og`; the pick lives in `og-shot.config.json`.
 */

export type OgShotMode = "floor" | "window";
export type OgShotFormat = "wide" | "square";

export interface OgShotConfig {
  seed: number;
  mode: OgShotMode;
  format: OgShotFormat;
  // Camera
  rotateX: number;
  rotateZ: number;
  perspective: number;
  zoom: number;
  anchorX: number;
  anchorY: number;
  sway: number;
  lift: number;
  // Layout
  tiles: number;
  tileWidth: number;
  gap: number;
  compactPadding: number;
  widePadding: number;
  // Focus (tilt-shift)
  focusAngle: number;
  focusCenter: number;
  focusWidth: number;
  focusFalloff: number;
  blur: number;
  // Tone
  featuredSaturation: number;
  neighbourSaturation: number;
  neighbourBrightness: number;
  // Light + grain
  lightX: number;
  lightY: number;
  lightSize: number;
  lightIntensity: number;
  vignette: number;
  grain: number;
  grainScale: number;
  // Headline (cards whose subject has one: changelog, home, default)
  headlineSize: number;
  headlineWidth: number;
  headlineScrim: number;
  /** Changelog cover size inside its tile (covers carry wide margins). */
  illustrationScale: number;
  /**
   * Home / default tiles, in order (first = featured): `SITE_CHART_OPTIONS`
   * ids. Empty shows every option.
   */
  charts: string[];
  // Chrome
  wordmark: boolean;
  pathLabel: boolean;
  headline: boolean;
}

export interface OgShotKnob {
  key: keyof OgShotConfig;
  label: string;
  group: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
}

/** Every continuous taste decision, with bounds that never break the render. */
export const OG_SHOT_KNOBS: readonly OgShotKnob[] = [
  {
    key: "rotateX",
    label: "Tilt back",
    group: "Camera",
    min: 20,
    max: 68,
    step: 1,
    unit: "°",
  },
  {
    key: "rotateZ",
    label: "Twist",
    group: "Camera",
    min: -55,
    max: 55,
    step: 1,
    unit: "°",
  },
  {
    key: "perspective",
    label: "Lens (perspective)",
    group: "Camera",
    min: 500,
    max: 3000,
    step: 50,
    unit: "px",
  },
  {
    key: "zoom",
    label: "Zoom",
    group: "Camera",
    min: 0.5,
    max: 1.8,
    step: 0.01,
    unit: "×",
  },
  {
    key: "anchorX",
    label: "Subject x",
    group: "Camera",
    min: 0.1,
    max: 0.9,
    step: 0.01,
  },
  {
    key: "anchorY",
    label: "Subject y",
    group: "Camera",
    min: 0.15,
    max: 0.95,
    step: 0.01,
  },
  {
    key: "sway",
    label: "Seed sway",
    group: "Camera",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: "lift",
    label: "Featured lift",
    group: "Camera",
    min: 0,
    max: 120,
    step: 1,
    unit: "px",
  },
  {
    key: "tiles",
    label: "Neighbours",
    group: "Layout",
    min: 0,
    max: 48,
    step: 1,
  },
  {
    key: "tileWidth",
    label: "Tile width",
    group: "Layout",
    min: 200,
    max: 760,
    step: 10,
    unit: "px",
  },
  {
    key: "gap",
    label: "Gap",
    group: "Layout",
    min: 8,
    max: 80,
    step: 1,
    unit: "px",
  },
  {
    key: "compactPadding",
    label: "Compact padding (pie, ring…)",
    group: "Layout",
    min: 0.04,
    max: 0.35,
    step: 0.01,
  },
  {
    key: "widePadding",
    label: "Wide padding (gantt, sankey…)",
    group: "Layout",
    min: 0.02,
    max: 0.25,
    step: 0.01,
  },
  {
    key: "focusAngle",
    label: "Focus angle",
    group: "Focus",
    min: -90,
    max: 90,
    step: 1,
    unit: "°",
  },
  {
    key: "focusCenter",
    label: "Focus centre",
    group: "Focus",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: "focusWidth",
    label: "Focus band",
    group: "Focus",
    min: 0.05,
    max: 0.9,
    step: 0.01,
  },
  {
    key: "focusFalloff",
    label: "Falloff",
    group: "Focus",
    min: 0.05,
    max: 0.8,
    step: 0.01,
  },
  {
    key: "blur",
    label: "Max blur",
    group: "Focus",
    min: 0,
    max: 24,
    step: 0.5,
    unit: "px",
  },
  {
    key: "featuredSaturation",
    label: "Featured colour",
    group: "Tone",
    min: 0,
    max: 1.6,
    step: 0.01,
  },
  {
    key: "neighbourSaturation",
    label: "Neighbour colour",
    group: "Tone",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: "neighbourBrightness",
    label: "Neighbour brightness",
    group: "Tone",
    min: 0.2,
    max: 1.2,
    step: 0.01,
  },
  {
    key: "lightX",
    label: "Light x",
    group: "Light + grain",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: "lightY",
    label: "Light y",
    group: "Light + grain",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: "lightSize",
    label: "Light size",
    group: "Light + grain",
    min: 10,
    max: 120,
    step: 1,
    unit: "%",
  },
  {
    key: "lightIntensity",
    label: "Light",
    group: "Light + grain",
    min: 0,
    max: 0.4,
    step: 0.005,
  },
  {
    key: "vignette",
    label: "Vignette",
    group: "Light + grain",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: "grain",
    label: "Grain",
    group: "Light + grain",
    min: 0,
    max: 0.5,
    step: 0.005,
  },
  {
    key: "grainScale",
    label: "Grain size",
    group: "Light + grain",
    min: 0.4,
    max: 2.5,
    step: 0.05,
  },
  {
    key: "headlineSize",
    label: "Title size",
    group: "Headline",
    min: 36,
    max: 110,
    step: 1,
    unit: "px",
  },
  {
    key: "headlineWidth",
    label: "Title width",
    group: "Headline",
    min: 0.4,
    max: 0.95,
    step: 0.01,
  },
  {
    key: "headlineScrim",
    label: "Scrim",
    group: "Headline",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: "illustrationScale",
    label: "Illustration scale (changelog)",
    group: "Headline",
    min: 0.6,
    max: 1.8,
    step: 0.01,
  },
];

export const OG_SHOT_DEFAULT: OgShotConfig = {
  seed: 1,
  mode: "window",
  format: "wide",
  rotateX: 52,
  rotateZ: -34,
  perspective: 1400,
  zoom: 0.95,
  anchorX: 0.56,
  anchorY: 0.52,
  sway: 0.3,
  lift: 24,
  tiles: 8,
  tileWidth: 520,
  gap: 28,
  compactPadding: 0.14,
  widePadding: 0.07,
  focusAngle: -34,
  focusCenter: 0.5,
  focusWidth: 0.28,
  focusFalloff: 0.35,
  blur: 7,
  featuredSaturation: 1,
  neighbourSaturation: 0,
  neighbourBrightness: 0.7,
  lightX: 0.3,
  lightY: 0.15,
  lightSize: 70,
  lightIntensity: 0.07,
  vignette: 0.55,
  grain: 0.12,
  grainScale: 1,
  headlineSize: 64,
  headlineWidth: 0.7,
  headlineScrim: 0.85,
  illustrationScale: 1,
  charts: [],
  wordmark: true,
  pathLabel: true,
  headline: true,
};

/** Coerce anything (saved JSON, a hand-edited file) into a valid config. */
export function sanitizeOgShot(input: unknown): OgShotConfig {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const out: OgShotConfig = { ...OG_SHOT_DEFAULT };
  for (const knob of OG_SHOT_KNOBS) {
    const value = raw[knob.key];
    if (typeof value === "number" && Number.isFinite(value)) {
      (out as unknown as Record<string, number>)[knob.key] = Math.min(
        knob.max,
        Math.max(knob.min, value)
      );
    }
  }
  if (typeof raw.seed === "number" && Number.isFinite(raw.seed)) {
    out.seed = Math.floor(Math.abs(raw.seed)) % 1_000_000_000;
  }
  if (raw.mode === "floor" || raw.mode === "window") {
    out.mode = raw.mode;
  }
  if (raw.format === "wide" || raw.format === "square") {
    out.format = raw.format;
  }
  if (typeof raw.wordmark === "boolean") {
    out.wordmark = raw.wordmark;
  }
  if (typeof raw.pathLabel === "boolean") {
    out.pathLabel = raw.pathLabel;
  }
  if (typeof raw.headline === "boolean") {
    out.headline = raw.headline;
  }
  if (Array.isArray(raw.charts)) {
    out.charts = raw.charts
      .filter((id): id is string => typeof id === "string")
      .slice(0, 64);
  }
  return out;
}

/**
 * Seeded PRNG (Park–Miller minimal standard): the only source of randomness
 * in the render path. Plain arithmetic, exact in doubles.
 */
export function seededRandom(seed: number): () => number {
  let state = (Math.floor(Math.abs(seed)) % 2_147_483_646) + 1;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000);
}
