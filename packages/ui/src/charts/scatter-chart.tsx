"use client";

import type { Transition } from "motion/react";
import { domAnimation, LazyMotion } from "motion/react";
import {
  Children,
  isValidElement,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { DEFAULT_CHART_ENTER_TRANSITION } from "./animation";
import {
  type ChartAccessibilityProps,
  type ChartPointAtRef,
  useChartAccessibility,
} from "./chart-accessibility";
import {
  defaultScatterColors,
  isNonSeriesChartChild,
  type LineConfig,
  type Margin,
  useStableMargin,
} from "./chart-context";
import { useChartDataOverride } from "./chart-data-override";
import { type ChartText, describeAxisChart } from "./chart-description";
import { useElementSize } from "./chart-parent-size";
import { type ChartPhase, DEFAULT_Y_DOMAIN_TWEEN_MS } from "./chart-phase";
import { Scatter, type ScatterProps } from "./scatter";
import { ScatterChartInner } from "./scatter-chart-shell";
import {
  type ResolvedScatterJitterConfig,
  resolveScatterJitterConfig,
  type ScatterJitter,
} from "./scatter-jitter";
import { useResolvedChartChildren } from "./use-resolved-chart-children";

export interface ScatterChartProps extends ChartAccessibilityProps {
  /** Data array — each item should have a date field and numeric values */
  data: Record<string, unknown>[];
  /** Key in data for the x-axis (date). Default: "date" */
  xDataKey?: string;
  /** Chart margins */
  margin?: Partial<Margin>;
  /** Animation duration in milliseconds. Default: 1100 */
  animationDuration?: number;
  /** CSS easing for clip-reveal. Default: cubic-bezier(0.85, 0, 0.15, 1) */
  animationEasing?: string;
  enterTransition?: Transition;
  revealSignature?: string;
  /** Aspect ratio as "width / height". Default: "2 / 1" */
  aspectRatio?: string;
  /** Additional class name for the container */
  className?: string;
  /** Child components (Scatter, Grid, ChartTooltip, XAxis, etc.) */
  children: ReactNode;
  /**
   * Spread points that share an x value (strip plot). Offsets are deterministic
   * (seeded), so points never jump between renders; tooltips show the original
   * values. `true` = `0.35` band steps horizontally. Default: off
   */
  jitter?: ScatterJitter;
  /**
   * Format x-axis tick and date-pill labels, e.g. short month names for
   * monthly data. Hoist or memoize it to avoid recomputing labels. Default: "Jan 1"
   */
  formatXLabel?: (date: Date) => string;
  onPhaseChange?: (phase: ChartPhase) => void;
  /**
   * When `data` changes after the reveal, tween the y-axis and grid to the
   * new domain while points glide to their new positions. Default: true
   */
  yDomainTween?: boolean;
  /** Duration of the data-change tween in ms. Default: 500 */
  yDomainTweenDuration?: number;
}

const DEFAULT_MARGIN: Margin = { top: 40, right: 40, bottom: 40, left: 40 };

function extractScatterConfigs(children: ReactNode): LineConfig[] {
  const configs: LineConfig[] = [];
  let seriesIndex = 0;

  Children.forEach(children, (child) => {
    if (!isValidElement(child)) {
      return;
    }

    const childType = child.type as {
      displayName?: string;
      name?: string;
    };
    const componentName =
      typeof child.type === "function"
        ? childType.displayName || childType.name || ""
        : "";

    const props = child.props as ScatterProps | undefined;
    const isScatterComponent =
      componentName === "Scatter" ||
      child.type === Scatter ||
      (props &&
        typeof props.dataKey === "string" &&
        props.dataKey.length > 0 &&
        !isNonSeriesChartChild(child));

    if (isScatterComponent && props?.dataKey) {
      const seriesColor =
        defaultScatterColors[seriesIndex % defaultScatterColors.length] ??
        defaultScatterColors[0];
      configs.push({
        dataKey: props.dataKey,
        stroke: props.fill || props.stroke || seriesColor,
        strokeWidth: props.radius ?? 5,
        yAxisId: props.yAxisId,
      });
      seriesIndex += 1;
    }
  });

  return configs;
}

/**
 * Keyed by a string signature so new `children` identities (every parent
 * render) keep the same `lines` reference and skip the scale work.
 */
function useScatterLines(children: ReactNode) {
  const linesSignature = useMemo(
    () => JSON.stringify(extractScatterConfigs(children)),
    [children]
  );
  return useMemo(
    () => JSON.parse(linesSignature) as LineConfig[],
    [linesSignature]
  );
}

interface ChartInnerProps {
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
  jitter: ResolvedScatterJitterConfig | null;
  formatXLabel?: (date: Date) => string;
  onPhaseChange?: (phase: ChartPhase) => void;
  yDomainTween?: boolean;
  yDomainTweenDuration?: number;
}

function ChartInner({
  width,
  height,
  data,
  xDataKey,
  margin,
  animationDuration,
  animationEasing,
  enterTransition,
  revealSignature,
  children,
  containerRef,
  pointAtRef,
  jitter,
  formatXLabel,
  onPhaseChange,
  yDomainTween,
  yDomainTweenDuration,
}: ChartInnerProps) {
  const lines = useScatterLines(children);

  return (
    <ScatterChartInner
      animationDuration={animationDuration}
      animationEasing={animationEasing}
      containerRef={containerRef}
      data={data}
      enterTransition={enterTransition}
      formatXLabel={formatXLabel}
      height={height}
      jitter={jitter}
      lines={lines}
      margin={margin}
      onPhaseChange={onPhaseChange}
      pointAtRef={pointAtRef}
      revealSignature={revealSignature}
      width={width}
      xDataKey={xDataKey}
      yDomainTween={yDomainTween}
      yDomainTweenDuration={yDomainTweenDuration}
    >
      {children}
    </ScatterChartInner>
  );
}

export function ScatterChart({
  data: dataProp,
  xDataKey = "date",
  margin: marginProp,
  animationDuration = 1100,
  animationEasing,
  enterTransition = DEFAULT_CHART_ENTER_TRANSITION,
  revealSignature,
  aspectRatio = "2 / 1",
  className = "",
  children: childrenProp,
  accessibility,
  jitter: jitterProp,
  formatXLabel,
  onPhaseChange,
  yDomainTween = true,
  yDomainTweenDuration = DEFAULT_Y_DOMAIN_TWEEN_MS,
}: ScatterChartProps) {
  const children = useResolvedChartChildren(childrenProp);
  const { data } = useChartDataOverride("ScatterChart", {
    data: dataProp,
  });
  const lines = useScatterLines(children);
  const containerRef = useRef<HTMLDivElement>(null);
  const margin = useStableMargin({ ...DEFAULT_MARGIN, ...marginProp });
  const { width, height } = useElementSize(containerRef, 10);
  // Memo on primitives so inline `jitter={{ ... }}` objects stay stable.
  const resolvedJitter = resolveScatterJitterConfig(jitterProp);
  const hasJitter = resolvedJitter !== null;
  const jitterX = resolvedJitter?.x ?? 0;
  const jitterY = resolvedJitter?.y ?? 0;
  const jitterSeed = resolvedJitter?.seed ?? 0;
  const jitter = useMemo<ResolvedScatterJitterConfig | null>(
    () => (hasJitter ? { x: jitterX, y: jitterY, seed: jitterSeed } : null),
    [hasJitter, jitterX, jitterY, jitterSeed]
  );

  const describe = useCallback(
    (text: ChartText) =>
      describeAxisChart({ data, kind: "Scatter chart", lines, xDataKey }, text),
    [data, lines, xDataKey]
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
        style={{ aspectRatio, touchAction: "none" }}
      >
        {width > 0 && height > 0 ? (
          <ChartInner
            animationDuration={animationDuration}
            animationEasing={animationEasing}
            containerRef={containerRef}
            data={data}
            enterTransition={enterTransition}
            formatXLabel={formatXLabel}
            height={height}
            jitter={jitter}
            margin={margin}
            onPhaseChange={onPhaseChange}
            pointAtRef={a11y.pointAtRef}
            revealSignature={revealSignature}
            width={width}
            xDataKey={xDataKey}
            yDomainTween={yDomainTween}
            yDomainTweenDuration={yDomainTweenDuration}
          >
            {children}
          </ChartInner>
        ) : null}
        {a11y.layer}
      </div>
      {a11y.table}
    </LazyMotion>
  );
}

ScatterChart.displayName = "ScatterChart";

export { Scatter, type ScatterProps } from "./scatter";
export type { ScatterJitter } from "./scatter-jitter";

export default ScatterChart;
