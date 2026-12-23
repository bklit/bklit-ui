"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { LabConfig } from "./lab-config";
import { at } from "./layout/geometry";
import type { Hierarchy } from "./layout/hierarchy";
import { TreemapStage } from "./treemap-stage";

interface Variant {
  label: string;
  aspect: number;
  patch: Partial<LabConfig>;
}

const VARIANTS: readonly Variant[] = [
  { label: "Squared", aspect: 16 / 9, patch: { layout: "squared" } },
  {
    label: "Squared, no headers",
    aspect: 3 / 4,
    patch: { layout: "squared", header: false, groupGap: 6, radius: 3 },
  },
  { label: "Convex", aspect: 4 / 3, patch: { layout: "convex" } },
  {
    label: "Convex, circle",
    aspect: 1,
    patch: { layout: "convex", boundary: "circle" },
  },
  {
    label: "Convex, hexagon",
    aspect: 1.2,
    patch: { layout: "convex", boundary: "hexagon", boundaryRadius: 24 },
  },
  {
    label: "Bubbles",
    aspect: 1,
    patch: { layout: "contour", contour: "bubbles" },
  },
  {
    label: "Bubbles, outline",
    aspect: 16 / 9,
    patch: { layout: "contour", contour: "bubbles", fill: "outline" },
  },
  {
    label: "Topographic",
    aspect: 4 / 3,
    patch: { layout: "contour", contour: "topographic" },
  },
  {
    label: "Topographic, ellipse",
    aspect: 1.5,
    patch: {
      layout: "contour",
      contour: "topographic",
      boundary: "ellipse",
      fill: "outline",
    },
  },
];

interface GridProps {
  hierarchy: Hierarchy;
  config: LabConfig;
  format: (value: number) => string;
  onPick: (patch: Partial<LabConfig>) => void;
}

/** Time between two variants redrawing, so their layouts never pile up. */
const TURN_MS = 140;
/** Small charts travel less, so they take less time. */
const LONGEST_MS = 500;

/**
 * Only lays out while on screen, and only once the main chart has come to
 * rest: a layout takes longer than a frame and would make it stutter.
 */
function VariantFigure({
  variant: { label, aspect, patch },
  order,
  hierarchy,
  config,
  format,
  onPick,
}: GridProps & { variant: Variant; order: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [drawn, setDrawn] = useState<{
    hierarchy: Hierarchy;
    config: LabConfig;
  } | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry?.isIntersecting ?? false)
    );
    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, []);
  const restsAt = useRef(0);
  useEffect(() => {
    restsAt.current = performance.now() + config.duration + config.stagger;
  }, [hierarchy, config]);
  useEffect(() => {
    if (!visible) {
      return;
    }
    const rest = Math.max(0, restsAt.current - performance.now());
    const timer = window.setTimeout(
      () => setDrawn({ hierarchy, config }),
      rest + order * TURN_MS
    );
    return () => window.clearTimeout(timer);
  }, [visible, hierarchy, config, order]);
  // Colours need no layout, so they follow at once.
  const { color, shade, fill, plate } = config;
  const merged = useMemo(
    () =>
      drawn && {
        ...drawn.config,
        color,
        shade,
        fill,
        plate,
        duration: Math.min(drawn.config.duration, LONGEST_MS),
        stagger: 0,
        boundary: "rectangle" as const,
        ...patch,
      },
    [drawn, color, shade, fill, plate, patch]
  );
  return (
    <figure
      className="flex min-w-0 flex-col gap-2"
      style={{
        flex: `${aspect} 1 ${Math.round(aspect * 160)}px`,
        maxWidth: Math.round(Math.max(aspect, 1) * 380),
      }}
    >
      <div className="w-full" ref={ref} style={{ aspectRatio: aspect }}>
        {drawn && merged ? (
          <TreemapStage
            className="h-full w-full"
            config={merged}
            focus={at(drawn.hierarchy.nodes, 0)}
            format={format}
            hierarchy={drawn.hierarchy}
            label={`${label} treemap`}
          />
        ) : null}
      </div>
      <figcaption>
        <button
          className="text-muted-foreground text-xs transition-colors hover:text-foreground"
          onClick={() => onPick(patch)}
          type="button"
        >
          {label}
        </button>
      </figcaption>
    </figure>
  );
}

export const VariantsGrid = memo(function VariantsGrid(props: GridProps) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8">
      {VARIANTS.map((variant, order) => (
        <VariantFigure
          key={variant.label}
          order={order}
          variant={variant}
          {...props}
        />
      ))}
    </div>
  );
});
