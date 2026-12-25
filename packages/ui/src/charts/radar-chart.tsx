"use client";

import { scaleLinear } from "d3-scale";
import type { Transition } from "motion/react";
import { domAnimation, LazyMotion } from "motion/react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  type ChartAccessibilityProps,
  type ChartPointAtRef,
  useChartAccessibility,
  useChartPointAt,
} from "./chart-accessibility";
import { useChartDataOverride } from "./chart-data-override";
import type { ChartText } from "./chart-description";
import { ParentSize } from "./chart-parent-size";
import {
  createRadarInteractionController,
  defaultRadarColors,
  isPointInPolygon,
  type RadarContextValue,
  type RadarData,
  type RadarMetric,
  type RadarPointerEventLike,
  RadarProvider,
} from "./radar-context";
import { describeRadar } from "./radar-description";

export interface RadarChartProps extends ChartAccessibilityProps {
  /** Data array - each item represents a data series (polygon) */
  data: RadarData[];
  /** Metrics to display on the radar */
  metrics: RadarMetric[];
  /** Chart size in pixels. If not provided, uses parent container size */
  size?: number;
  /** Number of concentric grid circles. Default: 5 */
  levels?: number;
  /** Margin around the chart. Default: 60 */
  margin?: number;
  /** Enable animations. Default: true */
  animate?: boolean;
  /** Enter animation budget in ms. Default: 1100 */
  enterDurationMs?: number;
  /** Scales stagger timing (1 = default). */
  staggerScale?: number;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Changes when motion settings change — replays enter animations. */
  motionReplayKey?: string;
  /** Controlled hover state - index of hovered area */
  hoveredIndex?: number | null;
  /** Callback when hover state changes */
  onHoverChange?: (index: number | null) => void;
  /** Delay in ms before switching hover when another radar is already active. Default: 350 */
  hoverChangeDelayMs?: number;
  /** Lock radar activation on point click until leaving the chart or clicking another point. Default: true */
  lockOnPointClick?: boolean;
  /** Callback when a radar data point is clicked */
  onPointClick?: (index: number, metricKey: string) => void;
  /** Additional class name for the container */
  className?: string;
  /** Child components (RadarGrid, RadarAxis, RadarLabels, RadarArea) */
  children: ReactNode;
}

interface RadarChartInnerProps {
  pointAtRef: ChartPointAtRef;
  width: number;
  height: number;
  data: RadarData[];
  metrics: RadarMetric[];
  levels: number;
  margin: number;
  animate: boolean;
  enterDurationMs: number;
  staggerScale: number;
  enterTransition?: Transition;
  motionReplayKey: string;
  children: ReactNode;
  hoveredIndexProp?: number | null;
  onHoverChange?: (index: number | null) => void;
  hoverChangeDelayMs: number;
  lockOnPointClick: boolean;
  onPointClickProp?: (index: number, metricKey: string) => void;
}

function RadarChartInner({
  pointAtRef,
  width,
  height,
  data,
  metrics,
  levels,
  margin,
  animate,
  enterDurationMs,
  staggerScale,
  enterTransition,
  motionReplayKey,
  children,
  hoveredIndexProp,
  onHoverChange,
  hoverChangeDelayMs,
  lockOnPointClick,
  onPointClickProp,
}: RadarChartInnerProps) {
  const [internalHoveredIndex, setInternalHoveredIndex] = useState<
    number | null
  >(null);

  // Use controlled or uncontrolled hover state
  const isControlled = hoveredIndexProp !== undefined;
  const hoveredIndex = isControlled ? hoveredIndexProp : internalHoveredIndex;
  const setHoveredIndex = useCallback(
    (index: number | null) => {
      if (isControlled) {
        onHoverChange?.(index);
      } else {
        setInternalHoveredIndex(index);
      }
    },
    [isControlled, onHoverChange]
  );

  const setHoveredIndexRef = useRef(setHoveredIndex);
  setHoveredIndexRef.current = setHoveredIndex;

  const activeIndexRef = useRef<number | null>(hoveredIndex);
  activeIndexRef.current = hoveredIndex;

  const svgRef = useRef<SVGSVGElement | null>(null);

  const initialHoverChangeDelayMsRef = useRef(hoverChangeDelayMs);
  const initialLockOnPointClickRef = useRef(lockOnPointClick);

  const controller = useMemo(
    () =>
      createRadarInteractionController({
        onActiveChange: (index) => {
          activeIndexRef.current = index;
          setHoveredIndexRef.current(index);
        },
        switchDelayMs: initialHoverChangeDelayMsRef.current,
        lockOnPointClick: initialLockOnPointClickRef.current,
      }),
    []
  );

  useEffect(() => {
    controller.setSwitchDelayMs(hoverChangeDelayMs);
  }, [controller, hoverChangeDelayMs]);

  useEffect(() => {
    controller.setLockOnPointClick(lockOnPointClick);
  }, [controller, lockOnPointClick]);

  const prevHoveredIndexPropRef = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    if (!isControlled) {
      return;
    }
    if (prevHoveredIndexPropRef.current !== hoveredIndexProp) {
      prevHoveredIndexPropRef.current = hoveredIndexProp;
      controller.syncActiveIndex(hoveredIndexProp ?? null);
    }
  }, [controller, hoveredIndexProp, isControlled]);

  useEffect(() => () => controller.dispose(), [controller]);

  useChartPointAt(
    pointAtRef,
    useCallback(
      (index) => {
        controller.syncActiveIndex(index);
        setHoveredIndex(index);
      },
      [controller, setHoveredIndex]
    )
  );

  const [pointSeriesIndices, setPointSeriesIndices] = useState<number[]>([]);
  const registerPointSeries = useCallback((index: number, enabled: boolean) => {
    setPointSeriesIndices((prev) => {
      const hasIndex = prev.includes(index);
      if (enabled === hasIndex) {
        return prev;
      }
      if (enabled) {
        return [...prev, index].sort((a, b) => a - b);
      }
      return prev.filter((item) => item !== index);
    });
  }, []);

  // Use the smaller dimension
  const size = Math.min(width, height);
  const radius = (size - margin * 2) / 2;

  // Scale for converting values (0-100) to radius
  const yScale = useCallback(
    (value: number) => {
      const scale = scaleLinear<number>().domain([0, 100]).range([0, radius]);
      return scale(value) ?? 0;
    },
    [radius]
  );

  // Get angle for a metric index (rotated so first metric is at top)
  const getAngle = useCallback(
    (metricIndex: number) => {
      const step = (Math.PI * 2) / metrics.length;
      const angleOffset = -Math.PI / 2; // Rotate so first axis is at top
      return metricIndex * step + angleOffset;
    },
    [metrics.length]
  );

  // Get x,y position for a metric at a given value
  const getPointPosition = useCallback(
    (metricIndex: number, value: number) => {
      const angle = getAngle(metricIndex);
      const r = yScale(value);
      return {
        x: r * Math.cos(angle),
        y: r * Math.sin(angle),
      };
    },
    [getAngle, yScale]
  );

  const isPointerInsideActive = useCallback(
    (event?: RadarPointerEventLike) => {
      const active = activeIndexRef.current;
      const svg = svgRef.current;
      if (active === null || !svg || !event) {
        return false;
      }
      const activeData = data[active];
      if (!activeData || metrics.length < 3) {
        return false;
      }
      const rect = svg.getBoundingClientRect();
      const scaleX = rect.width > 0 ? size / rect.width : 1;
      const scaleY = rect.height > 0 ? size / rect.height : 1;
      const localX = (event.clientX - rect.left) * scaleX - size / 2;
      const localY = (event.clientY - rect.top) * scaleY - size / 2;
      const polygon = metrics.map((metric, i) => {
        const pos = getPointPosition(i, activeData.values[metric.key] ?? 0);
        return { x: pos.x * 1.05, y: pos.y * 1.05 };
      });
      return isPointInPolygon({ x: localX, y: localY }, polygon);
    },
    [data, getPointPosition, metrics, size]
  );

  const onAreaEnter = useCallback(
    (index: number, event?: RadarPointerEventLike) =>
      controller.enterArea(index, isPointerInsideActive(event)),
    [controller, isPointerInsideActive]
  );
  const onAreaLeave = useCallback(
    (index: number, event?: RadarPointerEventLike) =>
      controller.leaveArea(index, isPointerInsideActive(event)),
    [controller, isPointerInsideActive]
  );
  const onPointEnter = useCallback(
    (index: number) => controller.enterPoint(index),
    [controller]
  );
  const onPointLeave = useCallback(
    (index: number, event?: RadarPointerEventLike) =>
      controller.leavePoint(index, isPointerInsideActive(event)),
    [controller, isPointerInsideActive]
  );
  const onPointClickPropRef = useRef(onPointClickProp);
  onPointClickPropRef.current = onPointClickProp;

  const handlePointClick = useCallback(
    (index: number, metricKey: string) => {
      controller.clickPoint(index);
      onPointClickPropRef.current?.(index, metricKey);
    },
    [controller]
  );
  const handleChartMouseMove = useCallback(
    (event: RadarPointerEventLike) => {
      controller.updatePointer(isPointerInsideActive(event));
    },
    [controller, isPointerInsideActive]
  );
  const handleChartMouseLeave = useCallback(
    () => controller.leaveChart(),
    [controller]
  );

  // Get color for a data index
  const getColor = useCallback(
    (index: number) => {
      const item = data[index];
      if (item?.color) {
        return item.color;
      }
      return defaultRadarColors[index % defaultRadarColors.length] as string;
    },
    [data]
  );

  // Early return if dimensions not ready
  if (size < 10) {
    return null;
  }

  const pointHitRadius = Math.min(
    18,
    Math.max(8, Math.ceil(radius * 0.05) + 6)
  );

  const contextValue: RadarContextValue = {
    data,
    metrics,
    size,
    radius,
    levels,
    hoveredIndex,
    setHoveredIndex,
    onAreaEnter,
    onAreaLeave,
    animate,
    enterDurationMs,
    staggerScale,
    enterTransition,
    motionReplayKey,
    getColor,
    getAngle,
    getPointPosition,
    yScale,
    registerPointSeries,
  };

  return (
    <RadarProvider value={contextValue}>
      <svg
        aria-hidden="true"
        data-radar-active={hoveredIndex === null ? undefined : hoveredIndex}
        data-radar-chart=""
        height={size}
        onMouseLeave={handleChartMouseLeave}
        onMouseMove={handleChartMouseMove}
        ref={svgRef}
        style={{ overflow: "visible" }}
        width={size}
      >
        {/* Same transform string visx Group emitted (note the space). */}
        <g transform={`translate(${size / 2}, ${size / 2})`}>
          {children}
          {pointSeriesIndices.length > 0 && (
            <g className="radar-point-hits">
              {pointSeriesIndices.map((seriesIndex) => {
                const seriesData = data[seriesIndex];
                if (!seriesData) {
                  return null;
                }
                return (
                  <g key={`radar-point-hits-${seriesIndex}`}>
                    {metrics.map((metric, metricIndex) => {
                      const value = seriesData.values[metric.key] ?? 0;
                      const pos = getPointPosition(metricIndex, value);
                      return (
                        // biome-ignore lint/a11y/noStaticElementInteractions: SVG circle used as hover/click hitbox inside aria-hidden chart
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          fill="transparent"
                          key={metric.key}
                          onClick={(event) => {
                            event.stopPropagation();
                            handlePointClick(seriesIndex, metric.key);
                          }}
                          onMouseEnter={() => onPointEnter(seriesIndex)}
                          onMouseLeave={(event) =>
                            onPointLeave(seriesIndex, event)
                          }
                          r={pointHitRadius}
                          style={{ cursor: "pointer" }}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </g>
          )}
        </g>
      </svg>
    </RadarProvider>
  );
}

export function RadarChart({
  data: dataProp,
  metrics: metricsProp,
  size: fixedSize,
  levels = 5,
  margin = 60,
  animate = true,
  enterDurationMs = 1100,
  staggerScale = 1,
  enterTransition,
  motionReplayKey = "",
  className = "",
  hoveredIndex,
  onHoverChange,
  hoverChangeDelayMs = 350,
  lockOnPointClick = true,
  onPointClick,
  children,
  accessibility,
}: RadarChartProps) {
  const { data, metrics } = useChartDataOverride("RadarChart", {
    data: dataProp,
    metrics: metricsProp,
  });
  const describe = useCallback(
    (text: ChartText) => describeRadar(data, metrics, text),
    [data, metrics]
  );
  const a11y = useChartAccessibility({ accessibility, describe });

  // If fixed size is provided, use it directly
  if (fixedSize) {
    return (
      <LazyMotion features={domAnimation}>
        <div
          className={cn("relative flex items-center justify-center", className)}
          {...a11y.rootProps}
          style={{ width: fixedSize, height: fixedSize }}
        >
          <RadarChartInner
            animate={animate}
            data={data}
            enterDurationMs={enterDurationMs}
            enterTransition={enterTransition}
            height={fixedSize}
            hoverChangeDelayMs={hoverChangeDelayMs}
            hoveredIndexProp={hoveredIndex}
            levels={levels}
            lockOnPointClick={lockOnPointClick}
            margin={margin}
            metrics={metrics}
            motionReplayKey={motionReplayKey}
            onHoverChange={onHoverChange}
            onPointClickProp={onPointClick}
            pointAtRef={a11y.pointAtRef}
            staggerScale={staggerScale}
            width={fixedSize}
          >
            {children}
          </RadarChartInner>
          {a11y.layer}
        </div>
        {a11y.table}
      </LazyMotion>
    );
  }

  // Otherwise use ParentSize for responsive sizing
  return (
    <LazyMotion features={domAnimation}>
      <div
        className={cn("relative aspect-square w-full", className)}
        {...a11y.rootProps}
      >
        <ParentSize debounceTime={10}>
          {({ width, height }) => (
            <RadarChartInner
              animate={animate}
              data={data}
              enterDurationMs={enterDurationMs}
              enterTransition={enterTransition}
              height={height}
              hoverChangeDelayMs={hoverChangeDelayMs}
              hoveredIndexProp={hoveredIndex}
              levels={levels}
              lockOnPointClick={lockOnPointClick}
              margin={margin}
              metrics={metrics}
              motionReplayKey={motionReplayKey}
              onHoverChange={onHoverChange}
              onPointClickProp={onPointClick}
              pointAtRef={a11y.pointAtRef}
              staggerScale={staggerScale}
              width={width}
            >
              {children}
            </RadarChartInner>
          )}
        </ParentSize>
        {a11y.layer}
      </div>
      {a11y.table}
    </LazyMotion>
  );
}

export default RadarChart;
