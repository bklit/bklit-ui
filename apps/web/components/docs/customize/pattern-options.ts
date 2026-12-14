import type { PatternPresetKey } from "@bklitui/ui/charts";

/**
 * Pattern preset ids for a `select` control. Written out (not mapped from
 * `PATTERN_PRESETS`) because server files build controls and `@bklitui/ui`
 * pattern modules are client modules.
 */
export const PATTERN_OPTIONS = [
  { value: "diagonal-up", label: "Diagonal up" },
  { value: "diagonal-up-sparse", label: "Diagonal up sparse" },
  { value: "diagonal-down", label: "Diagonal down" },
  { value: "diagonal-down-sparse", label: "Diagonal down sparse" },
  { value: "vertical", label: "Vertical" },
  { value: "vertical-dense", label: "Vertical dense" },
  { value: "horizontal", label: "Horizontal" },
  { value: "horizontal-dense", label: "Horizontal dense" },
  { value: "grid", label: "Grid" },
  { value: "vertical-dashed", label: "Vertical dashed" },
  { value: "horizontal-dashed", label: "Horizontal dashed" },
  { value: "horizontal-dashed-dense", label: "Horizontal dashed dense" },
  { value: "grid-dashed", label: "Grid dashed" },
  { value: "grid-dotted", label: "Grid dotted" },
  { value: "dots", label: "Dots" },
  { value: "dots-sparse", label: "Dots sparse" },
  { value: "diagonal-dots-up", label: "Diagonal dots up" },
  { value: "diagonal-dots-up-sparse", label: "Diagonal dots up sparse" },
  { value: "diagonal-dots-down", label: "Diagonal dots down" },
  { value: "diagonal-dots-down-sparse", label: "Diagonal dots down sparse" },
  { value: "circles-dense", label: "Circles dense" },
  { value: "circles", label: "Circles" },
  { value: "circles-sparse", label: "Circles sparse" },
  { value: "blocks", label: "Blocks" },
  { value: "checkerboard-xs", label: "Checkerboard XS" },
  { value: "checkerboard-sm", label: "Checkerboard SM" },
  { value: "checkerboard", label: "Checkerboard" },
  { value: "checkerboard-lg", label: "Checkerboard LG" },
  { value: "checkerboard-inset", label: "Checkerboard inset" },
] as const satisfies readonly {
  value: Exclude<PatternPresetKey, "none">;
  label: string;
}[];

/** A pattern `select` control. */
export function patternControl(key: string, label = "Pattern") {
  return { type: "select" as const, key, label, options: PATTERN_OPTIONS };
}
