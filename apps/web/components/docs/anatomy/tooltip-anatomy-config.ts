import saved from "./tooltip-anatomy.config.json";

/**
 * Knobs for the docs tooltip anatomy. Tuned in `/lab/anatomy`; Save writes
 * `tooltip-anatomy.config.json`, which the docs read.
 */
export interface TooltipAnatomyConfig {
  /** Opacity of tooltip parts that are not focused. 0.05–0.5. */
  partDim: number;
  /** Opacity of the data line while a part is focused. 0–1. */
  lineDim: number;
  /** Opacity of the background + x-axis labels while a part is focused. 0.1–1. */
  contextDim: number;
  /** Dim fade duration (ms). 100–600. */
  dimMs: number;
  /** Callouts on the chart: none, numbered balloons, or balloons + names. */
  annotations: "none" | "numbers" | "labels";
  leader: "elbow" | "straight" | "none";
  /** Local chevron texture, or a `Background` diagonal preset. */
  backgroundPattern:
    | "chevron"
    | "diagonal-up"
    | "diagonal-up-sparse"
    | "diagonal-down"
    | "diagonal-down-sparse";
  /** Background opacity. 0–0.2. */
  backgroundOpacity: number;
  /** Background fade at every edge, % of the plot per edge. 0–50. */
  backgroundFade: number;
  /** Balloon diameter (px). 14–24. */
  balloon: number;
  /** Numbered legend under the chart. */
  legend: boolean;
  dotVariant: "dot" | "ring";
  aspect: "2.4 / 1" | "2 / 1" | "16 / 9";
}

export const DEFAULT_TOOLTIP_ANATOMY: TooltipAnatomyConfig = {
  partDim: 0.05,
  lineDim: 0.02,
  contextDim: 0.35,
  dimMs: 300,
  annotations: "labels",
  leader: "elbow",
  backgroundPattern: "chevron",
  backgroundOpacity: 0.05,
  backgroundFade: 35,
  balloon: 18,
  legend: true,
  dotVariant: "dot",
  aspect: "2.4 / 1",
};

/** Keep only known keys with the default's type. */
export function sanitizeTooltipAnatomy(input: unknown): TooltipAnatomyConfig {
  const source =
    typeof input === "object" && input !== null
      ? (input as Record<string, unknown>)
      : {};
  const out: Record<string, unknown> = {};
  for (const [key, fallback] of Object.entries(DEFAULT_TOOLTIP_ANATOMY)) {
    const value = source[key];
    out[key] = typeof value === typeof fallback ? value : fallback;
  }
  return out as unknown as TooltipAnatomyConfig;
}

/** The pick the docs render. */
export const SAVED_TOOLTIP_ANATOMY = sanitizeTooltipAnatomy(saved);
