import {
  CHART_COLOR_OPTIONS,
  chartColorControl,
} from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { ReferenceAreaCustomizeControls } from "./reference-area.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { ReferenceAreaCustomizePreview } from "./reference-area.client";

const PATTERNED = [{ key: "fillKind", equals: "pattern" }] as const;

/** A chart colour mixed down for fills (`percent` of the colour). */
function tint(n: number, percent: number) {
  return {
    value: `color-mix(in oklch, var(--chart-${n}) ${percent}%, transparent)`,
    label: `Chart ${n}`,
    colors: [`var(--chart-${n})`],
  };
}

export function ReferenceAreaCustomize() {
  return (
    <ReferenceAreaCustomizeControls
      controls={studioControls("line-chart", [
        { studio: "referenceAreaY1", label: "Y1", min: 100, max: 240 },
        { studio: "referenceAreaY2", label: "Y2", min: 100, max: 240 },
        {
          type: "segmented",
          key: "fillKind",
          label: "Fill",
          options: [
            { value: "pattern", label: "Pattern" },
            { value: "solid", label: "Solid" },
          ],
        },
        {
          type: "select",
          key: "pattern",
          label: "Pattern",
          options: [
            { value: "diagonal-up", label: "Diagonal up" },
            { value: "diagonal-down", label: "Diagonal down" },
            { value: "vertical", label: "Vertical" },
            { value: "horizontal", label: "Horizontal" },
            { value: "grid", label: "Grid" },
            { value: "dots", label: "Dots" },
            { value: "circles", label: "Circles" },
            { value: "checkerboard", label: "Checkerboard" },
          ],
          visibleWhen: PATTERNED,
        },
        {
          type: "color",
          key: "patternColor",
          label: "Pattern colour",
          options: [
            {
              value: "oklch(0.76 0.144 180.392 / 0.17)",
              label: "Teal",
              colors: ["oklch(0.76 0.144 180.392)"],
            },
            tint(1, 30),
            tint(2, 30),
            tint(4, 30),
            tint(5, 30),
          ],
          visibleWhen: PATTERNED,
        },
        {
          type: "slider",
          key: "patternScale",
          label: "Pattern scale",
          min: 0.25,
          max: 2,
          step: 0.05,
          visibleWhen: PATTERNED,
        },
        {
          type: "color",
          key: "fill",
          label: "Fill colour",
          options: [
            {
              value:
                "color-mix(in oklch, var(--chart-foreground-muted) 12%, transparent)",
              label: "Muted",
              colors: ["var(--chart-foreground-muted)"],
            },
            tint(1, 15),
            tint(2, 15),
            tint(4, 15),
            tint(5, 15),
          ],
          visibleWhen: [{ key: "fillKind", equals: "solid" }],
        },
        {
          studio: "referenceAreaStroke",
          label: "Edge colour",
          options: [
            {
              value: "oklch(0.841 0.142 159.667 / 0.49)",
              label: "Green",
              colors: ["oklch(0.841 0.142 159.667)"],
            },
            {
              value: "var(--chart-foreground-muted)",
              label: "Muted",
              colors: ["var(--chart-foreground-muted)"],
            },
            ...CHART_COLOR_OPTIONS.slice(2, 5),
          ],
        },
        { studio: "referenceAreaStrokeStyle", label: "Edge style" },
        {
          type: "slider",
          key: "strokeWidth",
          label: "Edge width",
          min: 0,
          max: 4,
          step: 0.5,
          suffix: "px",
        },
        { type: "toggle", key: "fadeEdges", label: "Fade edges" },
        { studio: "referenceAreaShowMarkers", label: "Bracket markers" },
        {
          ...chartColorControl("referenceAreaMarkerColor", "Marker colour"),
          visibleWhen: [{ key: "referenceAreaShowMarkers", truthy: true }],
        },
      ])}
    />
  );
}
