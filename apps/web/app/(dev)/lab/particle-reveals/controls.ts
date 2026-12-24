import type {
  ParticleRevealKind,
  ParticleRevealSettings,
} from "@bklitui/ui/charts";

/** Every knob in the panel, and the limits `save/route.ts` clamps to. No React: the route imports it. */

export const KINDS: readonly { value: ParticleRevealKind; label: string }[] = [
  { value: "ring", label: "Ring" },
  { value: "pie", label: "Pie" },
  { value: "radial", label: "Radial" },
  { value: "funnel", label: "Funnel" },
];

export const GROUPS = [
  { id: "amount", label: "Amount" },
  { id: "timing", label: "Timing" },
  { id: "motion", label: "Motion" },
  { id: "look", label: "Look" },
] as const;

type Unit = "px" | "ms" | "%" | "×" | "rad" | "";

interface BaseControl {
  group: (typeof GROUPS)[number]["id"];
  label: string;
  hint: string;
}

interface Limits {
  min: number;
  max: number;
  step: number;
  unit: Unit;
}

export interface NumberControl extends BaseControl, Limits {
  type: "number";
}

export interface RangeControl extends BaseControl, Limits {
  type: "range";
}

export interface ColorsControl extends BaseControl {
  type: "colors";
}

type ControlFor<Value> = [Value] extends [number]
  ? NumberControl
  : [Value] extends [readonly [number, number]]
    ? RangeControl
    : ColorsControl;

/**
 * One control per setting, in the order the preset files list them. A new key
 * on `ParticleRevealSettings` is a type error here until it gets a control.
 */
export const CONTROLS: {
  [Key in keyof ParticleRevealSettings]-?: ControlFor<
    ParticleRevealSettings[Key]
  >;
} = {
  density: {
    type: "number",
    group: "amount",
    label: "Density",
    hint: "Particles per px² of the mark.",
    min: 0.05,
    max: 4,
    step: 0.05,
    unit: "",
  },
  maxParticles: {
    type: "number",
    group: "amount",
    label: "Max particles",
    hint: "Cap per chart, spread evenly over its marks.",
    min: 500,
    max: 40_000,
    step: 500,
    unit: "",
  },
  leadIn: {
    type: "number",
    group: "timing",
    label: "Lead-in",
    hint: "Particles gather this long before the chart starts to draw.",
    min: 0,
    max: 1500,
    step: 10,
    unit: "ms",
  },
  flight: {
    type: "range",
    group: "timing",
    label: "Flight",
    hint: "Shortest and longest time a particle is in the air.",
    min: 50,
    max: 4000,
    step: 10,
    unit: "ms",
  },
  life: {
    type: "range",
    group: "timing",
    label: "Life",
    hint: "How long particles sparkle on the mark after landing.",
    min: 0,
    max: 3000,
    step: 10,
    unit: "ms",
  },
  spread: {
    type: "number",
    group: "motion",
    label: "Spread",
    hint: "How far out particles start.",
    min: 0,
    max: 400,
    step: 1,
    unit: "px",
  },
  swirl: {
    type: "number",
    group: "motion",
    label: "Swirl",
    hint: "How far they circle with the sweep (negative: against it), or curl on a funnel.",
    min: -6,
    max: 6,
    step: 0.05,
    unit: "rad",
  },
  turbulence: {
    type: "number",
    group: "motion",
    label: "Turbulence",
    hint: "Wobble while in the air.",
    min: 0,
    max: 40,
    step: 0.5,
    unit: "px",
  },
  landing: {
    type: "number",
    group: "motion",
    label: "Landing",
    hint: "1 is constant speed. Higher rushes in, then eases down.",
    min: 1,
    max: 6,
    step: 0.1,
    unit: "",
  },
  size: {
    type: "range",
    group: "look",
    label: "Size",
    hint: "Smallest and largest particle.",
    min: 0.2,
    max: 10,
    step: 0.1,
    unit: "px",
  },
  twinkle: {
    type: "number",
    group: "look",
    label: "Twinkle",
    hint: "How strongly particles shimmer.",
    min: 0,
    max: 1,
    step: 0.01,
    unit: "%",
  },
  heat: {
    type: "number",
    group: "look",
    label: "Heat",
    hint: "How white-hot particles and the trail get.",
    min: 0,
    max: 1,
    step: 0.01,
    unit: "%",
  },
  trail: {
    type: "number",
    group: "look",
    label: "Trail",
    hint: "Length of the glow behind the mark's front. 0 is off.",
    min: 0,
    max: 400,
    step: 1,
    unit: "px",
  },
  colors: {
    type: "colors",
    group: "look",
    label: "Colours",
    hint: "Particle colours in the air, or each mark's own.",
  },
};

export const SETTING_KEYS = Object.keys(
  CONTROLS
) as (keyof ParticleRevealSettings)[];

/** The shader blends four colours; more are ignored. */
export const MAX_COLORS = 4;

const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

export const PALETTES = [
  { label: "Ember", colors: ["#ff4d1a", "#ff9a3d", "#ffcf6b", "#fff1c9"] },
  { label: "Ice", colors: ["#2b7fff", "#5cc8ff", "#3aa0ff", "#c8f0ff"] },
  { label: "Aurora", colors: ["#22d3a6", "#3aa0ff", "#9575ff", "#ff8fb8"] },
  { label: "Gold", colors: ["#c8891a", "#ffd45e", "#f2a91f", "#ffe9a3"] },
  { label: "Silver", colors: ["#7d8594", "#b4bcc9", "#8d95a3", "#d5dbe4"] },
] as const;

export type SettingsEdits = Partial<ParticleRevealSettings>;

export function sameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Only the edits that differ from the preset. Returns `edits` itself when that is all of them. */
export function pruneEdits(
  edits: SettingsEdits,
  preset: ParticleRevealSettings
): SettingsEdits {
  const keys = Object.keys(edits) as (keyof ParticleRevealSettings)[];
  const changed = keys.filter((key) => !sameValue(edits[key], preset[key]));
  return changed.length === keys.length
    ? edits
    : Object.fromEntries(changed.map((key) => [key, edits[key]]));
}

function cleanNumber(value: unknown, { min, max }: Limits): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return;
  }
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * 1000) / 1000;
}

function cleanRange(
  value: unknown,
  limits: Limits
): [number, number] | undefined {
  if (!(Array.isArray(value) && value.length === 2)) {
    return;
  }
  const a = cleanNumber(value[0], limits);
  const b = cleanNumber(value[1], limits);
  return a === undefined || b === undefined
    ? undefined
    : [Math.min(a, b), Math.max(a, b)];
}

function cleanColors(value: unknown): string[] | null | undefined {
  if (value === null) {
    return null;
  }
  return Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_COLORS &&
    value.every(isHexColor)
    ? value
    : undefined;
}

function cleanSetting(key: keyof ParticleRevealSettings, value: unknown) {
  const control = CONTROLS[key];
  switch (control.type) {
    case "number":
      return cleanNumber(value, control);
    case "range":
      return cleanRange(value, control);
    default:
      return cleanColors(value);
  }
}

/** Valid, clamped settings from untrusted input, plus the keys that were missing or malformed. */
export function cleanSettings(input: unknown): {
  settings: SettingsEdits;
  invalid: string[];
} {
  const source = (
    typeof input === "object" && input !== null ? input : {}
  ) as Record<string, unknown>;
  const entries = SETTING_KEYS.map(
    (key) => [key, cleanSetting(key, source[key])] as const
  );
  return {
    settings: Object.fromEntries(
      entries.filter(([, value]) => value !== undefined)
    ),
    invalid: entries
      .filter(([, value]) => value === undefined)
      .map(([key]) => key),
  };
}
