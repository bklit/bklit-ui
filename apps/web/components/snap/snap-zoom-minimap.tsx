"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import type { SnapDataset } from "@/lib/snap/dataset";
import { type SnapPose, snapZoomWindow } from "@/lib/snap/perspective";
import { cn } from "@/lib/utils";

/** Card-fraction boxes for the schematic (title, sub, legend, plot, note). */
const PLOT = { x: 0.07, y: 0.3, width: 0.86, height: 0.54 };
const KEY_STEP = 0.05;
const KEY_STEP_LARGE = 0.2;
/** Cap the minimap's height so a portrait card stays compact. */
const MAX_HEIGHT = 168;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** First series, downsampled, as points in card fractions inside PLOT. */
function seriesPath(dataset: SnapDataset | null): string {
  if (!dataset || dataset.rows.length < 2) {
    return "";
  }
  const values = dataset.rows
    .map((row) => row[1])
    .filter((v): v is number => typeof v === "number");
  if (values.length < 2) {
    return "";
  }
  const stride = Math.max(1, Math.floor(values.length / 48));
  const sampled = values.filter((_, i) => i % stride === 0);
  const min = Math.min(...sampled);
  const max = Math.max(...sampled);
  const span = max - min || 1;
  return sampled
    .map((v, i) => {
      const x = PLOT.x + (i / (sampled.length - 1)) * PLOT.width;
      const y = PLOT.y + PLOT.height * (1 - (v - min) / span) * 0.9 + 0.02;
      return `${i === 0 ? "M" : "L"}${(x * 100).toFixed(2)} ${(y * 100).toFixed(2)}`;
    })
    .join(" ");
}

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

/** CSS position for a card fraction (sub-percent, so drags look smooth). */
function at(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

/**
 * Zoom focus picker: a wireframe of the card (title, plot, axis, the first
 * series' shape) with the zoomed window drawn over it and a dot for the
 * focus point. Drag the dot (or click anywhere) to move the focus; arrow
 * keys nudge it (Shift for bigger steps). The window clamps to the card, so
 * it shows exactly what the zoom can frame.
 */
export function SnapZoomMinimap({
  pose,
  aspect,
  dataset,
  onFocusChange,
  onLiveChange,
  disabled,
}: {
  pose: SnapPose;
  /** Card width / height. */
  aspect: number;
  dataset: SnapDataset | null;
  onFocusChange: (focus: { fx: number; fy: number }) => void;
  onLiveChange: (live: boolean) => void;
  disabled?: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const path = useMemo(() => seriesPath(dataset), [dataset]);
  const win = snapZoomWindow(pose);

  const focusFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return;
    }
    onFocusChange({
      fx: clamp01((event.clientX - rect.left) / rect.width),
      fy: clamp01((event.clientY - rect.top) / rect.height),
    });
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0 || dragging) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    onLiveChange(true);
    focusFromPointer(event);
    boxRef.current?.querySelector<HTMLElement>("[role='slider']")?.focus();
  };

  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
    onLiveChange(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (event.key === "Home") {
      event.preventDefault();
      onFocusChange({ fx: 0.5, fy: 0.5 });
      return;
    }
    const move = moves[event.key];
    if (!move) {
      return;
    }
    event.preventDefault();
    onFocusChange({
      fx: clamp01(pose.fx + move[0]),
      fy: clamp01(pose.fy + move[1]),
    });
  };

  return (
    <div
      className={cn(
        "relative mx-auto w-full touch-none select-none rounded-md border bg-background/40",
        disabled ? "opacity-64" : "cursor-crosshair",
        dragging && "cursor-grabbing"
      )}
      data-base-ui-swipe-ignore=""
      onLostPointerCapture={end}
      onPointerCancel={end}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => {
        if (dragging) {
          focusFromPointer(event);
        }
      }}
      onPointerUp={end}
      ref={boxRef}
      style={{
        aspectRatio: String(aspect),
        maxWidth: Math.round(MAX_HEIGHT * aspect),
      }}
    >
      <svg
        aria-hidden
        className="absolute inset-0 size-full text-muted-foreground"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
      >
        {/* Title, subtitle, legend */}
        <rect
          fill="currentColor"
          height="4.5"
          opacity="0.5"
          rx="1"
          width="38"
          x="7"
          y="8"
        />
        <rect
          fill="currentColor"
          height="3"
          opacity="0.3"
          rx="1"
          width="24"
          x="7"
          y="15.5"
        />
        <rect
          fill="currentColor"
          height="2.4"
          opacity="0.3"
          rx="1"
          width="10"
          x="7"
          y="22"
        />
        <rect
          fill="currentColor"
          height="2.4"
          opacity="0.3"
          rx="1"
          width="10"
          x="20"
          y="22"
        />
        {/* Plot: grid, axis, the first series */}
        {[0.25, 0.5, 0.75].map((t) => (
          <line
            key={t}
            opacity="0.25"
            stroke="currentColor"
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
            x1={PLOT.x * 100}
            x2={(PLOT.x + PLOT.width) * 100}
            y1={(PLOT.y + PLOT.height * t) * 100}
            y2={(PLOT.y + PLOT.height * t) * 100}
          />
        ))}
        <line
          opacity="0.6"
          stroke="currentColor"
          vectorEffect="non-scaling-stroke"
          x1={PLOT.x * 100}
          x2={(PLOT.x + PLOT.width) * 100}
          y1={(PLOT.y + PLOT.height) * 100}
          y2={(PLOT.y + PLOT.height) * 100}
        />
        {path ? (
          <path
            d={path}
            fill="none"
            opacity="0.8"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {/* Footnote */}
        <rect
          fill="currentColor"
          height="2.4"
          opacity="0.3"
          rx="1"
          width="22"
          x="7"
          y="90"
        />
        {/* Outside the zoom window: dimmed */}
        <path
          d={`M0 0H100V100H0Z M${win.x * 100} ${win.y * 100}h${win.width * 100}v${win.height * 100}h${-win.width * 100}Z`}
          fill="black"
          fillRule="evenodd"
          opacity={pose.zoom > 1 ? 0.45 : 0}
        />
      </svg>
      {/* Zoom window */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute rounded-[3px] border border-foreground/70",
          pose.zoom <= 1 && "opacity-0"
        )}
        style={{
          left: at(win.x),
          top: at(win.y),
          width: at(win.width),
          height: at(win.height),
        }}
      />
      {/* Focus dot */}
      <div
        aria-disabled={disabled || undefined}
        aria-label="Zoom focus"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(pose.fx * 100)}
        aria-valuetext={`${percent(pose.fx)} across, ${percent(pose.fy)} down`}
        className={cn(
          "absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow-sm outline-none ring-ring/48 focus-visible:ring-[3px]",
          dragging && "scale-110"
        )}
        onKeyDown={onKeyDown}
        role="slider"
        style={{ left: at(pose.fx), top: at(pose.fy) }}
        tabIndex={disabled ? -1 : 0}
      />
    </div>
  );
}
