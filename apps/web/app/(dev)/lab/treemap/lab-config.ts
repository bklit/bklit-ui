import type { DatasetId } from "./datasets";
import type { BoundaryKind } from "./layout/boundary";

export type LayoutKind = "squared" | "convex" | "contour";
export type ContourReading = "bubbles" | "topographic";
export type RingSource = "value" | "size";
export type ColorMode = "group" | "value" | "mono";
export type FillStyle = "solid" | "pattern" | "outline";
export type EnterKind = "grow" | "unfold" | "fade";

export interface LabConfig {
  layout: LayoutKind;
  contour: ContourReading;
  data: DatasetId;
  /** 0 keeps the original values, anything else shuffles them. */
  seed: number;
  /** Path of the group zoomed into, empty for the whole tree. */
  focus: string;
  levels: number;
  gap: number;
  groupGap: number;
  padding: number;
  radius: number;
  header: boolean;
  plate: boolean;
  boundary: BoundaryKind;
  boundaryRadius: number;
  relax: number;
  bubblePadding: number;
  smooth: number;
  rings: number;
  ringBy: RingSource;
  color: ColorMode;
  shade: number;
  fill: FillStyle;
  labels: boolean;
  enter: EnterKind;
  duration: number;
  stagger: number;
}

export const DEFAULT_CONFIG: LabConfig = {
  layout: "convex",
  contour: "bubbles",
  data: "budget",
  seed: 0,
  focus: "",
  levels: 0,
  gap: 3,
  groupGap: 10,
  padding: 0,
  radius: 6,
  header: true,
  plate: false,
  boundary: "rectangle",
  boundaryRadius: 16,
  relax: 30,
  bubblePadding: 8,
  smooth: 16,
  rings: 6,
  ringBy: "value",
  color: "group",
  shade: 0.5,
  fill: "solid",
  labels: true,
  enter: "unfold",
  duration: 800,
  stagger: 260,
};

type Choices<T extends string> = readonly { value: T; label: string }[];

export const LAYOUTS: Choices<LayoutKind> = [
  { value: "squared", label: "Squared" },
  { value: "convex", label: "Convex" },
  { value: "contour", label: "Contour" },
];
export const CONTOURS: Choices<ContourReading> = [
  { value: "bubbles", label: "Bubbles" },
  { value: "topographic", label: "Topographic" },
];
export const BOUNDARIES: Choices<BoundaryKind> = [
  { value: "rectangle", label: "Rectangle" },
  { value: "ellipse", label: "Ellipse" },
  { value: "circle", label: "Circle" },
  { value: "hexagon", label: "Hexagon" },
];
export const RING_SOURCES: Choices<RingSource> = [
  { value: "value", label: "Value" },
  { value: "size", label: "Even spacing" },
];
export const COLORS: Choices<ColorMode> = [
  { value: "group", label: "Group" },
  { value: "value", label: "Value" },
  { value: "mono", label: "Mono" },
];
export const FILLS: Choices<FillStyle> = [
  { value: "solid", label: "Solid" },
  { value: "pattern", label: "Pattern" },
  { value: "outline", label: "Outline" },
];
export const ENTRANCES: Choices<EnterKind> = [
  { value: "unfold", label: "Unfold" },
  { value: "grow", label: "Grow" },
  { value: "fade", label: "Fade" },
];
export const LEVELS: Choices<"0" | "1" | "2" | "3"> = [
  { value: "0", label: "All" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
];

const values = (choices: Choices<string>) => choices.map((c) => c.value);

const DATA_IDS: DatasetId[] = [
  "budget",
  "bundle",
  "sectors",
  "skewed",
  "flat",
  "deep",
  "population",
];

const ALLOWED: Partial<Record<keyof LabConfig, readonly string[]>> = {
  layout: values(LAYOUTS),
  contour: values(CONTOURS),
  data: DATA_IDS,
  boundary: values(BOUNDARIES),
  ringBy: values(RING_SOURCES),
  color: values(COLORS),
  fill: values(FILLS),
  enter: values(ENTRANCES),
};

export const RANGES = {
  gap: [0, 16, 0.5],
  groupGap: [0, 32, 1],
  padding: [0, 24, 1],
  radius: [0, 32, 1],
  boundaryRadius: [0, 160, 2],
  relax: [0, 80, 1],
  bubblePadding: [2, 24, 1],
  smooth: [2, 48, 1],
  rings: [1, 12, 1],
  shade: [0, 1, 0.05],
  duration: [0, 2400, 50],
  stagger: [0, 1200, 20],
  levels: [0, 3, 1],
  seed: [0, 999_999, 1],
} as const satisfies Partial<
  Record<keyof LabConfig, readonly [number, number, number]>
>;

export type RangeKey = keyof typeof RANGES;

export type SearchParams = Record<string, string | string[] | undefined>;

function parseValue(key: keyof LabConfig, raw: string) {
  const fallback = DEFAULT_CONFIG[key];
  if (typeof fallback === "boolean") {
    return raw === "1";
  }
  if (typeof fallback === "number") {
    const value = Number(raw);
    const [min, max] = RANGES[key as RangeKey];
    return Number.isFinite(value)
      ? Math.min(max, Math.max(min, value))
      : fallback;
  }
  const allowed = ALLOWED[key];
  return !allowed || allowed.includes(raw) ? raw : fallback;
}

/** Reads the query on the server and in the browser; bad values fall back. */
export function parseConfig(params: SearchParams): LabConfig {
  const entries = (Object.keys(DEFAULT_CONFIG) as (keyof LabConfig)[]).flatMap(
    (key) => {
      const raw = params[key];
      return typeof raw === "string" ? [[key, parseValue(key, raw)]] : [];
    }
  );
  return { ...DEFAULT_CONFIG, ...Object.fromEntries(entries) };
}

/** Only what differs from the defaults, so links stay short. */
export function configQuery(config: LabConfig): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_CONFIG) as (keyof LabConfig)[]) {
    const value = config[key];
    if (value !== DEFAULT_CONFIG[key]) {
      params.set(
        key,
        typeof value === "boolean" ? `${Number(value)}` : `${value}`
      );
    }
  }
  return params.toString();
}
