"use client";

import {
  Background,
  ChartTooltip,
  Line,
  LineChart,
  useChart,
  useChartStable,
  XAxis,
} from "@bklitui/ui/charts";
import {
  type CSSProperties,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import {
  SAVED_TOOLTIP_ANATOMY,
  type TooltipAnatomyConfig,
} from "./anatomy/tooltip-anatomy-config";

/**
 * Tooltip anatomy for the docs: a real, monochrome `LineChart` with the
 * tooltip resting on one row (hover the chart to move it). Hover or focus a
 * legend item to describe that part: everything else — the other parts and
 * the chart itself — dims, and the part gets its numbered callout.
 *
 * Tuned in `/lab/anatomy` (config in `anatomy/tooltip-anatomy.config.json`).
 * Numbers and names match the Anatomy list and `bklit-ui-vocabulary`.
 */

type PartId = "crosshair" | "dots" | "panel" | "pill";

const PARTS: {
  id: PartId;
  n: number;
  name: string;
  prop: string;
  slot: string;
}[] = [
  {
    id: "crosshair",
    n: 1,
    name: "Crosshair",
    prop: "showCrosshair",
    slot: "tooltip-crosshair",
  },
  {
    id: "dots",
    n: 2,
    name: "Hover dots",
    prop: "showDots",
    slot: "tooltip-dots",
  },
  {
    id: "panel",
    n: 3,
    name: "Panel",
    prop: "rows · content",
    slot: "tooltip-panel",
  },
  {
    id: "pill",
    n: 4,
    name: "X-axis pill",
    prop: "showDatePill",
    slot: "date-pill",
  },
];

/** Row the tooltip rests on when nobody is hovering the chart. */
const REST_ROW = 3;
const ROOT = "bklit-tooltip-anatomy";
/** Same colour as `var(--foreground)`, but a unique token CSS can match. */
const LINE_STROKE = "var(--anatomy-line, var(--foreground))";
const MONO = "var(--font-mono, ui-monospace, monospace)";

const data = [
  { date: new Date(2026, 10, 8), pageviews: 4500 },
  { date: new Date(2026, 10, 12), pageviews: 5100 },
  { date: new Date(2026, 10, 16), pageviews: 4900 },
  { date: new Date(2026, 10, 20), pageviews: 5800 },
  { date: new Date(2026, 10, 24), pageviews: 6800 },
  { date: new Date(2026, 10, 28), pageviews: 6400 },
  { date: new Date(2026, 11, 2), pageviews: 7800 },
  { date: new Date(2026, 11, 6), pageviews: 8700 },
];

/**
 * Dimming is CSS `filter: opacity()`, so it never fights the parts' own
 * opacity animations. The chart's main SVG (grid + lines) is the only
 * `svg` without a `data-slot`.
 */
const css = [
  `.${ROOT} :is([data-slot], .${ROOT}-plot svg) { transition: filter var(--anatomy-dim-ms) ease-out; }`,
  `.${ROOT}[data-focus] :is(${PARTS.map((p) => `[data-slot="${p.slot}"]`).join(",")}) { filter: opacity(var(--anatomy-part-dim)); }`,
  // Context: the chart's own SVG (line + background) and the x-axis labels.
  // Context: background texture + x-axis labels.
  `.${ROOT} .chart-background { transition: opacity var(--anatomy-dim-ms) ease-out; }`,
  `.${ROOT}[data-focus] .chart-background { opacity: var(--anatomy-context-dim); }`,
  `.${ROOT}[data-focus] [data-slot="x-axis"] { filter: opacity(var(--anatomy-context-dim)); }`,
  // The data line fades on its own (it's the loudest thing on the chart).
  // Matched by its stroke token; opacity, so the colour never changes.
  `.${ROOT} path[stroke="${LINE_STROKE}"] { transition: opacity var(--anatomy-dim-ms) ease-out; }`,
  `.${ROOT}[data-focus] path[stroke="${LINE_STROKE}"] { opacity: var(--anatomy-line-dim); }`,
  // Panel focus: a slow light that travels around the panel border.
  `@property --anatomy-shimmer-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }`,
  `.${ROOT}[data-focus="panel"] [data-slot="tooltip-panel-surface"]::after { content: ""; position: absolute; inset: -1px; padding: 1px; border-radius: inherit; pointer-events: none; background: conic-gradient(from var(--anatomy-shimmer-angle), transparent 0deg 230deg, color-mix(in oklch, var(--foreground) 75%, transparent) 300deg, transparent 360deg); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: ${ROOT}-shimmer 4s linear infinite, ${ROOT}-fade-in 400ms ease-out; }`,
  `@keyframes ${ROOT}-shimmer { to { --anatomy-shimmer-angle: 360deg; } }`,
  `@keyframes ${ROOT}-fade-in { from { opacity: 0; } }`,
  ...PARTS.map(
    (p) =>
      `.${ROOT}[data-focus="${p.id}"] [data-slot="${p.slot}"] { filter: none; }`
  ),
  `@media (prefers-reduced-motion: reduce) { .${ROOT} * { transition: none !important; } .${ROOT} [data-slot="tooltip-panel-surface"]::after { animation: none !important; } }`,
].join("\n");

/**
 * Chevron texture over the plot, faded toward every edge. Local for now —
 * `Background` has no chevron preset.
 */
function ChevronBackground({
  opacity,
  fade,
}: {
  opacity: number;
  fade: number;
}) {
  const { innerWidth, innerHeight } = useChartStable();
  const id = `bklit-anatomy-chevron-${useId().replace(/:/g, "")}`;
  if (opacity <= 0 || innerWidth <= 0) {
    return null;
  }
  const f = Math.min(50, Math.max(0, fade)) / 100;
  const ramp = (dir: "h" | "v") => (
    <linearGradient
      id={`${id}-${dir}`}
      x1="0"
      x2={dir === "h" ? "1" : "0"}
      y1="0"
      y2={dir === "v" ? "1" : "0"}
    >
      <stop offset="0" stopColor="white" stopOpacity={0} />
      <stop offset={f} stopColor="white" stopOpacity={1} />
      <stop offset={1 - f} stopColor="white" stopOpacity={1} />
      <stop offset="1" stopColor="white" stopOpacity={0} />
    </linearGradient>
  );
  return (
    <g className="chart-background" pointerEvents="none">
      <defs>
        <pattern height={12} id={id} patternUnits="userSpaceOnUse" width={24}>
          <path
            d="M0 12L12 0L24 12"
            fill="none"
            stroke="var(--foreground)"
            strokeWidth={1}
          />
        </pattern>
        {ramp("h")}
        {ramp("v")}
        <mask id={`${id}-mh`} maskContentUnits="objectBoundingBox">
          <rect fill={`url(#${id}-h)`} height="1" width="1" />
        </mask>
        <mask id={`${id}-mv`} maskContentUnits="objectBoundingBox">
          <rect fill={`url(#${id}-v)`} height="1" width="1" />
        </mask>
      </defs>
      <g mask={`url(#${id}-mv)`}>
        <rect
          fill={`url(#${id})`}
          height={innerHeight}
          mask={`url(#${id}-mh)`}
          opacity={opacity}
          width={innerWidth}
        />
      </g>
    </g>
  );
}

/**
 * Keep the tooltip on screen: rest it on `index` whenever the pointer isn't
 * hovering the chart (on mount and after the pointer leaves).
 */
function RestHover({ index }: { index: number }) {
  const {
    data: rows,
    xScale,
    yScale,
    xAccessor,
    lines,
    setTooltipData,
    tooltipData,
  } = useChart();
  const idle = tooltipData === null;
  useEffect(() => {
    if (!idle) {
      return;
    }
    const point = rows[index];
    if (!point) {
      return;
    }
    const yPositions: Record<string, number> = {};
    for (const line of lines) {
      const v = point[line.dataKey];
      if (typeof v === "number") {
        yPositions[line.dataKey] = yScale(v) ?? 0;
      }
    }
    setTooltipData({
      point,
      index,
      x: xScale(xAccessor(point)) ?? 0,
      yPositions,
    });
  }, [idle, index, lines, rows, setTooltipData, xAccessor, xScale, yScale]);
  return null;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Box of `[data-slot=…]` relative to the chart container. The parts spring
 * into place, so measure every frame until they settle (~20 still frames),
 * and again when `epoch` changes or the container resizes.
 */
function useSlotRect(
  container: HTMLElement | null,
  slot: string,
  epoch: unknown
) {
  const [rect, setRect] = useState<Rect | null>(null);
  const last = useRef("");
  useLayoutEffect(() => {
    if (!container) {
      return;
    }
    let frame = 0;
    let still = 0;
    const measure = () => {
      const el = container.querySelector(`[data-slot="${slot}"]`);
      const base = container.getBoundingClientRect();
      const r = el?.getBoundingClientRect();
      const next =
        r && r.width > 0
          ? {
              left: r.left - base.left,
              top: r.top - base.top,
              right: r.right - base.left,
              bottom: r.bottom - base.top,
            }
          : null;
      const key = next
        ? [next.left, next.top, next.right, next.bottom]
            .map((v) => v.toFixed(1))
            .join()
        : "";
      if (key === last.current) {
        still++;
      } else {
        still = 0;
        last.current = key;
        setRect(next);
      }
      if (still < 20) {
        frame = requestAnimationFrame(measure);
      }
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      still = 0;
      frame = requestAnimationFrame(measure);
    };
    restart();
    const observer = new ResizeObserver(restart);
    observer.observe(container);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [container, slot, epoch]);
  return rect;
}

interface Pt {
  x: number;
  y: number;
}

function leaderPoints(
  anchor: Pt,
  balloon: Pt,
  style: TooltipAnatomyConfig["leader"]
): Pt[] {
  if (style === "none") {
    return [];
  }
  const dx = balloon.x - anchor.x;
  const dy = balloon.y - anchor.y;
  if (style === "straight" || Math.abs(dx) <= Math.abs(dy) || dy === 0) {
    return [anchor, balloon];
  }
  // 45° out of the anchor, then level into the balloon.
  return [
    anchor,
    { x: anchor.x + Math.sign(dx) * Math.abs(dy), y: balloon.y },
    balloon,
  ];
}

interface Callout {
  id: PartId;
  anchor: Pt;
  balloon: Pt;
  side: 1 | -1;
}

function Annotations({
  config,
  focus,
}: {
  config: TooltipAnatomyConfig;
  focus: PartId | null;
}) {
  const { containerRef, margin, innerHeight } = useChartStable();
  const { tooltipData } = useChart();
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  useEffect(() => setContainer(containerRef.current), [containerRef]);
  const epoch = tooltipData?.index;
  const panel = useSlotRect(container, "tooltip-panel", epoch);
  const pill = useSlotRect(container, "date-pill", epoch);

  if (!(container && tooltipData) || config.annotations === "none") {
    return null;
  }

  const x = tooltipData.x + margin.left;
  const ys = Object.values(tooltipData.yPositions).map((y) => y + margin.top);
  const low = ys.length > 0 ? Math.max(...ys) : margin.top;
  // Panel side decides which way the other callouts point (away from it).
  const s: 1 | -1 = panel && panel.left < x ? -1 : 1;
  const crossY = margin.top + innerHeight * 0.22;
  const r = config.balloon / 2;

  const callouts: Callout[] = [
    {
      id: "crosshair",
      anchor: { x, y: crossY },
      balloon: { x: x - s * 72, y: crossY - 22 },
      side: s === 1 ? -1 : 1,
    },
    {
      id: "dots",
      // Dead centre of the dot.
      anchor: { x, y: low },
      balloon: {
        x: x - s * 84,
        y: Math.min(margin.top + innerHeight - r, low + 34),
      },
      side: s === 1 ? -1 : 1,
    },
  ];
  if (panel) {
    const edge = s === 1 ? panel.right : panel.left;
    callouts.push({
      id: "panel",
      anchor: { x: edge, y: panel.top + 18 },
      balloon: { x: edge + s * 26, y: Math.max(r + 2, panel.top - 8) },
      side: s,
    });
  }
  if (pill) {
    // Straight up from the pill's top centre.
    const cx = (pill.left + pill.right) / 2;
    callouts.push({
      id: "pill",
      anchor: { x: cx, y: pill.top },
      balloon: { x: cx, y: pill.top - 30 },
      side: s,
    });
  }

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[60] h-full w-full overflow-visible text-foreground"
      data-slot="anatomy-annotations"
    >
      {callouts.map((c) => {
        const part = PARTS.find((p) => p.id === c.id);
        if (!part) {
          return null;
        }
        const points = leaderPoints(c.anchor, c.balloon, config.leader);
        // Only the part being described is labelled.
        const active = focus === c.id;
        return (
          <g
            key={c.id}
            opacity={active ? 1 : 0}
            style={{
              transition: `opacity ${config.dimMs}ms ease-out`,
            }}
          >
            {points.length > 0 ? (
              <>
                <polyline
                  fill="none"
                  points={points.map((p) => `${p.x},${p.y}`).join(" ")}
                  stroke="currentColor"
                  strokeOpacity={0.6}
                />
                <circle
                  cx={c.anchor.x}
                  cy={c.anchor.y}
                  fill="currentColor"
                  r={2.25}
                />
              </>
            ) : null}
            <circle
              cx={c.balloon.x}
              cy={c.balloon.y}
              fill="currentColor"
              r={r}
            />
            <text
              dominantBaseline="central"
              fill="var(--background)"
              fontFamily={MONO}
              fontSize={r * 1.1}
              fontWeight={600}
              textAnchor="middle"
              x={c.balloon.x}
              y={c.balloon.y + 0.5}
            >
              {part.n}
            </text>
            {config.annotations === "labels" ? (
              <text
                dominantBaseline="central"
                fill="currentColor"
                fontFamily={MONO}
                fontSize={10.5}
                fontWeight={600}
                letterSpacing="0.06em"
                textAnchor={c.side === 1 ? "start" : "end"}
                x={c.balloon.x + c.side * (r + 6)}
                y={c.balloon.y}
              >
                {part.name.toUpperCase()}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>,
    container
  );
}

export function TooltipAnatomy({
  config = SAVED_TOOLTIP_ANATOMY,
  className,
}: {
  config?: TooltipAnatomyConfig;
  className?: string;
}) {
  // No autoplay: the legend focuses a part, the chart hovers as usual.
  const [focus, setFocus] = useState<PartId | null>(null);
  const annotated = config.annotations !== "none";

  return (
    <figure
      className={cn(
        ROOT,
        "not-prose my-6 flex w-full flex-col gap-4 rounded-xl border bg-card p-4 sm:p-6",
        className
      )}
      data-focus={focus ?? undefined}
      style={
        {
          "--anatomy-part-dim": config.partDim,
          "--anatomy-context-dim": config.contextDim,
          "--anatomy-line-dim": config.lineDim,
          "--anatomy-dim-ms": `${config.dimMs}ms`,
        } as CSSProperties
      }
    >
      <style>{css}</style>
      <div className={cn(`${ROOT}-plot`, "text-foreground")}>
        <LineChart
          aspectRatio={config.aspect}
          data={data}
          margin={{
            top: annotated ? 32 : 16,
            right: 16,
            bottom: 40,
            left: 16,
          }}
        >
          {config.backgroundPattern === "chevron" ? (
            <ChevronBackground
              fade={config.backgroundFade}
              opacity={config.backgroundOpacity}
            />
          ) : (
            <Background
              color="var(--foreground)"
              fadeHorizontalLength={config.backgroundFade}
              fadeVerticalLength={config.backgroundFade}
              opacity={config.backgroundOpacity}
              pattern={config.backgroundPattern}
            />
          )}
          <Line dataKey="pageviews" stroke={LINE_STROKE} />
          <XAxis />
          <ChartTooltip
            dotVariant={config.dotVariant}
            indicatorColor="var(--foreground)"
            // Full-strength dot colour in the panel and on the hover dot,
            // independent of the dimmed line stroke.
            rows={(point) => [
              {
                color: "var(--foreground)",
                label: "pageviews",
                value: Number(point.pageviews).toLocaleString("en-US"),
              },
            ]}
          />
          <RestHover index={REST_ROW} />
          <Annotations config={config} focus={focus} />
        </LineChart>
      </div>
      {config.legend ? (
        <figcaption>
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PARTS.map((part) => {
              const active = focus === part.id;
              return (
                <li key={part.id}>
                  <button
                    className={cn(
                      "relative flex w-full items-center gap-2.5 overflow-hidden rounded-lg border px-3 py-2 text-left transition-colors duration-200",
                      active
                        ? "border-foreground/30 bg-muted"
                        : "border-transparent hover:bg-muted/60"
                    )}
                    onBlur={() => setFocus(null)}
                    onFocus={() => setFocus(part.id)}
                    onPointerEnter={() => setFocus(part.id)}
                    onPointerLeave={() => setFocus(null)}
                    type="button"
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] tabular-nums transition-colors duration-200",
                        active
                          ? "bg-foreground text-background"
                          : "border text-muted-foreground"
                      )}
                    >
                      {part.n}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium text-sm">{part.name}</span>
                      <code className="truncate font-mono text-muted-foreground text-xs">
                        {part.prop}
                      </code>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </figcaption>
      ) : null}
    </figure>
  );
}
