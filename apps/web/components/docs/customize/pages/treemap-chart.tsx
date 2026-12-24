import { studioControls } from "@/components/docs/customize/studio-controls";
import { TreemapChartCustomizeControls } from "./treemap-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { TreemapChartCustomizePreview } from "./treemap-chart.client";

const BUBBLES = { key: "treemapLayout", equals: "bubbles" } as const;
const GROUPS = { key: "showGroups", truthy: true } as const;
const CONTOURS = [{ key: "showContours", truthy: true }] as const;
const LABELS = [{ key: "showLabels", truthy: true }] as const;

export function TreemapChartCustomize() {
  return (
    <TreemapChartCustomizeControls
      controls={studioControls("treemap-chart", [
        "treemapDataset",
        { studio: "treemapLayout", as: "segmented" },
        "treemapBoundary",
        { studio: "treemapBoundaryRadius", suffix: "px" },
        { studio: "treemapLevels", label: "Levels (0 = all)" },
        "treemapSort",
        {
          type: "select",
          key: "aspectRatio",
          label: "Aspect ratio",
          options: [
            { value: "16 / 9", label: "16 : 9" },
            { value: "2 / 1", label: "2 : 1" },
            { value: "4 / 3", label: "4 : 3" },
            { value: "1 / 1", label: "1 : 1" },
          ],
        },
        { studio: "treemapGap", suffix: "px" },
        { studio: "treemapGroupGap", suffix: "px" },
        { studio: "treemapGroupPadding", suffix: "px" },
        { studio: "treemapBubblePadding", suffix: "px" },
        { studio: "treemapColorBy", as: "segmented" },
        {
          type: "color",
          key: "palette",
          label: "Colours",
          options: [
            {
              value: "chart",
              label: "Chart 1–5",
              colors: [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`),
            },
            {
              value: "reverse",
              label: "Chart 5–1",
              colors: [5, 4, 3, 2, 1].map((n) => `var(--chart-${n})`),
            },
            {
              value: "status",
              label: "Status",
              colors: [
                "var(--chart-positive)",
                "var(--chart-line-primary)",
                "var(--chart-line-secondary)",
                "var(--chart-negative)",
              ],
            },
          ],
          visibleWhen: [{ key: "treemapColorBy", not: "mono" }],
        },
        "treemapFade",
        { studio: "treemapFill", as: "segmented" },
        {
          type: "select",
          key: "patterns",
          label: "Patterns",
          options: [
            { value: "mixed", label: "Mixed" },
            { value: "lines", label: "Lines" },
            { value: "dots", label: "Dots" },
            { value: "grids", label: "Grids" },
          ],
          visibleWhen: [{ key: "treemapFill", equals: "pattern" }],
        },
        { studio: "treemapRadius", suffix: "px" },
        { studio: "treemapStrokeWidth", suffix: "px" },
        { type: "toggle", key: "showGroups", label: "Groups" },
        {
          studio: "treemapGroupLabels",
          label: "Group names",
          visibleWhen: [GROUPS],
        },
        {
          studio: "treemapGroupOutline",
          label: "Group outline",
          as: "segmented",
          visibleWhen: [GROUPS],
        },
        {
          studio: "treemapGroupBackground",
          label: "Group background",
          as: "segmented",
          visibleWhen: [GROUPS],
        },
        {
          studio: "treemapGroupSmoothing",
          label: "Outline smoothing",
          suffix: "px",
          visibleWhen: [GROUPS, BUBBLES],
        },
        { type: "toggle", key: "showContours", label: "Contours" },
        {
          studio: "treemapContourLines",
          label: "Contour lines",
          visibleWhen: CONTOURS,
        },
        {
          studio: "treemapContourBy",
          label: "Lines by",
          as: "segmented",
          visibleWhen: CONTOURS,
        },
        { type: "toggle", key: "showLabels", label: "Labels" },
        { studio: "treemapShowValue", label: "Values", visibleWhen: LABELS },
        {
          studio: "treemapLabelMinSize",
          label: "Smallest label",
          visibleWhen: LABELS,
        },
        {
          studio: "treemapLabelMaxSize",
          label: "Largest label",
          visibleWhen: LABELS,
        },
        { type: "toggle", key: "showBreadcrumb", label: "Breadcrumb" },
        {
          studio: "treemapBreadcrumbValue",
          label: "Breadcrumb total",
          visibleWhen: [{ key: "showBreadcrumb", truthy: true }],
        },
        { type: "toggle", key: "showTooltip", label: "Tooltip" },
        {
          type: "toggle",
          key: "tooltipExit",
          label: "Tooltip fades out",
          visibleWhen: [{ key: "showTooltip", truthy: true }],
        },
        "treemapEnter",
        {
          type: "slider",
          key: "animationDuration",
          label: "Duration",
          min: 200,
          max: 2000,
          step: 50,
          suffix: "ms",
        },
        {
          type: "select",
          key: "animationEasing",
          label: "Easing",
          options: [
            { value: "default", label: "Default" },
            { value: "ease-out", label: "Ease out" },
            { value: "ease-in-out", label: "Ease in-out" },
            { value: "linear", label: "Linear" },
          ],
        },
        {
          type: "slider",
          key: "stagger",
          label: "Stagger",
          min: 0,
          max: 1000,
          step: 20,
          suffix: "ms",
        },
      ])}
    />
  );
}
