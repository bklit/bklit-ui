"use client";

import { bisector } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";
import type { Transition } from "motion/react";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEFAULT_ANIMATION_EASING } from "./animation";
import type { ChartPointAtRef } from "./chart-accessibility";
import {
  isClipExcludedComponent,
  isPostOverlayComponent,
  isUnderlayComponent,
  resolveLazyChartChild,
} from "./chart-child-passthrough";
import {
  type ChartContextValue,
  ChartProvider,
  type LineConfig,
  type Margin,
} from "./chart-context";
import { isGradientDefComponent, isPatternDefComponent } from "./chart-defs";
import { lazyLabels, shortDateFmt } from "./chart-formatters";
import {
  type ChartPhase,
  DEFAULT_CHART_LIFECYCLE,
  DEFAULT_Y_DOMAIN_TWEEN_MS,
} from "./chart-phase";
import { ChartPointer } from "./chart-pointer";
import { useReferenceAreaConfigs } from "./reference-area-config";
import {
  minDistinctStepRatio,
  type ResolvedScatterJitterConfig,
  ScatterJitterContext,
  type ScatterJitterOffsets,
  scatterJitterRangePadding,
} from "./scatter-jitter";
import { useAnimatedYDomains } from "./use-animated-y-domains";
import { useScatterChartInteraction } from "./use-scatter-chart-interaction";
import { buildYScalesForLines, getPrimaryYScale } from "./y-axis-scales";
import type { YDomain } from "./y-domain-utils";

export interface ScatterChartInnerProps {
  width: number;
  height: number;
  data: Record<string, unknown>[];
  xDataKey: string;
  margin: Margin;
  animationDuration: number;
  animationEasing?: string;
  enterTransition?: Transition;
  revealSignature?: string;
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  pointAtRef: ChartPointAtRef;
  lines: LineConfig[];
  /** X-axis tick / date-pill label formatter. Default: "Jan 1" */
  formatXLabel?: (date: Date) => string;
  /** Resolved jitter config (see `ScatterChart` `jitter`). */
  jitter?: ResolvedScatterJitterConfig | null;
  onPhaseChange?: (phase: ChartPhase) => void;
  /** Tween the y-domain when `data` changes after the reveal. Default: true */
  yDomainTween?: boolean;
  yDomainTweenDuration?: number;
}

export function ScatterChartInner({
  width,
  height,
  data,
  xDataKey,
  margin,
  animationDuration,
  animationEasing = DEFAULT_ANIMATION_EASING,
  enterTransition,
  revealSignature = "",
  children,
  containerRef,
  pointAtRef,
  lines,
  jitter = null,
  formatXLabel,
  onPhaseChange,
  yDomainTween = true,
  yDomainTweenDuration = DEFAULT_Y_DOMAIN_TWEEN_MS,
}: ScatterChartInnerProps) {
  // A zero-duration reveal is loaded from the first render, so static charts
  // don't re-render (cursor / interaction wiring) after their first paint.
  const [isLoaded, setIsLoaded] = useState(() => animationDuration <= 0);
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

  const baseRangePadding = useMemo(() => {
    if (lines.length === 0) {
      return 12;
    }
    const maxRadius = Math.max(...lines.map((line) => line.strokeWidth ?? 5));
    return maxRadius + 10;
  }, [lines]);

  const stepRatio = useMemo(
    () =>
      jitter && jitter.x > 0
        ? minDistinctStepRatio(data.map((d) => xAccessor(d).getTime()))
        : 0,
    [data, jitter, xAccessor]
  );

  const xRangePadding = scatterJitterRangePadding(
    baseRangePadding,
    innerWidth,
    stepRatio,
    jitter?.x ?? 0
  );

  const xScale = useMemo(() => {
    const dates = data.map((d) => xAccessor(d));
    const minTime = Math.min(...dates.map((d) => d.getTime()));
    const maxTime = Math.max(...dates.map((d) => d.getTime()));

    return scaleTime<number>()
      .range([
        xRangePadding,
        Math.max(xRangePadding, innerWidth - xRangePadding),
      ])
      .domain([minTime, maxTime]);
  }, [innerWidth, data, xAccessor, xRangePadding]);

  const jitterOffsets = useMemo<ScatterJitterOffsets | null>(() => {
    if (!jitter) {
      return null;
    }
    const plotWidth = Math.max(0, innerWidth - 2 * xRangePadding);
    return {
      x: (jitter.x / 2) * plotWidth * stepRatio,
      y: jitter.y,
      seed: jitter.seed,
    };
  }, [jitter, innerWidth, xRangePadding, stepRatio]);

  const columnWidth = useMemo(() => {
    if (data.length < 2) {
      return 0;
    }
    return innerWidth / (data.length - 1);
  }, [innerWidth, data.length]);

  const targetYScales = useMemo(
    () =>
      buildYScalesForLines({
        lines,
        data,
        innerHeight,
        resolveDomain: (dataKeys) => {
          let maxValue = 0;
          for (const d of data) {
            for (const key of dataKeys) {
              const value = d[key];
              if (typeof value === "number" && value > maxValue) {
                maxValue = value;
              }
            }
          }
          const top = maxValue <= 0 ? 100 : maxValue * 1.1;
          return [0, top];
        },
      }),
    [innerHeight, data, lines]
  );

  // Data changes after the reveal tween the y-domain (grid, axis labels,
  // tooltip); points sit on the settled scale (`yDomainTargetByAxis`) and
  // glide there with a CSS transform transition.
  const targetDomainsByAxis = useMemo(() => {
    const domains: Record<string, YDomain> = {};
    for (const [axisId, scale] of Object.entries(targetYScales)) {
      domains[axisId] = scale.domain() as YDomain;
    }
    return domains;
  }, [targetYScales]);
  const animatedDomainsByAxis = useAnimatedYDomains({
    chartPhase: isLoaded ? "ready" : "revealing",
    durationMs: yDomainTweenDuration,
    enabled: yDomainTween,
    skeletonByAxis: targetDomainsByAxis,
    targetByAxis: targetDomainsByAxis,
    tweenOnTargetChange: yDomainTween,
  });
  const yScales = useMemo(() => {
    if (animatedDomainsByAxis === targetDomainsByAxis) {
      return targetYScales;
    }
    const scales: typeof targetYScales = {};
    for (const [axisId, scale] of Object.entries(targetYScales)) {
      const domain = animatedDomainsByAxis[axisId];
      scales[axisId] = domain ? scale.copy().domain(domain) : scale;
    }
    return scales;
  }, [animatedDomainsByAxis, targetDomainsByAxis, targetYScales]);

  const yScale = getPrimaryYScale(
    yScales,
    scaleLinear<number>().range([innerHeight, 0]).domain([0, 100])
  );

  const dateLabels = useMemo(
    () =>
      lazyLabels(data.length, (index) => {
        const date = xAccessor(data[index] as Record<string, unknown>);
        return formatXLabel ? formatXLabel(date) : shortDateFmt.format(date);
      }),
    [data, xAccessor, formatXLabel]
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
    setIsLoaded(animationDuration <= 0);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: revealSignature
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, animationDuration);
    return () => clearTimeout(timer);
  }, [animationDuration, revealSignature]);

  useEffect(() => {
    onPhaseChange?.(isLoaded ? "ready" : "revealing");
  }, [isLoaded, onPhaseChange]);

  const canInteract = isLoaded;

  const {
    tooltipData,
    setTooltipData,
    selection,
    clearSelection,
    interactionHandlers,
    interactionStyle,
  } = useScatterChartInteraction({
    xScale,
    yScale: yScale as ChartContextValue["yScale"],
    yScales: yScales as ChartContextValue["yScales"],
    data,
    lines,
    margin,
    xAccessor,
    bisectDate,
    canInteract,
    jitter: jitterOffsets,
  });

  const referenceAreas = useReferenceAreaConfigs(children);

  if (width < 10 || height < 10) {
    return null;
  }

  const defsChildren: ReactElement[] = [];
  const clipExcludedChildren: ReactElement[] = [];
  const underlayChildren: ReactElement[] = [];
  const preOverlayChildren: ReactElement[] = [];
  const postOverlayChildren: ReactElement[] = [];

  Children.forEach(children, (rawChild) => {
    if (!isValidElement(rawChild)) {
      return;
    }
    const child = resolveLazyChartChild(rawChild);

    if (isGradientDefComponent(child)) {
      defsChildren.push(child);
    } else if (isPatternDefComponent(child)) {
      preOverlayChildren.push(child);
    } else if (isPostOverlayComponent(child)) {
      postOverlayChildren.push(child);
    } else if (isClipExcludedComponent(child)) {
      clipExcludedChildren.push(child);
    } else if (isUnderlayComponent(child)) {
      underlayChildren.push(child);
    } else {
      preOverlayChildren.push(child);
    }
  });

  const contextValue: ChartContextValue = {
    ...DEFAULT_CHART_LIFECYCLE,
    data,
    renderData: data,
    xScale: xScale as ChartContextValue["xScale"],
    yScale: yScale as ChartContextValue["yScale"],
    yScales: yScales as ChartContextValue["yScales"],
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
    animationEasing,
    enterTransition,
    revealEpoch,
    xAccessor,
    dateLabels,
    selection,
    clearSelection,
    nearestPointHover: jitterOffsets !== null,
    yDomainTweenDuration,
    yDomainTargetByAxis: targetDomainsByAxis,
  };

  return (
    <ChartProvider value={contextValue}>
      <ScatterJitterContext.Provider value={jitterOffsets}>
        <svg
          aria-hidden="true"
          className="overflow-visible"
          height={height}
          width={width}
        >
          {defsChildren.length > 0 && <defs>{defsChildren}</defs>}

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
      </ScatterJitterContext.Provider>
      <ChartPointer pointAtRef={pointAtRef} />
    </ChartProvider>
  );
}
