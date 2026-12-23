import type { PatternPresetId } from "@bklitui/ui/charts";
import { DATASETS, type DatasetId } from "./datasets";
import type { ViolinBandwidthRule, ViolinKernel, ViolinScale } from "./density";
import type { ViolinEntrance, ViolinForm } from "./violin";

export type Variant = "full" | "half" | "split" | "raincloud" | "grouped";
export type Orientation = "vertical" | "horizontal";
export type Mark = "box" | "quartiles" | "dot" | "points" | "sticks";
export type FillStyle = "soft" | "solid" | "outline" | "pattern";
export type ColorMode = "single" | "rows" | "mono";

export interface ViolinSettings {
  dataset: DatasetId;
  variant: Variant;
  orientation: Orientation;
  form: ViolinForm;
  marks: Mark[];
  fill: FillStyle;
  pattern: PatternPresetId;
  color: ColorMode;
  rule: ViolinBandwidthRule;
  adjust: number;
  kernel: ViolinKernel;
  cut: number;
  scale: ViolinScale;
  gap: number;
  fitAxis: boolean;
  crossSection: boolean;
  entrance: ViolinEntrance;
  duration: number;
  morph: number;
  seed: number;
}

export const DEFAULT_SETTINGS: ViolinSettings = {
  dataset: "latency",
  variant: "full",
  orientation: "vertical",
  form: "violin",
  marks: ["box"],
  fill: "soft",
  pattern: "diagonal-up",
  color: "single",
  rule: "silverman",
  adjust: 1,
  kernel: "gaussian",
  cut: 2,
  scale: "width",
  gap: 0.3,
  fitAxis: false,
  crossSection: true,
  entrance: "swell",
  duration: 900,
  morph: 700,
  seed: 1,
};

export const isTwoSeries = (variant: Variant) =>
  variant === "split" || variant === "grouped";

/** Marks that suit each variant, applied when it's picked. */
export const VARIANT_MARKS: Record<Variant, Mark[]> = {
  full: ["box"],
  half: ["box"],
  split: ["quartiles"],
  raincloud: ["box", "points"],
  grouped: ["box"],
};

interface Option<T extends string> {
  value: T;
  label: string;
}

export const VARIANTS: readonly Option<Variant>[] = [
  { value: "full", label: "Full" },
  { value: "half", label: "Half" },
  { value: "split", label: "Split" },
  { value: "raincloud", label: "Raincloud" },
  { value: "grouped", label: "Grouped" },
];
export const ORIENTATIONS: readonly Option<Orientation>[] = [
  { value: "vertical", label: "Vertical" },
  { value: "horizontal", label: "Horizontal" },
];
export const FORMS: readonly Option<ViolinForm>[] = [
  { value: "box", label: "Box plot" },
  { value: "violin", label: "Violin" },
];
export const MARKS: readonly Option<Mark>[] = [
  { value: "box", label: "Box" },
  { value: "quartiles", label: "Quartiles" },
  { value: "dot", label: "Median dot" },
  { value: "points", label: "Points" },
  { value: "sticks", label: "Sticks" },
];
export const FILLS: readonly Option<FillStyle>[] = [
  { value: "soft", label: "Soft" },
  { value: "solid", label: "Solid" },
  { value: "outline", label: "Outline" },
  { value: "pattern", label: "Pattern" },
];
export const PATTERNS: readonly Option<PatternPresetId>[] = [
  { value: "diagonal-up", label: "Diagonal" },
  { value: "horizontal-dense", label: "Lines" },
  { value: "dots-sparse", label: "Dots" },
  { value: "grid", label: "Grid" },
  { value: "checkerboard-xs", label: "Checks" },
];
export const COLORS: readonly Option<ColorMode>[] = [
  { value: "single", label: "One colour" },
  { value: "rows", label: "Per row" },
  { value: "mono", label: "Monochrome" },
];
export const RULES: readonly Option<ViolinBandwidthRule>[] = [
  { value: "silverman", label: "Silverman" },
  { value: "scott", label: "Scott" },
];
export const KERNELS: readonly Option<ViolinKernel>[] = [
  { value: "gaussian", label: "Gaussian" },
  { value: "epanechnikov", label: "Epanechnikov" },
];
export const SCALES: readonly Option<ViolinScale>[] = [
  { value: "width", label: "Equal width" },
  { value: "area", label: "Equal area" },
  { value: "count", label: "Sample count" },
];
export const ENTRANCES: readonly Option<ViolinEntrance>[] = [
  { value: "swell", label: "Swell" },
  { value: "draw", label: "Draw, then swell" },
  { value: "bloom", label: "From median" },
  { value: "fade", label: "Fade" },
];

const DATASET_OPTIONS: readonly Option<DatasetId>[] = DATASETS.map((d) => ({
  value: d.id,
  label: d.label,
}));

interface Codec<T> {
  read: (raw: string) => T | undefined;
  write: (value: T) => string;
}

function oneOf<T extends string>(options: readonly Option<T>[]): Codec<T> {
  return {
    read: (raw) => options.find((o) => o.value === raw)?.value,
    write: (value) => value,
  };
}

function numberIn(min: number, max: number): Codec<number> {
  return {
    read: (raw) => {
      const value = Number(raw);
      return raw !== "" && Number.isFinite(value)
        ? Math.min(max, Math.max(min, value))
        : undefined;
    },
    write: String,
  };
}

const flag: Codec<boolean> = {
  read: (raw) => (raw === "1" || raw === "0" ? raw === "1" : undefined),
  write: (value) => (value ? "1" : "0"),
};

const markList: Codec<Mark[]> = {
  read: (raw) => {
    const wanted = raw.split(",");
    return MARKS.filter((m) => wanted.includes(m.value)).map((m) => m.value);
  },
  write: (value) => value.join(",") || "none",
};

const CODECS: {
  [K in keyof ViolinSettings]: [string, Codec<ViolinSettings[K]>];
} = {
  dataset: ["data", oneOf(DATASET_OPTIONS)],
  variant: ["variant", oneOf(VARIANTS)],
  orientation: ["dir", oneOf(ORIENTATIONS)],
  form: ["form", oneOf(FORMS)],
  marks: ["marks", markList],
  fill: ["fill", oneOf(FILLS)],
  pattern: ["pattern", oneOf(PATTERNS)],
  color: ["color", oneOf(COLORS)],
  rule: ["bw", oneOf(RULES)],
  adjust: ["adjust", numberIn(0.2, 3)],
  kernel: ["kernel", oneOf(KERNELS)],
  cut: ["cut", numberIn(0, 3)],
  scale: ["scale", oneOf(SCALES)],
  gap: ["gap", numberIn(0, 0.8)],
  fitAxis: ["fit", flag],
  crossSection: ["section", flag],
  entrance: ["enter", oneOf(ENTRANCES)],
  duration: ["ms", numberIn(200, 3000)],
  morph: ["morph", numberIn(100, 3000)],
  seed: ["seed", numberIn(1, 999_999)],
};

const SETTING_NAMES = Object.keys(CODECS) as (keyof ViolinSettings)[];

/** Marks left out of the URL fall back to the variant's own. */
function defaultsFor(variant: Variant): ViolinSettings {
  return { ...DEFAULT_SETTINGS, variant, marks: VARIANT_MARKS[variant] };
}

export function settingsFromParams(
  params: Record<string, string | string[] | undefined>
): ViolinSettings {
  const read = <K extends keyof ViolinSettings>(name: K) => {
    const [param, codec] = CODECS[name];
    const raw = params[param];
    return typeof raw === "string" ? codec.read(raw) : undefined;
  };
  const settings = defaultsFor(read("variant") ?? DEFAULT_SETTINGS.variant);
  const assign = <K extends keyof ViolinSettings>(name: K) => {
    settings[name] = read(name) ?? settings[name];
  };
  for (const name of SETTING_NAMES) {
    assign(name);
  }
  return settings;
}

export function settingsToQuery(settings: ViolinSettings): string {
  const defaults = defaultsFor(settings.variant);
  const params = new URLSearchParams();
  const add = <K extends keyof ViolinSettings>(name: K) => {
    const [param, codec] = CODECS[name];
    const value = codec.write(settings[name]);
    const fallback =
      name === "variant"
        ? DEFAULT_SETTINGS.variant
        : codec.write(defaults[name]);
    if (value !== fallback) {
      params.set(param, value);
    }
  };
  for (const name of SETTING_NAMES) {
    add(name);
  }
  return params.toString().replaceAll("%2C", ",");
}
