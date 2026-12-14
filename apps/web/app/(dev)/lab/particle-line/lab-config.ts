import { EFFECTS, type EffectPreset, type ParticleLineEffect } from "./effects";
import type { MorphMode, MorphSettings } from "./lab-particle-line";

/** Four colours cycled left → right along the line and its particles. */
export const PALETTES = {
  gold: ["#c8891a", "#ffd45e", "#f2a91f", "#ffe9a3"],
  ice: ["#2b7fff", "#5cc8ff", "#3aa0ff", "#c8f0ff"],
  rose: ["#ff3d7f", "#ff8fb8", "#ff5c9a", "#ffd6e6"],
  teal: ["#13b5a6", "#6fe3d3", "#2fc9b8", "#c9fff6"],
  violet: ["#7c4dff", "#b39dff", "#9575ff", "#e3d9ff"],
  ember: ["#ff4d1a", "#ff9a3d", "#ffcf6b", "#fff1c9"],
  aurora: ["#22d3a6", "#3aa0ff", "#9575ff", "#ff8fb8"],
  silver: ["#7d8594", "#b4bcc9", "#8d95a3", "#d5dbe4"],
} as const;
export type PaletteName = keyof typeof PALETTES;

export type DataShape = "trend" | "seasonal" | "spiky" | "steps";

export interface DataConfig {
  shape: DataShape;
  points: number;
  /** 0 = smooth, 1 = noisy. */
  volatility: number;
  /** Each new dataset lands on a different order of magnitude (big y-domain change). */
  jumpRange: boolean;
}

export interface RevealConfig extends EffectPreset {
  effect: ParticleLineEffect;
  duration: number;
  density: number;
  spread: number;
  trail: number;
}

export interface MorphConfig extends MorphSettings {
  enabled: boolean;
}

export interface ParticleLabConfig {
  seed: number;
  palette: PaletteName;
  strokeWidth: number;
  glow: { opacity: number; blur: number; width: number };
  /** Y-axis tween while the line transitions, ms. */
  yTween: number;
  showAxes: boolean;
  data: DataConfig;
  reveal: RevealConfig;
  morph: MorphConfig;
}

const REVEAL_BASE = {
  duration: 1100,
  density: 7,
  spread: 150,
  trail: 90,
};

export function revealPreset(effect: ParticleLineEffect): RevealConfig {
  const fx = EFFECTS[effect];
  return {
    effect,
    ...REVEAL_BASE,
    ...fx,
    life: [...fx.life],
    speed: [...fx.speed],
    size: [...fx.size],
  };
}

/** Starting knob values per transition mode — each mode's "sweet spot". */
export const MORPH_PRESETS: Record<MorphMode, MorphSettings> = {
  shatter: {
    mode: "shatter",
    order: "center",
    duration: 1500,
    stagger: 0.3,
    force: 70,
    chaos: 0.35,
    turbulence: 6,
    gravity: 0,
    wind: 0,
    burst: 0.35,
    landing: 1.4,
    density: 5,
    size: [1.2, 3.4],
    heat: 0.9,
    twinkle: 0.3,
    lineFade: 0.18,
  },
  dissolve: {
    mode: "dissolve",
    order: "ltr",
    duration: 2000,
    stagger: 0.8,
    force: 80,
    chaos: 0.45,
    turbulence: 14,
    gravity: -20,
    wind: 40,
    burst: 0.9,
    landing: 1.2,
    density: 6,
    size: [1, 3],
    heat: 0.5,
    twinkle: 0.6,
    lineFade: 0.25,
  },
  flow: {
    mode: "flow",
    order: "ltr",
    duration: 1200,
    stagger: 0.35,
    force: 30,
    chaos: 0.5,
    turbulence: 4,
    gravity: 0,
    wind: 0,
    burst: 1,
    landing: 1,
    density: 5,
    size: [1, 2.8],
    heat: 0.35,
    twinkle: 0.2,
    lineFade: 0.3,
  },
  vortex: {
    mode: "vortex",
    order: "center",
    duration: 1800,
    stagger: 0.1,
    force: 160,
    chaos: 0.3,
    turbulence: 5,
    gravity: 0,
    wind: 0,
    burst: 0.7,
    landing: 1.3,
    density: 5,
    size: [1.2, 3.2],
    heat: 0.8,
    twinkle: 0.35,
    lineFade: 0.2,
  },
};

export const DEFAULT_CONFIG: ParticleLabConfig = {
  seed: 73_313,
  palette: "gold",
  strokeWidth: 2.5,
  glow: { opacity: 0.6, blur: 3.5, width: 1.5 },
  yTween: 900,
  showAxes: true,
  data: { shape: "trend", points: 40, volatility: 0.45, jumpRange: false },
  reveal: revealPreset("assemble"),
  morph: { enabled: true, ...MORPH_PRESETS.shatter },
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Overlay `raw` on `base`, keeping only keys (and value types) `base` knows. */
function merge<T>(base: T, raw: unknown): T {
  if (!(isObject(raw) && isObject(base))) {
    return base;
  }
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(base)) {
    const next = raw[key];
    if (next === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      if (
        Array.isArray(next) &&
        next.length === value.length &&
        next.every((n) => typeof n === typeof value[0])
      ) {
        out[key] = next;
      }
    } else if (isObject(value)) {
      out[key] = merge(value, next);
    } else if (typeof next === typeof value) {
      out[key] = next;
    }
  }
  return out as T;
}

export function sanitizeConfig(raw: unknown): ParticleLabConfig {
  const config = merge(DEFAULT_CONFIG, raw);
  if (!(config.palette in PALETTES)) {
    config.palette = DEFAULT_CONFIG.palette;
  }
  if (!(config.reveal.effect in EFFECTS)) {
    config.reveal = DEFAULT_CONFIG.reveal;
  }
  if (!(config.morph.mode in MORPH_PRESETS)) {
    config.morph = DEFAULT_CONFIG.morph;
  }
  return config;
}

/* -------------------------------------------------------------------------- */
/* Seeded data                                                                */
/* -------------------------------------------------------------------------- */

/** Deterministic LCG — same seed, same sequence. */
export function seededRandom(seed: number) {
  let state = Math.abs(Math.floor(seed)) % 4_294_967_296;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

export interface LabDatum {
  date: Date;
  value: number;
}

const DAY_MS = 86_400_000;
const START = Date.UTC(2026, 0, 1);

/** One dataset per seed: same seed, same line — so a saved config replays exactly. */
export function generateData(seed: number, data: DataConfig): LabDatum[] {
  const random = seededRandom(seed * 7919 + 17);
  random();
  const scale = data.jumpRange ? 10 ** (1 + Math.floor(random() * 4)) : 1000;
  const n = Math.max(4, Math.round(data.points));
  const vol = data.volatility;
  const drift = (random() - 0.4) * 0.05;
  const period = 5 + random() * 12;
  const phase = random() * Math.PI * 2;
  let level = 0.5 + random() * 0.5;
  let step = level;
  const out: LabDatum[] = [];
  for (let i = 0; i < n; i++) {
    const noise = (random() - 0.5) * vol;
    let v: number;
    switch (data.shape) {
      case "seasonal":
        v =
          1 +
          Math.sin((i / period) * Math.PI * 2 + phase) * 0.35 +
          noise * 0.5 +
          i * drift * 0.3;
        break;
      case "spiky":
        v = 0.6 + noise * 0.25 + (random() < 0.12 ? 0.4 + random() * 0.8 : 0);
        break;
      case "steps":
        if (random() < 0.15) {
          step = Math.max(0.2, step + (random() - 0.45) * 0.8);
        }
        v = step + noise * 0.08;
        break;
      default:
        level = Math.max(0.15, level + drift + noise * 0.25);
        v = level;
    }
    out.push({
      date: new Date(START + i * DAY_MS),
      value: Math.max(0, Math.round(v * scale * 100) / 100),
    });
  }
  return out;
}
