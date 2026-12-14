import type { CustomizeColorControl } from "./types";

type ColorOptions = CustomizeColorControl["options"];

/** Theme chart colours: follow the site palette picker and light/dark. */
export const CHART_COLOR_OPTIONS: ColorOptions = [
  {
    value: "var(--chart-line-primary)",
    label: "Line primary",
    colors: ["var(--chart-line-primary)"],
  },
  {
    value: "var(--chart-line-secondary)",
    label: "Line secondary",
    colors: ["var(--chart-line-secondary)"],
  },
  { value: "var(--chart-1)", label: "Chart 1", colors: ["var(--chart-1)"] },
  { value: "var(--chart-2)", label: "Chart 2", colors: ["var(--chart-2)"] },
  { value: "var(--chart-3)", label: "Chart 3", colors: ["var(--chart-3)"] },
  { value: "var(--chart-4)", label: "Chart 4", colors: ["var(--chart-4)"] },
  { value: "var(--chart-5)", label: "Chart 5", colors: ["var(--chart-5)"] },
  {
    value: "var(--chart-positive)",
    label: "Positive",
    colors: ["var(--chart-positive)"],
  },
  {
    value: "var(--chart-negative)",
    label: "Negative",
    colors: ["var(--chart-negative)"],
  },
  {
    value: "var(--foreground)",
    label: "Foreground",
    colors: ["var(--foreground)"],
  },
];

/** Neutral line colours for grids, crosshairs and guides. */
export const CHART_GUIDE_COLOR_OPTIONS: ColorOptions = [
  { value: "var(--chart-grid)", label: "Grid", colors: ["var(--chart-grid)"] },
  {
    value: "var(--chart-crosshair)",
    label: "Crosshair",
    colors: ["var(--chart-crosshair)"],
  },
  {
    value: "var(--color-muted-foreground)",
    label: "Muted",
    colors: ["var(--color-muted-foreground)"],
  },
  {
    value: "var(--foreground)",
    label: "Foreground",
    colors: ["var(--foreground)"],
  },
  { value: "var(--chart-1)", label: "Chart 1", colors: ["var(--chart-1)"] },
];

/** A `color` control over the theme chart colours. */
export function chartColorControl(
  key: string,
  label: string,
  options: ColorOptions = CHART_COLOR_OPTIONS
): CustomizeColorControl {
  return { type: "color", key, label, options };
}
