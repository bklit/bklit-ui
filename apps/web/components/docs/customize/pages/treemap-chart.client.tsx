"use client";

import {
  TREEMAP_DATASETS,
  type TreemapDatasetId,
} from "@bklitui/studio/treemap-demo-data";
import type {
  PatternPresetKey,
  TreemapBoundary,
  TreemapColorBy,
  TreemapEnter,
  TreemapFill,
  TreemapLayout,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import {
  TreemapDemo,
  type TreemapParts,
  treemapSource,
} from "@/components/charts/treemap/treemap-demo";
import { treemapDataSource } from "@/components/charts/treemap/treemap-snippet";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import type { CustomizeControl } from "@/components/docs/customize/types";

/** The component defaults, so the code only spells out what changed. */
const DEFAULTS = {
  treemapDataset: "budget",
  treemapLayout: "squared",
  treemapBoundary: "rectangle",
  treemapBoundaryRadius: 16,
  treemapLevels: 0,
  treemapSort: true,
  aspectRatio: "16 / 9",
  treemapGap: 3,
  treemapGroupGap: 10,
  treemapGroupPadding: 0,
  treemapBubblePadding: 8,
  treemapColorBy: "group",
  palette: "chart",
  treemapFade: 0.5,
  treemapFill: "solid",
  patterns: "mixed",
  treemapRadius: 6,
  treemapStrokeWidth: 1.25,
  showGroups: true,
  treemapGroupLabels: true,
  treemapGroupOutline: "auto",
  treemapGroupBackground: "auto",
  treemapGroupSmoothing: 16,
  showContours: false,
  treemapContourLines: 6,
  treemapContourBy: "value",
  showLabels: true,
  treemapShowValue: true,
  treemapLabelMinSize: 11,
  treemapLabelMaxSize: 17,
  showBreadcrumb: true,
  treemapBreadcrumbValue: true,
  showTooltip: true,
  tooltipExit: true,
  treemapEnter: "unfold",
  animationDuration: 800,
  animationEasing: "default",
  stagger: 260,
};

type Values = typeof DEFAULTS;
type Key = keyof Values;

/** `chart` leaves the prop out, for `--chart-1` to `--chart-5`. */
const PALETTES: Record<string, readonly string[] | undefined> = {
  reverse: [
    "var(--chart-5)",
    "var(--chart-4)",
    "var(--chart-3)",
    "var(--chart-2)",
    "var(--chart-1)",
  ],
  status: [
    "var(--chart-positive)",
    "var(--chart-line-primary)",
    "var(--chart-line-secondary)",
    "var(--chart-negative)",
  ],
};

/** `mixed` leaves the prop out, for the chart's own set. */
const PATTERNS: Record<string, readonly PatternPresetKey[] | undefined> = {
  lines: ["diagonal-up", "horizontal", "vertical", "diagonal-down"],
  dots: ["dots", "dots-sparse", "diagonal-dots-up", "circles"],
  grids: ["grid", "grid-dashed", "grid-dotted", "checkerboard-xs"],
};

const AUTO: Record<string, boolean | undefined> = { show: true, hide: false };

function partsFrom(values: Values): TreemapParts {
  const { data, formatOptions, prefix, suffix } =
    TREEMAP_DATASETS[values.treemapDataset as TreemapDatasetId];
  /** The value, or `undefined` while it is the default. */
  const changed = <K extends Key>(key: K) =>
    values[key] === DEFAULTS[key] ? undefined : values[key];
  const layout = values.treemapLayout as TreemapLayout;
  const convex = layout === "convex";
  const bubbles = layout === "bubbles";
  const patterned = values.treemapFill === "pattern";

  return {
    chart: {
      data,
      layout: changed("treemapLayout") as TreemapLayout | undefined,
      boundary: convex
        ? (changed("treemapBoundary") as TreemapBoundary | undefined)
        : undefined,
      boundaryRadius: convex ? changed("treemapBoundaryRadius") : undefined,
      levels: changed("treemapLevels"),
      sort: changed("treemapSort"),
      gap: changed("treemapGap"),
      groupGap: changed("treemapGroupGap"),
      groupPadding: changed(
        bubbles ? "treemapBubblePadding" : "treemapGroupPadding"
      ),
      colorBy: changed("treemapColorBy") as TreemapColorBy | undefined,
      colors:
        values.treemapColorBy === "mono" ? undefined : PALETTES[values.palette],
      fade: changed("treemapFade"),
      formatOptions,
      prefix,
      suffix,
      enter: changed("treemapEnter") as TreemapEnter | undefined,
      animationDuration: changed("animationDuration"),
      animationEasing: changed("animationEasing"),
      stagger: changed("stagger"),
      aspectRatio: changed("aspectRatio"),
      // Room for labels on a phone.
      className: "max-sm:min-h-96",
    },
    breadcrumb: values.showBreadcrumb && {
      showValue: changed("treemapBreadcrumbValue"),
    },
    groups: values.showGroups && {
      labels: changed("treemapGroupLabels"),
      outline: AUTO[values.treemapGroupOutline],
      background: AUTO[values.treemapGroupBackground],
      smoothing: bubbles ? changed("treemapGroupSmoothing") : undefined,
    },
    cells: {
      fill: changed("treemapFill") as TreemapFill | undefined,
      radius: changed("treemapRadius"),
      strokeWidth: changed("treemapStrokeWidth"),
      patterns: patterned ? PATTERNS[values.patterns] : undefined,
    },
    contours: values.showContours
      ? {
          lines: changed("treemapContourLines"),
          by: changed("treemapContourBy") as "value" | "size" | undefined,
        }
      : undefined,
    labels: values.showLabels && {
      showValue: changed("treemapShowValue"),
      minSize: changed("treemapLabelMinSize"),
      maxSize: changed("treemapLabelMaxSize"),
    },
    tooltip: values.showTooltip && { exit: changed("tooltipExit") },
  };
}

export function TreemapChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const parts = useMemo(() => partsFrom(values), [values]);
  return <TreemapDemo {...parts} chart={{ ...parts.chart, playKey: replay }} />;
}

function treemapSnippet(values: Values) {
  const parts = partsFrom(values);
  return `${treemapSource(parts)}\n\n${treemapDataSource(parts.chart.data)}\n`;
}

export function TreemapChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={treemapSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}
