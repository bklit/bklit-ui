/**
 * Scatter entrance lab — config, presets and seeded datasets.
 *
 * The whole lab output is a pure function of `ScatterEntranceConfig`
 * (seed included), so a saved JSON replays exactly.
 */

/* -------------------------------------------------------------------------- */
/* Entrance types (modes)                                                     */
/* -------------------------------------------------------------------------- */

/** `current` renders the production `<Scatter>` for reference — no knobs. */
export type EntranceType =
  | "current"
  | "fade"
  | "pop"
  | "rise"
  | "grow"
  | "ripple"
  | "twinkle";

export type TunableType = Exclude<EntranceType, "current">;

/** Who goes first. */
export type EntranceOrder = "x" | "radial" | "y" | "random" | "together";

/**
 * How order (0 → 1) maps to delay (0 → spread).
 * - `even` — linear
 * - `burst` — ease-in: dots bunch at the start, the tail spreads out
 * - `build` — ease-out: sparse start, dots bunch towards the end
 * - `both` — ease-in-out
 */
export type StaggerShape = "even" | "burst" | "build" | "both";

export type EasingId =
  | "chart"
  | "out-quart"
  | "out-expo"
  | "out-cubic"
  | "in-out-cubic"
  | "out-back"
  | "linear"
  | "spring";

export type RadialOrigin = "center" | "left" | "bottom-left";

export interface EntranceSettings {
  order: EntranceOrder;
  /** Mix seeded randomness into the order — breaks up a mechanical sweep. */
  orderJitter: number;
  staggerShape: StaggerShape;
  radialOrigin: RadialOrigin;
  /** Window over which dots start, ms. Last dot starts at `spread`. */
  spread: number;
  /** Per-dot duration, ms. */
  duration: number;
  easing: EasingId;
  /** Spring bounce when `easing === "spring"`. */
  bounce: number;
  /** Opacity / blur finish in `duration * fadeRatio` (ease-out). */
  fadeRatio: number;
  opacityFrom: number;
  blur: number;
  scaleFrom: number;
  /** px; positive = starts below its final position. */
  offsetY: number;
  /** Start every dot on the x-axis and travel up to its value. */
  fromBaseline: boolean;
}

export const TYPE_LABELS: Record<EntranceType, string> = {
  current: "Shipped",
  fade: "Fade",
  pop: "Pop",
  rise: "Rise",
  grow: "Grow",
  ripple: "Ripple",
  twinkle: "Twinkle",
};

export const TYPE_NOTES: Record<EntranceType, string> = {
  current:
    "Production <Scatter> — the bloom harvested from the Fade defaults in presets.json.",
  fade: "Sweep with blur-fade, timed so the last dot lands before the hand-off.",
  pop: "Dots scale up from nothing on a springy curve, loosely left → right.",
  rise: "Short lift into place with a fast-settling fade.",
  grow: "Every dot launches from the x-axis up to its value.",
  ripple: "Radiates out from the middle of the plot.",
  twinkle: "Random order, soft blur — dots resolve like stars coming out.",
};

const BASE: EntranceSettings = {
  order: "x",
  orderJitter: 0.15,
  staggerShape: "even",
  radialOrigin: "center",
  spread: 900,
  duration: 600,
  easing: "out-quart",
  bounce: 0.25,
  fadeRatio: 1,
  opacityFrom: 0,
  blur: 3,
  scaleFrom: 1,
  offsetY: 0,
  fromBaseline: false,
};

/** Starting point for each type — its "sweet spot". */
export const TYPE_PRESETS: Record<TunableType, EntranceSettings> = {
  fade: { ...BASE },
  pop: {
    ...BASE,
    orderJitter: 0.35,
    spread: 800,
    duration: 520,
    easing: "spring",
    bounce: 0.35,
    fadeRatio: 0.4,
    blur: 0,
    scaleFrom: 0,
  },
  rise: {
    ...BASE,
    orderJitter: 0.2,
    duration: 700,
    easing: "out-expo",
    fadeRatio: 0.6,
    blur: 2,
    offsetY: 14,
  },
  grow: {
    ...BASE,
    orderJitter: 0,
    spread: 700,
    duration: 900,
    easing: "spring",
    bounce: 0.15,
    fadeRatio: 0.3,
    blur: 0,
    fromBaseline: true,
  },
  ripple: {
    ...BASE,
    order: "radial",
    orderJitter: 0.1,
    spread: 800,
    duration: 600,
    easing: "out-back",
    fadeRatio: 0.5,
    blur: 0,
    scaleFrom: 0.2,
  },
  twinkle: {
    ...BASE,
    order: "random",
    orderJitter: 0,
    spread: 1400,
    duration: 500,
    easing: "out-cubic",
    blur: 6,
    scaleFrom: 1.4,
  },
};

/* -------------------------------------------------------------------------- */
/* Easing                                                                     */
/* -------------------------------------------------------------------------- */

export const EASING_LABELS: Record<EasingId, string> = {
  chart: "Chart in-out",
  "out-quart": "Out quart",
  "out-expo": "Out expo",
  "out-cubic": "Out cubic",
  "in-out-cubic": "In-out cubic",
  "out-back": "Out back",
  linear: "Linear",
  spring: "Spring",
};

const BEZIERS: Record<Exclude<EasingId, "spring">, string> = {
  chart: "cubic-bezier(0.85, 0, 0.15, 1)",
  "out-quart": "cubic-bezier(0.25, 1, 0.5, 1)",
  "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
  "out-cubic": "cubic-bezier(0.33, 1, 0.68, 1)",
  "in-out-cubic": "cubic-bezier(0.65, 0, 0.35, 1)",
  "out-back": "cubic-bezier(0.34, 1.56, 0.64, 1)",
  linear: "linear",
};

/**
 * A damped spring sampled into CSS `linear()` — settles at t = 1, so the
 * per-dot duration stays the real duration.
 */
export function springLinear(bounce: number, samples = 48): string {
  const zeta = Math.max(0.05, 1 - Math.min(0.9, Math.max(0, bounce)));
  // Envelope reaches ~0.1% at t = 1.
  const omega = Math.log(1000) / zeta;
  const points: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    let x: number;
    if (zeta >= 0.999) {
      x = 1 - (1 + omega * t) * Math.exp(-omega * t);
    } else {
      const wd = omega * Math.sqrt(1 - zeta * zeta);
      x =
        1 -
        Math.exp(-zeta * omega * t) *
          (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
    }
    points.push(i === samples ? "1" : x.toFixed(4));
  }
  return `linear(${points.join(", ")})`;
}

export function easingCss(easing: EasingId, bounce: number): string {
  return easing === "spring" ? springLinear(bounce) : BEZIERS[easing];
}

export function staggerCurve(shape: StaggerShape, o: number): number {
  switch (shape) {
    case "burst":
      return o * o;
    case "build":
      return 1 - (1 - o) * (1 - o);
    case "both":
      return o < 0.5 ? 2 * o * o : 1 - (-2 * o + 2) ** 2 / 2;
    default:
      return o;
  }
}

/* -------------------------------------------------------------------------- */
/* Lab config                                                                 */
/* -------------------------------------------------------------------------- */

export type DatasetId =
  | "pair"
  | "trend"
  | "dense"
  | "strip"
  | "rings"
  | "clusters";

export type LabView = "single" | "grid";

export interface ScatterEntranceConfig {
  seed: number;
  type: EntranceType;
  dataset: DatasetId;
  view: LabView;
  types: Record<TunableType, EntranceSettings>;
}

export function clonePresets(
  presets: Record<TunableType, EntranceSettings> = TYPE_PRESETS
): Record<TunableType, EntranceSettings> {
  return Object.fromEntries(
    Object.entries(presets).map(([k, v]) => [k, { ...v }])
  ) as Record<TunableType, EntranceSettings>;
}

export const DEFAULT_CONFIG: ScatterEntranceConfig = {
  seed: 4127,
  type: "fade",
  dataset: "pair",
  view: "single",
  types: clonePresets(),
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
    if (isObject(value)) {
      out[key] = merge(value, next);
    } else if (typeof next === typeof value) {
      out[key] = next;
    }
  }
  return out as T;
}

export function sanitizeConfig(
  raw: unknown,
  base: ScatterEntranceConfig = DEFAULT_CONFIG
): ScatterEntranceConfig {
  const config = merge(base, raw);
  if (!(config.type in TYPE_LABELS)) {
    config.type = base.type;
  }
  if (!DATASETS.some((d) => d.id === config.dataset)) {
    config.dataset = base.dataset;
  }
  for (const key of Object.keys(TYPE_PRESETS) as TunableType[]) {
    const s = config.types[key];
    if (!(s.easing in EASING_LABELS)) {
      s.easing = TYPE_PRESETS[key].easing;
    }
  }
  return config;
}

export function sanitizePresets(
  raw: unknown
): Record<TunableType, EntranceSettings> {
  return merge(clonePresets(), raw);
}

/** Upper bound of the whole entrance, ms (last dot starts at `spread`). */
export function entranceTotal(s: EntranceSettings): number {
  return s.spread + s.duration;
}

/* -------------------------------------------------------------------------- */
/* Seeded data                                                                */
/* -------------------------------------------------------------------------- */

/** Deterministic LCG — same seed, same sequence. */
export function seededRandom(seed: number) {
  let state = Math.abs(Math.floor(seed)) % 4_294_967_296;
  const next = () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
  // Neighbouring seeds start correlated; burn a few steps.
  next();
  next();
  return next;
}

/** Deterministic hash → [0, 1) for one point (order jitter, random order). */
export function pointRandom(seed: number, series: number, index: number) {
  const v =
    Math.sin(seed * 12.9898 + series * 78.233 + index * 37.719) * 43_758.5453;
  return v - Math.floor(v);
}

export interface DatasetSeries {
  key: string;
  radius: number;
  strokeWidth?: number;
}

export interface Dataset {
  id: DatasetId;
  label: string;
  data: Record<string, unknown>[];
  series: DatasetSeries[];
  jitter?: { x: number };
}

const DAY = 86_400_000;
const START = Date.UTC(2026, 0, 1);

function gauss(random: () => number) {
  return (random() + random() + random() - 1.5) / 1.5;
}

export const DATASETS: { id: DatasetId; label: string }[] = [
  { id: "pair", label: "Pair · 24" },
  { id: "trend", label: "Trend · 120" },
  { id: "dense", label: "Dense · 600" },
  { id: "strip", label: "Strip (jitter)" },
  { id: "rings", label: "Rings · 30" },
  { id: "clusters", label: "Clusters · 3×80" },
];

export function generateDataset(id: DatasetId, seed: number): Dataset {
  const random = seededRandom(seed * 13 + id.length * 101);
  const label = DATASETS.find((d) => d.id === id)?.label ?? id;
  switch (id) {
    case "pair":
      return {
        id,
        label,
        series: [
          { key: "sessions", radius: 5 },
          { key: "conversions", radius: 5 },
        ],
        data: Array.from({ length: 24 }, (_, i) => ({
          date: new Date(2024, i, 1),
          sessions: Math.round(
            140 + Math.sin(i / 3 + random()) * 90 + random() * 40
          ),
          conversions: Math.round(
            70 + Math.cos(i / 2.5 + random()) * 55 + random() * 35
          ),
        })),
      };
    case "trend": {
      let level = 100;
      return {
        id,
        label,
        series: [{ key: "value", radius: 4 }],
        data: Array.from({ length: 120 }, (_, i) => {
          level += 0.6 + gauss(random) * 4;
          return {
            date: new Date(START + i * DAY),
            value: Math.round(level + gauss(random) * 18),
          };
        }),
      };
    }
    case "dense":
      return {
        id,
        label,
        series: [
          { key: "a", radius: 2.5 },
          { key: "b", radius: 2.5 },
        ],
        data: Array.from({ length: 300 }, (_, i) => ({
          date: new Date(START + i * DAY),
          a: Math.round(400 + Math.sin(i / 30) * 120 + gauss(random) * 70),
          b: Math.round(260 + Math.cos(i / 45) * 90 + gauss(random) * 60),
        })),
      };
    case "strip": {
      const rows: Record<string, unknown>[] = [];
      for (let m = 0; m < 12; m++) {
        for (let k = 0; k < 28; k++) {
          rows.push({
            date: new Date(2025, m, 1),
            fast: Math.round(300 + m * 25 + gauss(random) * 160),
            human: Math.round(520 - m * 12 + gauss(random) * 200),
          });
        }
      }
      return {
        id,
        label,
        jitter: { x: 0.6 },
        series: [
          { key: "fast", radius: 3 },
          { key: "human", radius: 3 },
        ],
        data: rows,
      };
    }
    case "rings":
      return {
        id,
        label,
        series: [{ key: "value", radius: 4, strokeWidth: 2 }],
        data: Array.from({ length: 30 }, (_, i) => ({
          date: new Date(START + i * 7 * DAY),
          value: Math.round(50 + Math.sin(i / 4) * 20 + random() * 25),
        })),
      };
    default: {
      const levels = [180, 420, 640];
      const rows = Array.from({ length: 80 }, () => {
        const row: Record<string, unknown> = {
          date: new Date(START + Math.floor(random() * 180) * DAY),
        };
        levels.forEach((level, s) => {
          row[`c${s}`] = Math.round(level + gauss(random) * 70);
        });
        return row;
      }).sort(
        (a, b) => (a.date as Date).getTime() - (b.date as Date).getTime()
      );
      return {
        id,
        label,
        series: levels.map((_, s) => ({ key: `c${s}`, radius: 3.5 })),
        data: rows,
      };
    }
  }
}
