"use client";

import { bisector } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";
import { domAnimation, LazyMotion } from "motion/react";
import {
  Children,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  type ChartAccessibilityProps,
  useChartAccessibility,
  useChartPointAt,
} from "./chart-accessibility";
import {
  isClipExcludedComponent,
  isUnderlayComponent,
} from "./chart-child-passthrough";
import {
  ChartProvider,
  isNonSeriesChartChild,
  type LineConfig,
  type Margin,
  type TooltipData,
  useStableMargin,
} from "./chart-context";
import {
  type ChartRow,
  type ChartText,
  describeSeries,
  seriesColumns,
} from "./chart-description";
import { hmsTimeFmt, lazyLabels } from "./chart-formatters";
import { ParentSize } from "./chart-parent-size";
import { DEFAULT_CHART_LIFECYCLE } from "./chart-phase";
import type { LiveLineProps } from "./live-line";
import { localPoint } from "./local-point";
import { useReferenceAreaConfigs } from "./reference-area-config";
import { useResolvedChartChildren } from "./use-resolved-chart-children";
import { wrapSingleYScale } from "./y-axis-scales";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LiveLinePoint {
  time: number;
  value: number;
}

export interface LiveLineChartProps extends ChartAccessibilityProps {
  /** Streaming data — array of { time: unixSeconds, value } */
  data: LiveLinePoint[];
  /** Latest value (smoothly interpolated to) */
  value: number;
  /** Key used for the value field in context data. Default: "value" */
  dataKey?: string;
  /** Visible time window in seconds. Default: 30 */
  window?: number;
  /** Number of X-axis ticks (used to compute leading offset). Default: 5 */
  numXTicks?: number;
  /** Leading offset in X-tick units (0 = now at right edge). Default: 0 */
  nowOffsetUnits?: number;
  /** Tight Y-axis. Default: false */
  exaggerate?: boolean;
  /** Interpolation speed (0–1). Default: 0.08 */
  lerpSpeed?: number;
  /** Chart margins */
  margin?: Partial<Margin>;
  /** Freeze chart scrolling. Default: false */
  paused?: boolean;
  /** Child components (LiveLine, Grid, ChartTooltip, LiveXAxis, LiveYAxis, etc.) */
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const LERP_SPEED = 0.08;
const DEFAULT_MARGIN: Margin = { top: 24, right: 16, bottom: 32, left: 16 };
/** React commit interval for the live animation loop (~30fps). */
const LIVE_FRAME_COMMIT_MS = 32;

interface AnimFrame {
  now: number;
  yMin: number;
  yMax: number;
  displayValue: number;
}

function computeTargetRange(
  data: LiveLinePoint[],
  value: number,
  exaggerate: boolean
) {
  if (data.length === 0) {
    return { yMin: 0, yMax: 100 };
  }
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const d of data) {
    if (d.value < min) {
      min = d.value;
    }
    if (d.value > max) {
      max = d.value;
    }
  }
  if (value < min) {
    min = value;
  }
  if (value > max) {
    max = value;
  }
  const rawRange = max - min;
  const paddingFactor = exaggerate ? 0.03 : 0.15;
  const rangePad = rawRange * paddingFactor || (exaggerate ? 0.04 : 10);
  return { yMin: min - rangePad, yMax: max + rangePad };
}

function isFrameSettled(prev: AnimFrame, next: AnimFrame): boolean {
  if (prev.now !== next.now) {
    return false;
  }
  const epsilon = Math.abs(next.yMax - next.yMin) * 1e-4;
  return (
    Math.abs(next.yMin - prev.yMin) <= epsilon &&
    Math.abs(next.yMax - prev.yMax) <= epsilon &&
    Math.abs(next.displayValue - prev.displayValue) <= epsilon
  );
}

function nextAnimFrame(
  prev: AnimFrame,
  targetRange: { yMin: number; yMax: number },
  targetValue: number,
  speed: number,
  isPaused: boolean
): AnimFrame {
  const nextNow = isPaused ? prev.now : Date.now();
  const nextYMin =
    targetRange.yMin < prev.yMin
      ? targetRange.yMin
      : prev.yMin + (targetRange.yMin - prev.yMin) * speed;
  const nextYMax =
    targetRange.yMax > prev.yMax
      ? targetRange.yMax
      : prev.yMax + (targetRange.yMax - prev.yMax) * speed;
  const nextValue =
    prev.displayValue + (targetValue - prev.displayValue) * speed;
  return {
    now: nextNow,
    yMin: nextYMin,
    yMax: nextYMax,
    displayValue: nextValue,
  };
}

function interpolateAtTime(
  points: LiveLinePoint[],
  timeSec: number
): number | null {
  if (points.length === 0) {
    return null;
  }
  const firstPt = points[0] as LiveLinePoint;
  const lastPt = points.at(-1) as LiveLinePoint;
  if (timeSec <= firstPt.time) {
    return firstPt.value;
  }
  if (timeSec >= lastPt.time) {
    return lastPt.value;
  }
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    const midPt = points[mid];
    if (midPt && midPt.time <= timeSec) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const p1 = points[lo];
  if (!p1) {
    return null;
  }
  const p2 = points[hi];
  if (!p2) {
    return null;
  }
  const dt = p2.time - p1.time;
  if (dt === 0) {
    return p1.value;
  }
  const t = (timeSec - p1.time) / dt;
  return p1.value + (p2.value - p1.value) * t;
}

const bisectTime = bisector<LiveLinePoint, number>((d) => d.time).left;

function extractLiveLineConfigs(children: ReactNode): LineConfig[] {
  const configs: LineConfig[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) {
      return;
    }
    const childType = child.type as { displayName?: string; name?: string };
    const name =
      typeof child.type === "function"
        ? childType.displayName || childType.name || ""
        : "";
    const props = child.props as LiveLineProps | undefined;
    if (
      (name === "LiveLine" ||
        (props && "dataKey" in props && !isNonSeriesChartChild(child))) &&
      props?.dataKey
    ) {
      configs.push({
        dataKey: props.dataKey,
        stroke: props.stroke || "var(--chart-line-primary)",
        strokeWidth: props.strokeWidth || 2,
      });
    }
  });
  return configs;
}

// ---------------------------------------------------------------------------
// Inner chart
// ---------------------------------------------------------------------------

function liveTooltipKey(
  tooltip: TooltipData | null,
  dataKey: string
): string | null {
  if (!tooltip) {
    return null;
  }
  return `${Math.round(tooltip.x)}:${Math.round(tooltip.yPositions[dataKey] ?? 0)}`;
}

/** Rounded up: a hair to the left would read the second before. */
function xAtTime(
  time: number,
  domainEndMs: number,
  windowMs: number,
  innerWidth: number
) {
  const share = 1 - (domainEndMs - time * 1000) / windowMs;
  return Math.max(0, Math.min(innerWidth, Math.ceil(share * innerWidth)));
}

function resolveLiveTooltip(
  cursorX: number | null,
  innerWidth: number,
  innerHeight: number,
  frame: AnimFrame,
  leadingMs: number,
  windowMs: number,
  xTickUnitMs: number,
  data: LiveLinePoint[],
  dataKey: string
): TooltipData | null {
  if (cursorX === null || innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }

  const domainEndMs = frame.now + leadingMs;
  const xScaleNext = scaleTime()
    .domain([new Date(domainEndMs - windowMs), new Date(domainEndMs)])
    .range([0, innerWidth]);
  const yScaleNext = scaleLinear()
    .domain([frame.yMin, frame.yMax])
    .nice()
    .range([innerHeight, 0]);
  const timeMs = xScaleNext.invert(cursorX).getTime();
  const timeSec = timeMs / 1000;
  const visible = data.slice(
    bisectTime(data, (domainEndMs - windowMs) / 1000, 0)
  );
  visible.push({ time: frame.now / 1000, value: frame.displayValue });
  visible.push({
    time: (frame.now + xTickUnitMs) / 1000,
    value: frame.displayValue,
  });
  const val = interpolateAtTime(visible, timeSec);
  if (val === null) {
    return null;
  }

  return {
    point: { date: new Date(timeMs), [dataKey]: val },
    index: 0,
    x: cursorX,
    yPositions: { [dataKey]: yScaleNext(val) ?? 0 },
  };
}

function shouldCommitLiveUpdates(
  now: number,
  lastFrameCommit: number,
  tooltipKey: string | null,
  lastTooltipKey: string | null
): { commitFrame: boolean; commitTooltip: boolean } {
  const commitFrame = now - lastFrameCommit >= LIVE_FRAME_COMMIT_MS;
  const commitTooltip = tooltipKey !== lastTooltipKey;
  return { commitFrame, commitTooltip };
}

interface InnerProps {
  data: LiveLinePoint[];
  value: number;
  dataKey: string;
  windowSecs: number;
  numXTicks: number;
  nowOffsetUnits: number;
  exaggerate: boolean;
  lerpSpeed: number;
  margin: Margin;
  paused: boolean;
  width: number;
  height: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
  /** Time held under the crosshair by the keyboard, in seconds. */
  heldTimeRef: React.RefObject<number | null>;
  children: ReactNode;
}

function LiveLineChartInner(props: InnerProps) {
  const { width, height, margin } = props;
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  if (innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }

  return <LiveLineChartCore {...props} />;
}

const LiveLineChartCore = memo(function LiveLineChartCore({
  data,
  value,
  dataKey,
  windowSecs,
  numXTicks,
  nowOffsetUnits,
  exaggerate,
  lerpSpeed,
  margin,
  paused,
  width,
  height,
  containerRef,
  heldTimeRef,
  children,
}: InnerProps) {
  const windowMs = windowSecs * 1000;
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  // ---- Animation state ----
  // Lazy initializer: `Date.now()` runs once on mount, not on every render.
  const [frame, setFrame] = useState<AnimFrame>(() => ({
    now: Date.now(),
    yMin: 0,
    yMax: 100,
    displayValue: value,
  }));
  // rAF-owned copy of the latest frame (replaced, never mutated).
  const animRef = useRef<AnimFrame>(frame);

  const pausedRef = useRef(paused);
  const dataRef = useRef(data);
  const dataKeyRef = useRef(dataKey);

  // Latest values for the rAF loop — synced after commit, not during render.
  useEffect(() => {
    pausedRef.current = paused;
    dataRef.current = data;
    dataKeyRef.current = dataKey;
  }, [paused, data, dataKey]);

  const targetRange = useMemo(
    () => computeTargetRange(data, value, exaggerate),
    [data, value, exaggerate]
  );

  // Keyed by a string signature so new `children` identities (every parent
  // render) keep the same `lines` reference for the chart context.
  const linesSignature = useMemo(
    () => JSON.stringify(extractLiveLineConfigs(children)),
    [children]
  );
  const lines = useMemo(
    () => JSON.parse(linesSignature) as LineConfig[],
    [linesSignature]
  );

  // Leading offset (used in rAF for tooltip)
  const xTickUnitMs = windowMs / (numXTicks - 1);
  const leadingMs = nowOffsetUnits * xTickUnitMs;

  // ---- rAF loop: update frame and tooltip in one place to avoid effect→setState loops ----
  const cursorXRef = useRef<number | null>(null);
  const [tooltipData, setTooltipData] = useState<TooltipData | null>(null);
  const lastFrameCommitRef = useRef(0);
  const committedFrameRef = useRef<AnimFrame>(frame);
  const lastTooltipKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let raf: number;
    const tick = () => {
      const next = nextAnimFrame(
        animRef.current,
        targetRange,
        value,
        lerpSpeed,
        pausedRef.current
      );
      animRef.current = next;

      const heldTime = heldTimeRef.current;
      const nextTooltip = resolveLiveTooltip(
        heldTime === null
          ? cursorXRef.current
          : xAtTime(heldTime, next.now + leadingMs, windowMs, innerWidth),
        innerWidth,
        innerHeight,
        next,
        leadingMs,
        windowMs,
        xTickUnitMs,
        dataRef.current,
        dataKeyRef.current
      );
      const now = performance.now();
      const tooltipKey = liveTooltipKey(nextTooltip, dataKeyRef.current);
      const { commitFrame: frameDue, commitTooltip } = shouldCommitLiveUpdates(
        now,
        lastFrameCommitRef.current,
        tooltipKey,
        lastTooltipKeyRef.current
      );
      const commitFrame =
        frameDue && !isFrameSettled(committedFrameRef.current, next);

      if (!(commitFrame || commitTooltip)) {
        raf = requestAnimationFrame(tick);
        return;
      }

      if (commitFrame) {
        lastFrameCommitRef.current = now;
        committedFrameRef.current = next;
      }
      if (commitTooltip) {
        lastTooltipKeyRef.current = tooltipKey;
      }

      startTransition(() => {
        if (commitFrame) {
          setFrame(next);
        }
        if (commitTooltip) {
          setTooltipData(nextTooltip);
        }
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [
    targetRange,
    value,
    lerpSpeed,
    leadingMs,
    windowMs,
    xTickUnitMs,
    innerWidth,
    innerHeight,
  ]);

  const domainEndMs = frame.now + leadingMs;

  // ---- Scales ----
  const xScale = useMemo(
    () =>
      scaleTime()
        .domain([new Date(domainEndMs - windowMs), new Date(domainEndMs)])
        .range([0, innerWidth]),
    [domainEndMs, windowMs, innerWidth]
  );

  const yScale = useMemo(
    () =>
      scaleLinear()
        .domain([frame.yMin, frame.yMax])
        .nice()
        .range([innerHeight, 0]),
    [frame.yMin, frame.yMax, innerHeight]
  );

  // ---- Build context-compatible data ----
  // Convert LiveLinePoint[] to Record<string, unknown>[] with 2 virtual points:
  // 1. At "now" — the live tip where the dot sits
  // 2. At "now + 1 unit" — a queued point that the line fades into
  const contextData = useMemo(() => {
    const windowStart = domainEndMs - windowMs;
    let startIdx = bisectTime(data, windowStart / 1000, 0);
    if (startIdx > 0) {
      startIdx--;
    }
    const sliced = data.slice(startIdx);
    const records: Record<string, unknown>[] = sliced.map((p) => ({
      date: new Date(p.time * 1000),
      [dataKey]: p.value,
    }));
    // Virtual point 1: the "now" position (where the live dot sits)
    records.push({
      date: new Date(frame.now),
      [dataKey]: frame.displayValue,
    });
    // Virtual point 2: queued ahead (the line extends and fades into this)
    records.push({
      date: new Date(frame.now + xTickUnitMs),
      [dataKey]: frame.displayValue,
    });
    return records;
  }, [
    data,
    frame.now,
    frame.displayValue,
    domainEndMs,
    windowMs,
    dataKey,
    xTickUnitMs,
  ]);

  // ---- X accessor ----
  const xAccessor = useCallback(
    (d: Record<string, unknown>): Date =>
      d.date instanceof Date ? d.date : new Date(d.date as number),
    []
  );

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<SVGGElement>) => {
      const coords = localPoint(event);
      if (!coords) {
        return;
      }
      const x = coords.x - margin.left;
      cursorXRef.current = x >= 0 && x <= innerWidth ? x : null;
    },
    [margin.left, innerWidth]
  );

  const handleMouseLeave = useCallback(() => {
    cursorXRef.current = null;
    lastTooltipKeyRef.current = null;
    setTooltipData(null);
  }, []);

  // Date labels (for ChartTooltip's DateTicker — not used in live but needed for context)
  const dateLabels = useMemo(
    () =>
      lazyLabels(contextData.length, (index) =>
        hmsTimeFmt.format(
          xAccessor(contextData[index] as Record<string, unknown>)
        )
      ),
    [contextData, xAccessor]
  );

  const columnWidth = useMemo(() => {
    if (contextData.length < 2) {
      return 0;
    }
    return innerWidth / (contextData.length - 1);
  }, [innerWidth, contextData.length]);

  const clipExcludedChildren: ReactElement[] = [];
  const underlayChildren: ReactElement[] = [];
  const seriesChildren: ReactElement[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) {
      return;
    }
    if (isClipExcludedComponent(child)) {
      clipExcludedChildren.push(child);
    } else if (isUnderlayComponent(child)) {
      underlayChildren.push(child);
    } else {
      seriesChildren.push(child);
    }
  });

  const referenceAreas = useReferenceAreaConfigs(children);

  const contextValue = useMemo(
    () => ({
      ...DEFAULT_CHART_LIFECYCLE,
      data: contextData,
      renderData: contextData,
      xScale,
      yScale,
      yScales: wrapSingleYScale(yScale),
      width,
      height,
      innerWidth,
      innerHeight,
      margin,
      columnWidth,
      tooltipData,
      setTooltipData,
      containerRef,
      lines,
      referenceAreas,
      isLoaded: true,
      animationDuration: 0,
      xAccessor,
      dateLabels,
    }),
    [
      contextData,
      xScale,
      yScale,
      width,
      height,
      innerWidth,
      innerHeight,
      margin,
      columnWidth,
      tooltipData,
      containerRef,
      lines,
      referenceAreas,
      xAccessor,
      dateLabels,
    ]
  );

  return (
    <ChartProvider value={contextValue}>
      <svg
        aria-hidden="true"
        className="overflow-visible"
        height={height}
        width={width}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions: SVG group for mouse tracking */}
        <g
          onMouseLeave={handleMouseLeave}
          onMouseMove={handleMouseMove}
          style={{ cursor: "crosshair" }}
          transform={`translate(${margin.left},${margin.top})`}
        >
          <rect
            fill="transparent"
            height={innerHeight}
            width={innerWidth}
            x={0}
            y={0}
          />
          {clipExcludedChildren}
          {underlayChildren}
          {seriesChildren}
        </g>
      </svg>
    </ChartProvider>
  );
});

// ---------------------------------------------------------------------------
// Public component
// ---------------------------------------------------------------------------

const LIVE_TABLE_MS = 10_000;

/** `data` as it was at the last tick: a table that never rests can't be read. */
function useSampled(data: LiveLinePoint[], everyMs: number) {
  const [sampled, setSampled] = useState(data);
  const latestRef = useRef(data);
  useEffect(() => {
    latestRef.current = data;
  }, [data]);
  const isEmpty = sampled.length === 0 && data.length === 0;
  useEffect(() => {
    if (isEmpty) {
      return;
    }
    const sample = () => setSampled(latestRef.current);
    sample();
    const id = setInterval(sample, everyMs);
    return () => clearInterval(id);
  }, [everyMs, isEmpty]);
  return sampled;
}

export function LiveLineChart({
  data,
  value,
  dataKey = "value",
  window: windowSecs = 30,
  numXTicks = 5,
  nowOffsetUnits = 0,
  exaggerate = false,
  lerpSpeed = LERP_SPEED,
  margin: marginProp,
  paused = false,
  children: childrenProp,
  accessibility,
  className,
  style,
}: LiveLineChartProps) {
  const children = useResolvedChartChildren(childrenProp);
  const containerRef = useRef<HTMLDivElement>(null);
  const margin = useStableMargin({ ...DEFAULT_MARGIN, ...marginProp });

  const [held, setHeld] = useState<LiveLinePoint[] | null>(null);
  const sampled = useSampled(data, LIVE_TABLE_MS);
  const points = useMemo(() => {
    const source = held ?? sampled;
    const end = source.at(-1)?.time ?? 0;
    return source.filter(({ time }) => time > end - windowSecs + 1);
  }, [held, sampled, windowSecs]);
  const describe = useCallback(
    (text: ChartText) => {
      const clock = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        hourCycle: "h23",
        minute: "2-digit",
        second: "2-digit",
        timeZone: text.timeZone,
      });
      const [column] = seriesColumns([dataKey], text.names);
      return {
        ...describeSeries({
          ...text,
          kind: "Live line chart",
          data: points as unknown as ChartRow[],
          rowKey: "time",
          columns: [{ key: "value", label: column?.label ?? dataKey }],
          formatRow:
            text.formatRow ??
            ((time) => clock.format(new Date(Number(time) * 1000))),
        }),
        note: "Updated every 10 seconds. The chart pauses while you step through it.",
      };
    },
    [dataKey, points]
  );
  const a11y = useChartAccessibility({
    accessibility,
    describe,
    onFocusChange: (isFocused) => setHeld(isFocused ? data : null),
    startsAtEnd: true,
  });
  const heldTimeRef = useRef<number | null>(null);
  useChartPointAt(
    a11y.pointAtRef,
    useCallback(
      (index) => {
        heldTimeRef.current =
          index === null ? null : (points[index]?.time ?? null);
      },
      [points]
    )
  );

  return (
    <LazyMotion features={domAnimation}>
      <div
        className={cn("relative w-full", className)}
        {...a11y.rootProps}
        ref={containerRef}
        style={{ height: 300, touchAction: "none", ...style }}
      >
        <ParentSize debounceTime={10}>
          {({ width, height }) => (
            <LiveLineChartInner
              containerRef={containerRef}
              data={held ?? data}
              dataKey={dataKey}
              exaggerate={exaggerate}
              height={height}
              heldTimeRef={heldTimeRef}
              lerpSpeed={lerpSpeed}
              margin={margin}
              nowOffsetUnits={nowOffsetUnits}
              numXTicks={numXTicks}
              paused={paused || held !== null}
              value={held?.at(-1)?.value ?? value}
              width={width}
              windowSecs={windowSecs}
            >
              {children}
            </LiveLineChartInner>
          )}
        </ParentSize>
        {a11y.layer}
      </div>
      {a11y.table}
    </LazyMotion>
  );
}

export default LiveLineChart;
