"use client";

import { bisector, extent } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";
import type { Transition } from "motion/react";
import { domAnimation, LazyMotion } from "motion/react";
import {
  Children,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { describeCandles } from "./candlestick-description";
import {
  type ChartAccessibilityProps,
  type ChartPointAtRef,
  useChartAccessibility,
} from "./chart-accessibility";
import {
  isClipExcludedComponent,
  isPostOverlayComponent,
  isUnderlayComponent,
  renderableChartChild,
  resolveChartChildElement,
} from "./chart-child-passthrough";
import {
  ChartProvider,
  type LineConfig,
  type Margin,
  useStableMargin,
} from "./chart-context";
import { useChartDataOverride } from "./chart-data-override";
import type { ChartText } from "./chart-description";
import { shortDateFmt } from "./chart-formatters";
import { ParentSize } from "./chart-parent-size";
import {
  DEFAULT_CHART_LIFECYCLE,
  DEFAULT_Y_DOMAIN_TWEEN_MS,
} from "./chart-phase";
import { ChartPointer } from "./chart-pointer";
import {
  decimateOhlcData,
  maxRenderPointsForWidth,
} from "./decimate-time-series";
import { useReferenceAreaConfigs } from "./reference-area-config";
import { useAnimatedYDomains } from "./use-animated-y-domains";
import { useChartInteraction } from "./use-chart-interaction";
import { useResolvedChartChildren } from "./use-resolved-chart-children";
import { DEFAULT_Y_AXIS_ID, wrapSingleYScale } from "./y-axis-scales";
import type { YDomain } from "./y-domain-utils";

export interface OHLCDataPoint {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface CandlestickChartProps extends ChartAccessibilityProps {
  /** OHLC data array */
  data: OHLCDataPoint[];
  /** Key in data for the x-axis (date). Default: "date" */
  xDataKey?: string;
  /** Chart margins */
  margin?: Partial<Margin>;
  /** Animation duration in milliseconds. Default: 1500 */
  animationDuration?: number;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Signature of motion URL state — triggers enter replay when it changes. */
  revealSignature?: string;
  /** Aspect ratio as "width / height". Default: "2 / 1" */
  aspectRatio?: string;
  /** Additional class name for the container */
  className?: string;
  /** Inline styles for the container (e.g. { height: 320 }) */
  style?: React.CSSProperties;
  /** Gap between candles as fraction of slot width (0–1). Default: 0.2. Ignored when candleWidth is set. */
  candleGap?: number;
  /** Fixed candle body width in pixels. If set, overrides candleGap. */
  candleWidth?: number;
  /** When set, xScale uses this domain instead of deriving from data. Use with brush so main chart and strip share the same scale. */
  xDomain?: [Date, Date];
  /** When xDomain is set, use this as the number of slots for scale padding (e.g. full data length). */
  xDomainSlotCount?: number;
  /** Child components (Candlestick, Grid, XAxis, YAxis, ChartTooltip, etc.) */
  children: ReactNode;
  /**
   * When `data` changes after the reveal, tween the price axis and grid to
   * the new domain while candles morph to their new size. Default: true
   */
  yDomainTween?: boolean;
  /** Duration of the data-change tween in ms. Default: 500 */
  yDomainTweenDuration?: number;
}

const DEFAULT_MARGIN: Margin = { top: 40, right: 40, bottom: 40, left: 40 };

interface ChartInnerProps {
  width: number;
  height: number;
  data: Record<string, unknown>[];
  xDataKey: string;
  margin: Margin;
  animationDuration: number;
  enterTransition?: Transition;
  revealSignature?: string;
  candleGap: number;
  candleWidthProp?: number;
  xDomain?: [Date, Date];
  xDomainSlotCount?: number;
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  pointAtRef: ChartPointAtRef;
  yDomainTween: boolean;
  yDomainTweenDuration: number;
}

function ChartInner(props: ChartInnerProps) {
  const { width, height } = props;
  if (width < 10 || height < 10) {
    return null;
  }
  return <ChartCore {...props} />;
}

const ChartCore = memo(function ChartCore({
  width,
  height,
  data,
  xDataKey,
  margin,
  animationDuration,
  enterTransition,
  revealSignature = "",
  candleGap,
  candleWidthProp,
  xDomain,
  xDomainSlotCount,
  children,
  containerRef,
  pointAtRef,
  yDomainTween,
  yDomainTweenDuration,
}: ChartInnerProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [revealEpoch, setRevealEpoch] = useState(1);

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xAccessor = useCallback(
    (d: Record<string, unknown>): Date => {
      const value = d[xDataKey];
      return value instanceof Date ? value : new Date(value as string | number);
    },
    [xDataKey]
  );

  const bisectDate = useMemo(
    () => bisector<Record<string, unknown>, Date>((d) => xAccessor(d)).left,
    [xAccessor]
  );

  const slotCount =
    xDomain && xDomainSlotCount != null ? xDomainSlotCount : data.length;
  const slotWidth = innerWidth / Math.max(slotCount, 1);
  const xScale = useMemo(() => {
    const [dataMin = 0, dataMax = dataMin] = xDomain
      ? []
      : extent(data, (d) => xAccessor(d).getTime());
    const minTime = xDomain ? xDomain[0].getTime() : dataMin;
    const maxTime = xDomain ? xDomain[1].getTime() : dataMax;
    const padding = slotWidth / 2;
    return scaleTime()
      .domain([minTime, maxTime])
      .range([padding, innerWidth - padding]);
  }, [innerWidth, data, xAccessor, slotWidth, xDomain]);

  const targetYScale = useMemo(() => {
    let minVal = Number.POSITIVE_INFINITY;
    let maxVal = Number.NEGATIVE_INFINITY;
    for (const d of data) {
      const low = d.low as number | undefined;
      const high = d.high as number | undefined;
      if (typeof low === "number" && low < minVal) {
        minVal = low;
      }
      if (typeof high === "number" && high > maxVal) {
        maxVal = high;
      }
    }
    if (minVal === Number.POSITIVE_INFINITY) {
      minVal = 0;
    }
    if (maxVal === Number.NEGATIVE_INFINITY) {
      maxVal = 100;
    }
    const padding = (maxVal - minVal) * 0.05 || 1;
    return scaleLinear()
      .domain([minVal - padding, maxVal + padding])
      .nice()
      .range([innerHeight, 0]);
  }, [innerHeight, data]);

  const columnWidth = slotWidth;
  const bandWidth = candleWidthProp ?? slotWidth * (1 - candleGap);

  const lines: LineConfig[] = useMemo(
    () => [
      { dataKey: "close", stroke: "var(--chart-line-primary)", strokeWidth: 0 },
    ],
    []
  );

  const renderData = useMemo(
    () => decimateOhlcData(data, maxRenderPointsForWidth(innerWidth)),
    [data, innerWidth]
  );

  const dateLabels = useMemo(
    () => data.map((d) => shortDateFmt.format(xAccessor(d))),
    [data, xAccessor]
  );

  // Replay the reveal when motion settings change. Adjusted during render
  // ("store previous props in state") instead of setState in an effect, so a
  // replay costs one render rather than a commit plus a cascading re-render.
  const [revealKey, setRevealKey] = useState({
    animationDuration,
    revealSignature,
  });
  if (
    revealKey.animationDuration !== animationDuration ||
    revealKey.revealSignature !== revealSignature
  ) {
    setRevealKey({ animationDuration, revealSignature });
    setRevealEpoch((n) => n + 1);
    setIsLoaded(false);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: revealSignature
  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), animationDuration);
    return () => clearTimeout(timer);
  }, [animationDuration, revealSignature]);

  // Data changes after the reveal tween the price domain (grid, axis labels,
  // tooltip); candles lay out on the settled scale (`yDomainTargetByAxis`)
  // and morph there with Motion.
  const targetDomainsByAxis = useMemo(
    () => ({
      [DEFAULT_Y_AXIS_ID]: targetYScale.domain() as YDomain,
    }),
    [targetYScale]
  );
  const animatedDomainsByAxis = useAnimatedYDomains({
    chartPhase: isLoaded ? "ready" : "revealing",
    durationMs: yDomainTweenDuration,
    enabled: yDomainTween,
    skeletonByAxis: targetDomainsByAxis,
    targetByAxis: targetDomainsByAxis,
    tweenOnTargetChange: yDomainTween,
  });
  const animatedDomain = animatedDomainsByAxis[DEFAULT_Y_AXIS_ID];
  const yScale = useMemo(
    () =>
      animatedDomain
        ? targetYScale.copy().domain(animatedDomain)
        : targetYScale,
    [animatedDomain, targetYScale]
  );
  const yScales = useMemo(() => wrapSingleYScale(yScale), [yScale]);

  const { hoverStore, interactionHandlers, interactionStyle } =
    useChartInteraction({
      xScale,
      yScale,
      yScales,
      data,
      lines,
      margin,
      xAccessor,
      bisectDate,
      canInteract: isLoaded,
    });

  // Candles read hover through the merged context value, so this chart
  // re-renders on hover (unlike the time-series shell).
  const { tooltipData, setTooltipData, selection, clearSelection } =
    useSyncExternalStore(
      hoverStore.subscribe,
      hoverStore.getSnapshot,
      hoverStore.getSnapshot
    );

  const hoveredCandleIndex = tooltipData?.index ?? null;

  const isDefsComponent = (child: ReactElement): boolean => {
    const displayName =
      (child.type as { displayName?: string })?.displayName ||
      (child.type as { name?: string })?.name ||
      "";
    return (
      displayName.includes("Gradient") ||
      displayName.includes("Pattern") ||
      displayName === "LinearGradient" ||
      displayName === "RadialGradient" ||
      displayName === "Lines" ||
      displayName === "PatternLines"
    );
  };

  const defsChildren: ReactElement[] = [];
  const clipExcludedChildren: ReactElement[] = [];
  const underlayChildren: ReactElement[] = [];
  const preOverlayChildren: ReactElement[] = [];
  const postOverlayChildren: ReactElement[] = [];
  Children.forEach(children, (rawChild) => {
    if (!isValidElement(rawChild)) {
      return;
    }
    const child = renderableChartChild(rawChild);
    const resolvedChild = resolveChartChildElement(rawChild);
    if (isDefsComponent(resolvedChild)) {
      defsChildren.push(child);
    } else if (isPostOverlayComponent(resolvedChild)) {
      postOverlayChildren.push(child);
    } else if (isClipExcludedComponent(resolvedChild)) {
      clipExcludedChildren.push(child);
    } else if (isUnderlayComponent(resolvedChild)) {
      underlayChildren.push(child);
    } else {
      preOverlayChildren.push(child);
    }
  });

  const referenceAreas = useReferenceAreaConfigs(children);

  const contextValue = useMemo(
    () => ({
      ...DEFAULT_CHART_LIFECYCLE,
      data,
      renderData,
      xScale,
      yScale,
      yScales,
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
      isLoaded,
      animationDuration,
      enterTransition,
      revealEpoch,
      xAccessor,
      dateLabels,
      selection: selection ?? null,
      clearSelection,
      bandWidth,
      hoveredCandleIndex,
      xDomain,
      yDomainTweenDuration,
      yDomainTargetByAxis: targetDomainsByAxis,
    }),
    [
      xDomain,
      yDomainTweenDuration,
      targetDomainsByAxis,
      data,
      renderData,
      xScale,
      yScale,
      yScales,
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
      isLoaded,
      animationDuration,
      enterTransition,
      revealEpoch,
      xAccessor,
      dateLabels,
      selection,
      clearSelection,
      bandWidth,
      hoveredCandleIndex,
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
        <defs>
          {/* Default vertical gradients for positive/negative candles (--chart-positive / --chart-negative) */}
          <linearGradient id="candlestick-positive" x1="0" x2="0" y1="1" y2="0">
            <stop
              offset="0%"
              stopColor="var(--chart-positive, var(--color-emerald-500))"
            />
            <stop
              offset="100%"
              stopColor="var(--chart-positive, var(--color-emerald-500))"
            />
          </linearGradient>
          <linearGradient id="candlestick-negative" x1="0" x2="0" y1="1" y2="0">
            <stop
              offset="0%"
              stopColor="var(--chart-negative, var(--color-red-500))"
            />
            <stop
              offset="100%"
              stopColor="var(--chart-negative, var(--color-red-500))"
            />
          </linearGradient>
          {defsChildren}
        </defs>
        <rect fill="transparent" height={height} width={width} x={0} y={0} />
        <g
          {...interactionHandlers}
          style={interactionStyle}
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
          {preOverlayChildren}
          {postOverlayChildren}
        </g>
      </svg>
      <ChartPointer pointAtRef={pointAtRef} />
    </ChartProvider>
  );
});

export function CandlestickChart({
  data: dataProp,
  xDataKey = "date",
  margin: marginProp,
  animationDuration = 1100,
  enterTransition,
  revealSignature,
  aspectRatio = "2 / 1",
  className = "",
  style,
  candleGap = 0.2,
  candleWidth,
  xDomain,
  xDomainSlotCount,
  children: childrenProp,
  accessibility,
  yDomainTween = true,
  yDomainTweenDuration = DEFAULT_Y_DOMAIN_TWEEN_MS,
}: CandlestickChartProps) {
  const children = useResolvedChartChildren(childrenProp);
  const { data } = useChartDataOverride("CandlestickChart", {
    data: dataProp,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const margin = useStableMargin({ ...DEFAULT_MARGIN, ...marginProp });
  const dataAsRecords = data as unknown as Record<string, unknown>[];

  const describe = useCallback(
    (text: ChartText) => describeCandles(data, xDataKey, text),
    [data, xDataKey]
  );
  const a11y = useChartAccessibility({
    accessibility,
    describe,
  });

  return (
    <LazyMotion features={domAnimation}>
      <div
        className={cn("relative w-full", className)}
        {...a11y.rootProps}
        ref={containerRef}
        style={{ aspectRatio, touchAction: "none", ...style }}
      >
        <ParentSize debounceTime={10}>
          {({ width, height }) => (
            <ChartInner
              animationDuration={animationDuration}
              candleGap={candleGap}
              candleWidthProp={candleWidth}
              containerRef={containerRef}
              data={dataAsRecords}
              enterTransition={enterTransition}
              height={height}
              margin={margin}
              pointAtRef={a11y.pointAtRef}
              revealSignature={revealSignature}
              width={width}
              xDataKey={xDataKey}
              xDomain={xDomain}
              xDomainSlotCount={xDomainSlotCount}
              yDomainTween={yDomainTween}
              yDomainTweenDuration={yDomainTweenDuration}
            >
              {children}
            </ChartInner>
          )}
        </ParentSize>
        {a11y.layer}
      </div>
      {a11y.table}
    </LazyMotion>
  );
}

CandlestickChart.displayName = "CandlestickChart";

export default CandlestickChart;
