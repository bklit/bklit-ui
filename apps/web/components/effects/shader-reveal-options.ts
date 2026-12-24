import type {
  ShaderRevealEffect,
  ShaderRevealLightProps,
} from "@bklitui/ui/charts";

// Apart from the chart itself, so a page can list these without loading it.

/** The chart types shader reveal is tested on. */
export type ShaderChartKind =
  | "area"
  | "line"
  | "bar"
  | "pie"
  | "donut"
  | "radar";

export const SHADER_CHART_KINDS: readonly {
  value: ShaderChartKind;
  label: string;
}[] = [
  { value: "area", label: "Area" },
  { value: "line", label: "Line" },
  { value: "bar", label: "Bar" },
  { value: "pie", label: "Pie" },
  { value: "donut", label: "Donut" },
  { value: "radar", label: "Radar" },
];

/**
 * Per-effect demo settings, applied wherever an effect is shown (docs
 * Customize panel, /effects cards). Electric: a restrained ember — the
 * global `intensity` default stays 1, so it lives here, not in the library.
 * (`bloom` 0.65 is electric's library default.)
 */
export const SHADER_EFFECT_PRESETS: Partial<
  Record<
    ShaderRevealEffect,
    Pick<ShaderRevealLightProps, "palette" | "intensity" | "fx">
  >
> = {
  electric: { palette: "ember", intensity: 0.45 },
};
