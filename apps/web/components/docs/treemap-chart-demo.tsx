"use client";

import { TREEMAP_DATASETS } from "@bklitui/studio/treemap-demo-data";
import { TreemapDemo } from "@/components/charts/treemap/treemap-demo";

const { budget, electricity, market } = TREEMAP_DATASETS;
const HEIGHT = "max-sm:min-h-96";

export function TreemapConvexDemo() {
  const { data, formatOptions, prefix } = market;
  return (
    <TreemapDemo
      chart={{
        data,
        formatOptions,
        prefix,
        layout: "convex",
        className: HEIGHT,
      }}
    />
  );
}

export function TreemapBubblesDemo() {
  const { data, formatOptions, prefix, suffix } = budget;
  return (
    <TreemapDemo
      chart={{
        data,
        formatOptions,
        prefix,
        suffix,
        layout: "bubbles",
        className: HEIGHT,
      }}
    />
  );
}

export function TreemapContoursDemo() {
  const { data, suffix } = electricity;
  return (
    <TreemapDemo
      chart={{
        data,
        suffix,
        layout: "convex",
        boundary: "ellipse",
        className: HEIGHT,
      }}
      contours={{ lines: 8 }}
      labels={{ maxSize: 20 }}
    />
  );
}
