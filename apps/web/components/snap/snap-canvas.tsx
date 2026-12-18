"use client";

import {
  Legend,
  LegendItemComponent as LegendItem,
  useLegendItem,
} from "@bklitui/ui/charts";
import {
  type CSSProperties,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  SnapBackdrop,
  SnapBackdropMarks,
} from "@/components/snap/snap-backdrop";
import type {
  SnapCalloutTarget,
  SnapHoverPoint,
} from "@/components/snap/snap-callouts";
import {
  formatSnapValue,
  SnapChart,
  type SnapChartOptions,
  snapSeriesColor,
} from "@/components/snap/snap-chart";
import { SnapLogo } from "@/components/snap/snap-logo";
import { useSnapViewStyle } from "@/components/snap/snap-perspective";
import { SNAP_WATERMARK } from "@/lib/snap/brand";
import type { SnapDataset } from "@/lib/snap/dataset";
import {
  SNAP_VIEW_ATTR,
  type SnapPose,
  type SnapView,
} from "@/lib/snap/perspective";
import { type SnapTheme, snapThemeChartVars } from "@/lib/snap/themes";
import type { SnapCallout, SnapChartType } from "@/lib/snap/url-state";
import { cn } from "@/lib/utils";

function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  );
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) {
        return;
      }
      // Layout size (not the on-screen, fit-scaled rect).
      const width = Math.round(el.offsetWidth);
      const height = Math.round(el.offsetHeight);
      setSize((prev) =>
        prev && prev.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/**
 * One line of copy on the card. Editable in place; an empty field leaves the
 * layout (add it back from the Text popover) so nothing blank is exported.
 */
function SnapTextField({
  value,
  onChange,
  placeholder,
  className,
  style,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  style?: CSSProperties;
  label: string;
}) {
  if (value === "") {
    return null;
  }
  return (
    <input
      aria-label={label}
      className={cn(
        "block w-full min-w-0 select-text truncate rounded-sm border-0 bg-transparent p-0 outline-none",
        "placeholder:opacity-40 focus-visible:bg-white/[0.03]",
        className
      )}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      spellCheck={false}
      style={style}
      value={value}
    />
  );
}

/**
 * One legend entry: the series' mark (a stroke for lines, a swatch for areas
 * and bars) and name. Others fade while one is hovered, as the chart dims
 * every series but the hovered one.
 */
function SnapLegendEntry({ type }: { type: SnapChartType }) {
  const { item, isFaded } = useLegendItem();
  return (
    <span
      className="flex items-center gap-2 transition-opacity duration-150 ease-out"
      style={{ opacity: isFaded ? 0.4 : 1 }}
    >
      <span
        className={cn(
          "inline-block shrink-0",
          type === "line"
            ? "h-0.5 w-3.5 rounded-full"
            : "size-2.5 rounded-[3px]"
        )}
        style={{ background: item.color }}
      />
      <span>{item.label}</span>
    </span>
  );
}

/**
 * Padding presets are tuned for a 640px canvas edge; smaller formats scale
 * them down so the card keeps room for the chart.
 */
export function snapEffectivePadding(
  padding: number,
  width: number,
  height: number
): number {
  const edge = Math.min(width, height);
  // Never let padding eat more than ~12% of the short edge per side.
  return Math.round(Math.min((padding * edge) / 640, edge * 0.12));
}

/** Type and spacing for the card's inner height (tight formats shrink). */
function cardDensity(cardHeight: number) {
  if (cardHeight < 300) {
    return {
      title: 18,
      sub: 12,
      legend: 11,
      gap: 12,
      top: 24,
      x: 24,
      bottom: 24,
    };
  }
  if (cardHeight < 460) {
    return {
      title: 22,
      sub: 13,
      legend: 12,
      gap: 16,
      top: 32,
      x: 32,
      bottom: 32,
    };
  }
  return {
    title: 28,
    sub: 14,
    legend: 12,
    gap: 20,
    top: 40,
    x: 40,
    bottom: 40,
  };
}

const STAT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

function xLabel(dataset: SnapDataset, x: string | number | null): string {
  if (dataset.xType !== "date") {
    return String(x ?? "");
  }
  return STAT_DATE.format(new Date(`${x}T00:00:00`));
}

/** "400M" + "Nov 2026 · 6.5× since Dec 2025" from the first series. */
function headlineStat(
  dataset: SnapDataset
): { value: string; detail: string } | null {
  const points = dataset.rows.filter((row) => typeof row[1] === "number");
  const first = points[0];
  const last = points.at(-1);
  if (!(first && last)) {
    return null;
  }
  const from = first[1] as number;
  const to = last[1] as number;
  let change = "";
  if (from > 0 && points.length > 1) {
    const ratio = to / from;
    change =
      ratio >= 2
        ? `${ratio.toFixed(1)}× since ${xLabel(dataset, first[0] ?? null)}`
        : `${ratio >= 1 ? "+" : "−"}${Math.abs(Math.round((ratio - 1) * 100))}% since ${xLabel(dataset, first[0] ?? null)}`;
  }
  return {
    value: formatSnapValue(to, dataset),
    detail: [xLabel(dataset, last[0] ?? null), change]
      .filter(Boolean)
      .join(" · "),
  };
}

export interface SnapCanvasCopy {
  title: string;
  sub: string;
  note: string;
}

type CardDensity = ReturnType<typeof cardDensity>;

function SnapCardHeader({
  theme,
  density,
  copy,
  onCopyChange,
  logo,
  stat,
}: {
  theme: SnapTheme;
  density: CardDensity;
  copy: SnapCanvasCopy;
  onCopyChange: (patch: Partial<SnapCanvasCopy>) => void;
  logo: SnapTheme["logo"];
  stat: ReturnType<typeof headlineStat>;
}) {
  const headerRule = theme.surface.headerRule;
  return (
    <header
      className="flex shrink-0 items-start justify-between gap-6"
      style={
        headerRule
          ? {
              borderBottom: headerRule,
              margin: `-${density.top}px -${density.x}px 0`,
              padding: `${Math.round(density.top * 0.7)}px ${density.x}px`,
            }
          : undefined
      }
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {logo && stat ? (
          <SnapLogo
            font={theme.fonts.title}
            logo={logo}
            size={Math.round(density.title * 0.8)}
            style={{
              color: logo.color ?? theme.foreground,
              marginBottom: 6,
            }}
          />
        ) : null}
        <SnapTextField
          className="leading-[1.15]"
          label="Title"
          onChange={(title) => onCopyChange({ title })}
          placeholder="Title"
          style={{
            fontFamily: theme.fonts.title,
            color: theme.foreground,
            fontSize: density.title,
            ...theme.titleStyle,
          }}
          value={copy.title}
        />
        <SnapTextField
          className="leading-[1.35]"
          label="Subtitle"
          onChange={(sub) => onCopyChange({ sub })}
          placeholder="Subtitle"
          style={{ color: theme.muted, fontSize: density.sub }}
          value={copy.sub}
        />
      </div>
      {stat ? (
        <div className="flex shrink-0 flex-col items-end gap-1 text-right">
          <span
            className="tabular-nums leading-none"
            style={{
              fontFamily: theme.fonts.title,
              fontSize: Math.round(density.title * 1.6),
              color: theme.foreground,
              ...theme.titleStyle,
            }}
          >
            {stat.value}
          </span>
          <span
            className="tabular-nums"
            style={{ color: theme.muted, fontSize: density.sub }}
          >
            {stat.detail}
          </span>
        </div>
      ) : null}
      {logo && !stat ? (
        <SnapLogo
          font={theme.fonts.title}
          logo={logo}
          size={Math.round(density.title * 0.85)}
          style={{ color: logo.color ?? theme.foreground, marginTop: 2 }}
        />
      ) : null}
    </header>
  );
}

export function SnapCanvas({
  canvasRef,
  width,
  height,
  scale,
  padding,
  background,
  theme,
  type,
  dataset,
  options,
  copy,
  onCopyChange,
  showLegend,
  showMark,
  showLogo,
  showStat,
  chartKey,
  callouts,
  onCalloutRequest,
  view,
  pose,
  liveView = false,
}: {
  /** Camera preset (or `custom`) for the card; the frame stays flat. */
  view: SnapView;
  /** The pose `view` resolves to (tilt, zoom, focus). */
  pose: SnapPose;
  /** A view control is being dragged: no transition on the card. */
  liveView?: boolean;
  callouts: SnapCallout[];
  /** Right-click on a point (or click a callout): open the editor there. */
  onCalloutRequest: (
    target: SnapCalloutTarget,
    at: { x: number; y: number }
  ) => void;
  canvasRef: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  /** On-screen fit scale (transform only; layout stays width × height). */
  scale: number;
  padding: number;
  background: boolean;
  theme: SnapTheme;
  type: SnapChartType;
  dataset: SnapDataset;
  options: SnapChartOptions;
  copy: SnapCanvasCopy;
  onCopyChange: (patch: Partial<SnapCanvasCopy>) => void;
  showLegend: boolean;
  showMark: boolean;
  /** Theme brand mark in the card header (when the theme has one). */
  showLogo: boolean;
  /** Headline number: latest value of the first series. */
  showStat: boolean;
  /** Remounts the chart (replays its entrance) when it changes. */
  chartKey: string;
}) {
  const plotRef = useRef<HTMLDivElement>(null);
  const plotSize = useElementSize(plotRef);
  const hoverRef = useRef<SnapHoverPoint | null>(null);
  // Legend hover: the chart dims every other series (linked hover).
  const [hoveredSeries, setHoveredSeries] = useState<number | null>(null);
  const legendItems = useMemo(
    () =>
      dataset.series.map((label, i) => ({
        label,
        value: 0,
        color: snapSeriesColor(theme, i),
      })),
    [dataset.series, theme]
  );

  // Right-click on the plot: open the callout editor at the hovered point.
  const onContextMenu = (event: MouseEvent) => {
    const hover = hoverRef.current;
    const plot = plotRef.current;
    if (!(hover && plot)) {
      return;
    }
    event.preventDefault();
    // Nearest series to the pointer (chart-area px, unscaled).
    const rect = plot.getBoundingClientRect();
    const y = (event.clientY - rect.top) / scale - hover.marginTop;
    let series = 0;
    let best = Number.POSITIVE_INFINITY;
    for (const [key, py] of Object.entries(hover.yPositions)) {
      const n = Number(key.slice(1));
      const distance = Math.abs(py - y);
      if (Number.isInteger(n) && distance < best) {
        best = distance;
        series = n;
      }
    }
    const existing = callouts.findIndex(
      (c) => c.x === dataset.rows[hover.index]?.[0] && c.s === series
    );
    onCalloutRequest(
      {
        index: hover.index,
        series,
        existing: existing >= 0 ? existing : undefined,
      },
      { x: event.clientX, y: event.clientY }
    );
  };
  const onContextMenuRef = useRef(onContextMenu);
  onContextMenuRef.current = onContextMenu;
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) {
      return;
    }
    const listener = (event: MouseEvent) => onContextMenuRef.current(event);
    const clear = () => {
      hoverRef.current = null;
    };
    plot.addEventListener("contextmenu", listener);
    plot.addEventListener("pointerleave", clear);
    return () => {
      plot.removeEventListener("contextmenu", listener);
      plot.removeEventListener("pointerleave", clear);
    };
  }, []);
  const pad = snapEffectivePadding(padding, width, height);
  const logo = showLogo ? theme.logo : undefined;
  const stat = showStat ? headlineStat(dataset) : null;
  const density = cardDensity(height - pad * 2);
  const backdrop = background ? theme.backdrop : undefined;
  const viewStyle = useSnapViewStyle(pose, width - pad * 2, height - pad * 2, {
    preset: view !== "custom",
    live: liveView,
  });

  return (
    <div
      className="absolute top-0 left-0 origin-top-left select-none overflow-hidden"
      data-snap-canvas=""
      ref={canvasRef}
      style={{
        width,
        height,
        padding: pad,
        transform: `scale(${scale})`,
        background: background ? theme.background : "transparent",
      }}
    >
      {backdrop ? (
        <SnapBackdrop
          backdrop={backdrop}
          height={height}
          inset={pad}
          width={width}
        />
      ) : null}
      <div
        className="relative flex size-full flex-col overflow-hidden"
        {...{ [SNAP_VIEW_ATTR]: view }}
        style={{
          ...snapThemeChartVars(theme),
          background: theme.surface.background,
          border: theme.surface.border,
          borderRadius: theme.surface.radius,
          boxShadow: background ? theme.surface.shadow : undefined,
          color: theme.foreground,
          fontFamily: theme.fonts.body,
          padding: `${density.top}px ${density.x}px ${density.bottom}px`,
          ...viewStyle,
        }}
      >
        <SnapCardHeader
          copy={copy}
          density={density}
          logo={logo}
          onCopyChange={onCopyChange}
          stat={stat}
          theme={theme}
        />

        {showLegend && legendItems.length > 0 ? (
          <div
            className="shrink-0 leading-none"
            style={{
              marginTop: density.gap,
              fontSize: density.legend,
              color: theme.foreground,
            }}
          >
            <Legend
              className="flex-row flex-wrap items-center gap-x-5 gap-y-1.5"
              hoveredIndex={hoveredSeries}
              items={legendItems}
              onHoverChange={setHoveredSeries}
            >
              <LegendItem className="rounded-none bg-transparent p-0">
                <SnapLegendEntry type={type} />
              </LegendItem>
            </Legend>
          </div>
        ) : null}

        <div
          className="relative min-h-0 flex-1"
          ref={plotRef}
          style={{ marginTop: density.gap, fontFamily: theme.fonts.axis }}
        >
          {plotSize && plotSize.width > 0 && plotSize.height > 0 ? (
            <div className="absolute inset-0" key={chartKey}>
              <SnapChart
                callouts={callouts}
                dataset={dataset}
                hoveredSeries={showLegend ? hoveredSeries : null}
                hoverRef={hoverRef}
                onEditCallout={(target, event) =>
                  onCalloutRequest(target, {
                    x: event.clientX,
                    y: event.clientY,
                  })
                }
                options={options}
                size={plotSize}
                theme={theme}
                type={type}
              />
            </div>
          ) : null}
        </div>

        {copy.note || showMark ? (
          <footer
            className="flex shrink-0 items-end justify-between gap-4 text-[11px] leading-none"
            style={{ marginTop: Math.max(8, density.gap - 4) }}
          >
            <div className="min-w-0 flex-1">
              <SnapTextField
                label="Footnote"
                onChange={(note) => onCopyChange({ note })}
                placeholder="Source or footnote"
                style={{ color: theme.muted }}
                value={copy.note}
              />
            </div>
            {showMark ? (
              <span
                className="shrink-0 tracking-tight"
                style={{ color: theme.muted, opacity: 0.8 }}
              >
                {SNAP_WATERMARK}
              </span>
            ) : null}
          </footer>
        ) : null}
      </div>
      {backdrop?.guides ? (
        <SnapBackdropMarks
          guides={backdrop.guides}
          height={height}
          inset={pad}
          width={width}
        />
      ) : null}
    </div>
  );
}
