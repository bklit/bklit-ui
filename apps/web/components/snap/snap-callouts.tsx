"use client";

import { useChart } from "@bklitui/ui/charts";
import {
  type MutableRefObject,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SnapCallout } from "@/lib/snap/url-state";

/** Where the pointer is on the chart, for right-click → add callout. */
export interface SnapHoverPoint {
  index: number;
  /** Series y positions (chart area px) at that index, by data key. */
  yPositions: Record<string, number>;
  marginTop: number;
}

export interface SnapCalloutTarget {
  /** Index in `rows` (the dataset). */
  index: number;
  series: number;
  /** Existing callout at this spot, if editing. */
  existing?: number;
}

const LABEL_GAP = 34;

/** The series' y value at a row; stacked charts sum the series below it. */
function seriesValue(
  row: Record<string, unknown>,
  keys: string[],
  series: number,
  stacked: boolean
): number {
  if (!stacked) {
    return row[keys[series] ?? ""] as number;
  }
  let total = 0;
  for (let i = 0; i <= series; i++) {
    const v = row[keys[i] ?? ""];
    total += typeof v === "number" ? v : 0;
  }
  return total;
}

/**
 * Callouts on the chart: a dot on the series, a dashed leader, a label box.
 * Lives inside the chart (post-overlay) so it reads the chart's scales; the
 * label is HTML portalled into the chart container, so it exports with the
 * rest of the card.
 */
export function SnapCalloutLayer({
  callouts,
  xValues,
  keys,
  stacked,
  hoverRef,
  onEdit,
}: {
  callouts: SnapCallout[];
  /** Row x values (dataset order) to resolve a callout's row. */
  xValues: (string | number | null)[];
  /** Chart data keys by series index (s0, s1…). */
  keys: string[];
  stacked: boolean;
  hoverRef: MutableRefObject<SnapHoverPoint | null>;
  onEdit: (target: SnapCalloutTarget, event: ReactMouseEvent) => void;
}) {
  const chart = useChart();
  // Charts render once their container is measured, so the ref is set.
  const container = chart.containerRef?.current ?? null;
  const { margin, innerWidth, tooltipData, data, isLoaded } = chart;

  // Keep the last hovered point: pressing the right button clears the
  // chart's hover before `contextmenu` fires. The canvas clears this ref
  // when the pointer leaves the plot.
  if (tooltipData) {
    hoverRef.current = {
      index: tooltipData.index,
      yPositions: tooltipData.yPositions,
      marginTop: margin.top,
    };
  }

  const xFor = (row: Record<string, unknown>): number | undefined => {
    if (chart.barScale && chart.barXAccessor) {
      const band = chart.barScale(chart.barXAccessor(row));
      return band === undefined ? undefined : band + (chart.bandWidth ?? 0) / 2;
    }
    return chart.xScale(chart.xAccessor(row));
  };

  const position = (index: number, series: number) => {
    const row = data[index];
    const key = keys[series];
    if (!(row && key) || typeof row[key] !== "number") {
      return null;
    }
    const x = xFor(row);
    const y = chart.yScale(seriesValue(row, keys, series, stacked));
    if (x === undefined || !Number.isFinite(x) || !Number.isFinite(y)) {
      return null;
    }
    return { x, y };
  };

  const placed = callouts.flatMap((callout, i) => {
    const index = xValues.indexOf(callout.x);
    const point = index >= 0 ? position(index, callout.s) : null;
    if (!point) {
      return [];
    }
    // Label above the point, or below when it would leave the plot.
    const above = point.y - LABEL_GAP > 8;
    return [{ callout, i, index, ...point, above }];
  });

  if (placed.length === 0) {
    return null;
  }

  const color = (series: number) => `var(--chart-${(series % 5) + 1})`;

  return (
    <>
      <g
        style={{
          pointerEvents: "none",
          opacity: isLoaded ? 1 : 0,
          transition: "opacity 300ms ease-out",
        }}
      >
        {placed.map(({ callout, i, x, y, above }) => (
          <g key={`${callout.x}-${callout.s}-${i}`}>
            <line
              stroke="var(--chart-foreground-muted)"
              strokeDasharray="3 3"
              x1={x}
              x2={x}
              y1={above ? y - 6 : y + 6}
              y2={above ? y - LABEL_GAP + 12 : y + LABEL_GAP - 12}
            />
            <circle
              cx={x}
              cy={y}
              fill={color(callout.s)}
              r={4}
              stroke="var(--chart-background)"
              strokeWidth={2}
            />
          </g>
        ))}
      </g>
      {container
        ? createPortal(
            placed.map(({ callout, i, index, x, y, above }) => {
              // Keep the label inside the plot horizontally.
              const left = Math.min(
                Math.max(x, 48),
                Math.max(48, innerWidth - 48)
              );
              return (
                <button
                  className="absolute z-10 max-w-[45%] truncate rounded-md border px-2 py-1 text-left text-[11px] leading-tight"
                  data-snap-callout=""
                  key={`${callout.x}-${callout.s}-${i}`}
                  onClick={(event) =>
                    onEdit({ index, series: callout.s, existing: i }, event)
                  }
                  onContextMenu={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onEdit({ index, series: callout.s, existing: i }, event);
                  }}
                  style={{
                    left: margin.left + left,
                    top: margin.top + (above ? y - LABEL_GAP : y + LABEL_GAP),
                    transform: `translate(-50%, ${above ? "-100%" : "0"})`,
                    background: "var(--chart-background)",
                    borderColor: "var(--chart-grid)",
                    color: "var(--chart-foreground)",
                    opacity: isLoaded ? 1 : 0,
                    transition: "opacity 300ms ease-out",
                  }}
                  type="button"
                >
                  {callout.t}
                </button>
              );
            }),
            container
          )
        : null}
    </>
  );
}

// Render after the interaction overlay (outside the reveal clip).
(SnapCalloutLayer as unknown as Record<string, boolean>).__isPostOverlay = true;

const EDITOR_WIDTH = 280;

/**
 * Small popover at the pointer to write (or edit / remove) a callout.
 * Enter saves, Escape or a click outside cancels. Editor chrome only: it
 * lives outside the captured canvas.
 */
export function SnapCalloutEditor({
  at,
  heading,
  initialText,
  editing,
  onSave,
  onRemove,
  onClose,
}: {
  at: { x: number; y: number };
  heading: string;
  initialText: string;
  editing: boolean;
  onSave: (text: string) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(initialText);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  // Open beside the pointer, kept on screen.
  const left = Math.min(
    Math.max(12, at.x + 8),
    window.innerWidth - EDITOR_WIDTH - 12
  );
  const top = Math.min(Math.max(12, at.y + 8), window.innerHeight - 140);

  return (
    <form
      aria-label="Callout"
      className="fixed z-50 flex flex-col gap-2.5 rounded-xl border bg-popover p-3 text-popover-foreground shadow-[0_4px_12px_-6px_rgb(0_0_0/0.3)]"
      onSubmit={(event) => {
        event.preventDefault();
        const value = text.trim();
        if (value) {
          onSave(value);
        } else if (editing) {
          onRemove();
        } else {
          onClose();
        }
      }}
      ref={ref}
      style={{ left, top, width: EDITOR_WIDTH }}
    >
      <p className="truncate text-muted-foreground text-xs">{heading}</p>
      <Input
        aria-label="Callout text"
        autoFocus
        nativeInput
        onChange={(event) => setText(event.target.value)}
        placeholder="e.g. Launched agents"
        size="sm"
        value={text}
      />
      <div className="flex items-center justify-end gap-1.5">
        {editing ? (
          <Button
            className="mr-auto"
            onClick={onRemove}
            size="xs"
            type="button"
            variant="ghost"
          >
            Remove
          </Button>
        ) : null}
        <Button onClick={onClose} size="xs" type="button" variant="ghost">
          Cancel
        </Button>
        <Button size="xs" type="submit">
          {editing ? "Save" : "Add callout"}
        </Button>
      </div>
    </form>
  );
}
