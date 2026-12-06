"use client";

import { type CSSProperties, useId } from "react";
import { cn } from "@/lib/utils";
import { useLegendItem } from "../legend/legend-context";
import { PatternPreset, type PatternPresetId } from "../pattern-preset";

export interface GanttGradient {
  from: string;
  to: string;
  /** CSS angle in degrees. Default: 90 (left → right). */
  angle?: number;
}

/**
 * How one segment `kind` looks — shared by bars, legend swatches and the
 * tooltip. Layers paint bottom → top: fill (`gradient` or `color`), then
 * `pattern`, then `stroke`.
 */
export interface GanttKindConfig {
  /** Legend / tooltip label. Default: the kind key. */
  label?: string;
  /** Solid fill, any CSS colour. */
  color?: string;
  /** Linear gradient fill (wins over `color`); a CSS gradient string also works. */
  gradient?: GanttGradient | string;
  /** Fill opacity (0–1). Default: 1 */
  opacity?: number;
  /** bklit pattern preset drawn over the fill (never stretches on hover). */
  pattern?: PatternPresetId;
  /** Pattern colour. Default: `color`, else muted foreground. */
  patternColor?: string;
  /** Pattern tile scale. Default: 1 */
  patternScale?: number;
  /** Pattern stroke width (line presets). Default: 1.25 */
  patternStrokeWidth?: number;
  /** 1px outline colour. */
  stroke?: string;
  /** Outline style. Default: "solid" */
  strokeStyle?: "solid" | "dashed";
  /** Escape hatch for the segment element. */
  className?: string;
}

/** Map of segment `kind` → look. `default` styles segments with no kind. */
export type GanttConfig = Record<string, GanttKindConfig>;

export const GANTT_DEFAULT_COLOR =
  "color-mix(in oklab, var(--chart-foreground) 32%, transparent)";
const GANTT_PATTERN_DEFAULT_COLOR =
  "color-mix(in oklab, var(--chart-foreground) 55%, transparent)";

const FALLBACK_KIND: GanttKindConfig = { color: GANTT_DEFAULT_COLOR };

/** Config for a kind (falls back to `config.default`, then a neutral fill). */
export function ganttKind(
  config: GanttConfig,
  kind: string | undefined
): GanttKindConfig {
  return (kind ? config[kind] : undefined) ?? config.default ?? FALLBACK_KIND;
}

function gradientCss(gradient: GanttGradient | string): string {
  if (typeof gradient === "string") {
    return gradient;
  }
  return `linear-gradient(${gradient.angle ?? 90}deg, ${gradient.from}, ${gradient.to})`;
}

/** One representative colour (legend dots, tooltip status dot). */
export function ganttKindColor(kind: GanttKindConfig): string {
  if (kind.color) {
    return kind.color;
  }
  if (kind.gradient && typeof kind.gradient !== "string") {
    return kind.gradient.from;
  }
  return kind.patternColor ?? kind.stroke ?? GANTT_DEFAULT_COLOR;
}

/** Inline style for the fill + stroke layers of a segment. */
export function ganttFillStyle(kind: GanttKindConfig): CSSProperties {
  let background: string | undefined;
  if (kind.gradient) {
    background = gradientCss(kind.gradient);
  } else if (kind.color) {
    // A patterned kind with a colour gets a faint wash of it under the pattern.
    background = kind.pattern
      ? `color-mix(in oklab, ${kind.color} 14%, transparent)`
      : kind.color;
  } else if (kind.pattern) {
    background = "color-mix(in oklab, var(--chart-foreground) 6%, transparent)";
  } else if (!kind.stroke) {
    background = GANTT_DEFAULT_COLOR;
  }
  return {
    background,
    opacity: kind.opacity,
    ...(kind.stroke
      ? {
          borderWidth: 1,
          borderStyle: kind.strokeStyle ?? "solid",
          borderColor: kind.stroke,
        }
      : null),
  };
}

/** `<pattern>` defs for one kind (render inside an `<svg>`). */
export function GanttPatternDef({
  id,
  kind,
}: {
  id: string;
  kind: GanttKindConfig;
}) {
  if (!kind.pattern) {
    return null;
  }
  return (
    <PatternPreset
      color={kind.patternColor ?? kind.color ?? GANTT_PATTERN_DEFAULT_COLOR}
      id={id}
      preset={kind.pattern}
      scale={kind.patternScale}
      strokeWidth={kind.patternStrokeWidth ?? 1.25}
    />
  );
}

/**
 * Pattern overlay for a segment. The SVG has a fixed height, centred, and the
 * segment clips it, so a taller or shorter bar reveals more or less pattern instead
 * of stretching or sliding it.
 */
export function GanttPatternFill({ patternId }: { patternId: string }) {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-0 h-10 w-full -translate-y-1/2"
    >
      <rect fill={`url(#${patternId})`} height="100%" width="100%" />
    </svg>
  );
}

export interface GanttSwatchProps {
  kind: GanttKindConfig;
  className?: string;
}

/** A kind's real fill (gradient / pattern / stroke) as a small swatch. */
export function GanttSwatch({ kind, className }: GanttSwatchProps) {
  const id = `gantt-swatch-${useId().replace(/:/g, "")}`;
  return (
    <span
      className={cn(
        "relative inline-block h-2.5 w-4 shrink-0 overflow-hidden rounded-[3px]",
        className
      )}
      style={ganttFillStyle(kind)}
    >
      {kind.pattern ? (
        <svg aria-hidden className="absolute inset-0 size-full">
          <GanttPatternDef id={id} kind={kind} />
          <rect fill={`url(#${id})`} height="100%" width="100%" />
        </svg>
      ) : null}
    </span>
  );
}

export interface GanttLegendItem {
  /** Segment kind key. */
  kind: string;
  label: string;
  /** Always 0 — Gantt legends list kinds, not values. */
  value: number;
  color: string;
}

/**
 * Items for bklit's `<Legend>` from a Gantt config (skips `default`).
 * Pair with `<GanttLegendMarker config={config} />` to show the real fills.
 */
export function ganttLegendItems(config: GanttConfig): GanttLegendItem[] {
  return Object.entries(config)
    .filter(([kind]) => kind !== "default")
    .map(([kind, look]) => ({
      kind,
      label: look.label ?? kind,
      value: 0,
      color: ganttKindColor(look),
    }));
}

/** `<Legend>` marker that draws the kind's actual fill. */
export function GanttLegendMarker({
  config,
  className,
}: {
  config: GanttConfig;
  className?: string;
}) {
  const { item } = useLegendItem();
  const kind = (item as Partial<GanttLegendItem>).kind;
  return <GanttSwatch className={className} kind={ganttKind(config, kind)} />;
}
