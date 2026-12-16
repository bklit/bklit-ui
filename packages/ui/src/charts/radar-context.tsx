"use client";

import type { Transition } from "motion/react";
import { createContext, type ReactNode, useContext, useMemo } from "react";

// CSS variable references for radar chart theming
export const radarCssVars = {
  background: "var(--chart-background)",
  foreground: "var(--chart-foreground)",
  foregroundMuted: "var(--chart-foreground-muted)",
  label: "var(--chart-label, oklch(0.65 0.01 260))",
  grid: "var(--chart-grid)",
  border: "var(--border)",
  // Default radar colors from chart palette
  area1: "var(--chart-1)",
  area2: "var(--chart-2)",
  area3: "var(--chart-3)",
  area4: "var(--chart-4)",
  area5: "var(--chart-5)",
};

// Default radar color palette
export const defaultRadarColors = [
  radarCssVars.area1,
  radarCssVars.area2,
  radarCssVars.area3,
  radarCssVars.area4,
  radarCssVars.area5,
];

export interface RadarMetric {
  /** Unique key for the metric */
  key: string;
  /** Display label for the metric */
  label: string;
}

export interface RadarData {
  /** Display label for this data series */
  label: string;
  /** Color for this data series (defaults to chart-1 through chart-5) */
  color?: string;
  /** Metric values (key -> value, normalized 0-100) */
  values: Record<string, number>;
}

export interface RadarPointPosition {
  x: number;
  y: number;
}

export function isPointInPolygon(
  point: RadarPointPosition,
  polygon: readonly RadarPointPosition[]
): boolean {
  if (polygon.length < 3) {
    return false;
  }
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const pi = polygon[i];
    const pj = polygon[j];
    if (!(pi && pj)) {
      continue;
    }
    const intersects =
      pi.y > point.y !== pj.y > point.y &&
      point.x < ((pj.x - pi.x) * (point.y - pi.y)) / (pj.y - pi.y) + pi.x;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

export interface RadarInteractionController {
  syncActiveIndex: (index: number | null) => void;
  setSwitchDelayMs: (delayMs: number) => void;
  setLockOnPointClick: (enabled: boolean) => void;
  enterArea: (index: number, isInsideActive?: boolean) => void;
  leaveArea: (index: number, isInsideActive?: boolean) => void;
  enterPoint: (index: number) => void;
  leavePoint: (index: number, isInsideActive?: boolean) => void;
  updatePointer: (isInsideActive: boolean) => void;
  clickPoint: (index: number) => void;
  leaveChart: () => void;
  dispose: () => void;
}

/** Coordinates radar hover switching, active-polygon containment, and point-click locking. */
export function createRadarInteractionController({
  onActiveChange,
  switchDelayMs = 350,
  lockOnPointClick = true,
}: {
  onActiveChange: (index: number | null) => void;
  switchDelayMs?: number;
  lockOnPointClick?: boolean;
}): RadarInteractionController {
  let switchDelayMsCurrent = Math.max(0, switchDelayMs);
  let lockOnPointClickCurrent = lockOnPointClick;
  let activeIndex: number | null = null;
  let lockedIndex: number | null = null;
  let pendingIndex: number | null = null;
  let hoveredAreaIndex: number | null = null;
  let hoveredPointIndex: number | null = null;
  let lastInsideActive = false;
  let switchTimer: ReturnType<typeof setTimeout> | null = null;
  let leaveTimer: ReturnType<typeof setTimeout> | null = null;

  function clearSwitchTimer() {
    if (switchTimer !== null) {
      globalThis.clearTimeout(switchTimer);
      switchTimer = null;
    }
    pendingIndex = null;
  }

  function clearLeaveTimer() {
    if (leaveTimer !== null) {
      globalThis.clearTimeout(leaveTimer);
      leaveTimer = null;
    }
  }

  function setActive(next: number | null) {
    if (activeIndex === next) {
      return;
    }
    activeIndex = next;
    onActiveChange(next);
  }

  function scheduleSwitch(index: number) {
    if (switchDelayMsCurrent === 0) {
      clearSwitchTimer();
      setActive(index);
      return;
    }

    if (pendingIndex === index && switchTimer !== null) {
      return;
    }

    clearSwitchTimer();
    pendingIndex = index;
    switchTimer = globalThis.setTimeout(() => {
      switchTimer = null;
      const target = pendingIndex;
      pendingIndex = null;
      if (lockedIndex === null && target !== null) {
        setActive(target);
      }
    }, switchDelayMsCurrent);
  }

  function handleHoverEnter(
    index: number,
    source: "area" | "point",
    isInsideActive: boolean
  ) {
    clearLeaveTimer();

    if (lockedIndex !== null) {
      return;
    }

    if (activeIndex === null) {
      clearSwitchTimer();
      setActive(index);
      return;
    }

    if (activeIndex === index) {
      clearSwitchTimer();
      return;
    }

    if (source === "area" && isInsideActive) {
      if (hoveredPointIndex === null) {
        clearSwitchTimer();
      }
      return;
    }

    scheduleSwitch(index);
  }

  function scheduleLeaveCheck() {
    if (lockedIndex !== null) {
      return;
    }
    clearLeaveTimer();
    leaveTimer = globalThis.setTimeout(() => {
      leaveTimer = null;
      if (lockedIndex !== null) {
        return;
      }
      if (hoveredPointIndex !== null) {
        handleHoverEnter(hoveredPointIndex, "point", lastInsideActive);
        return;
      }
      if (lastInsideActive) {
        clearSwitchTimer();
        return;
      }
      if (hoveredAreaIndex !== null) {
        handleHoverEnter(hoveredAreaIndex, "area", false);
        return;
      }
      clearSwitchTimer();
      setActive(null);
    }, 0);
  }

  return {
    syncActiveIndex(index: number | null) {
      activeIndex = index;
      if (index === null) {
        lockedIndex = null;
        clearSwitchTimer();
      } else if (lockedIndex !== null && lockedIndex !== index) {
        lockedIndex = null;
      }
    },
    setSwitchDelayMs(delayMs: number) {
      switchDelayMsCurrent = Math.max(0, delayMs);
    },
    setLockOnPointClick(enabled: boolean) {
      lockOnPointClickCurrent = enabled;
      if (!enabled && lockedIndex !== null) {
        lockedIndex = null;
      }
    },
    enterArea(index: number, isInsideActive = false) {
      hoveredAreaIndex = index;
      lastInsideActive = isInsideActive;
      handleHoverEnter(index, "area", isInsideActive);
    },
    leaveArea(index: number, isInsideActive = false) {
      if (hoveredAreaIndex === index) {
        hoveredAreaIndex = null;
      }
      lastInsideActive = isInsideActive;
      scheduleLeaveCheck();
    },
    enterPoint(index: number) {
      hoveredPointIndex = index;
      handleHoverEnter(index, "point", true);
    },
    leavePoint(index: number, isInsideActive = false) {
      if (hoveredPointIndex === index) {
        hoveredPointIndex = null;
      }
      lastInsideActive = isInsideActive;
      scheduleLeaveCheck();
    },
    updatePointer(isInsideActive: boolean) {
      lastInsideActive = isInsideActive;
      if (
        lockedIndex !== null ||
        activeIndex === null ||
        hoveredPointIndex !== null
      ) {
        return;
      }
      if (isInsideActive) {
        clearSwitchTimer();
        return;
      }
      if (hoveredAreaIndex !== null && hoveredAreaIndex !== activeIndex) {
        scheduleSwitch(hoveredAreaIndex);
        return;
      }
      if (hoveredAreaIndex === null) {
        clearSwitchTimer();
        setActive(null);
      }
    },
    clickPoint(index: number) {
      if (!lockOnPointClickCurrent) {
        return;
      }
      clearLeaveTimer();
      clearSwitchTimer();
      lockedIndex = index;
      setActive(index);
    },
    leaveChart() {
      hoveredAreaIndex = null;
      hoveredPointIndex = null;
      lastInsideActive = false;
      clearLeaveTimer();
      clearSwitchTimer();
      lockedIndex = null;
      setActive(null);
    },
    dispose() {
      clearLeaveTimer();
      clearSwitchTimer();
    },
  };
}

export interface RadarPointerEventLike {
  clientX: number;
  clientY: number;
}

export interface RadarHoverContextValue {
  hoveredIndex: number | null;
  setHoveredIndex: (index: number | null) => void;
  onAreaEnter?: (index: number, event?: RadarPointerEventLike) => void;
  onAreaLeave?: (index: number, event?: RadarPointerEventLike) => void;
}

export interface RadarStableContextValue {
  // Data
  data: RadarData[];
  metrics: RadarMetric[];

  // Dimensions
  size: number;
  radius: number;
  levels: number;

  // Animation
  animate: boolean;
  /** Total enter animation budget in ms */
  enterDurationMs: number;
  /** Scales stagger delays between grid / campaigns / metrics */
  staggerScale: number;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Changes when motion settings change — replays enter animations. */
  motionReplayKey: string;

  // Computed helpers
  getColor: (index: number) => string;
  getAngle: (metricIndex: number) => number;
  getPointPosition: (
    metricIndex: number,
    value: number
  ) => { x: number; y: number };
  yScale: (value: number) => number;
  registerPointSeries?: (index: number, enabled: boolean) => void;
}

export type RadarContextValue = RadarStableContextValue &
  RadarHoverContextValue;

const RadarStableContext = createContext<RadarStableContextValue | null>(null);
const RadarHoverContext = createContext<RadarHoverContextValue | null>(null);

export function RadarProvider({
  children,
  value,
}: {
  children: ReactNode;
  value: RadarContextValue;
}) {
  const stable = useMemo<RadarStableContextValue>(
    () => ({
      data: value.data,
      metrics: value.metrics,
      size: value.size,
      radius: value.radius,
      levels: value.levels,
      animate: value.animate,
      enterDurationMs: value.enterDurationMs,
      staggerScale: value.staggerScale,
      enterTransition: value.enterTransition,
      motionReplayKey: value.motionReplayKey,
      getColor: value.getColor,
      getAngle: value.getAngle,
      getPointPosition: value.getPointPosition,
      yScale: value.yScale,
      registerPointSeries: value.registerPointSeries,
    }),
    [
      value.data,
      value.metrics,
      value.size,
      value.radius,
      value.levels,
      value.animate,
      value.enterDurationMs,
      value.staggerScale,
      value.enterTransition,
      value.motionReplayKey,
      value.getColor,
      value.getAngle,
      value.getPointPosition,
      value.yScale,
      value.registerPointSeries,
    ]
  );

  const hover = useMemo<RadarHoverContextValue>(
    () => ({
      hoveredIndex: value.hoveredIndex,
      setHoveredIndex: value.setHoveredIndex,
      onAreaEnter: value.onAreaEnter,
      onAreaLeave: value.onAreaLeave,
    }),
    [
      value.hoveredIndex,
      value.setHoveredIndex,
      value.onAreaEnter,
      value.onAreaLeave,
    ]
  );

  return (
    <RadarStableContext.Provider value={stable}>
      <RadarHoverContext.Provider value={hover}>
        {children}
      </RadarHoverContext.Provider>
    </RadarStableContext.Provider>
  );
}

export function useRadarStable(): RadarStableContextValue {
  const context = useContext(RadarStableContext);
  if (!context) {
    throw new Error(
      "useRadarStable must be used within a RadarProvider. " +
        "Make sure your component is wrapped in <RadarChart>."
    );
  }
  return context;
}

export function useRadarHover(): RadarHoverContextValue {
  const context = useContext(RadarHoverContext);
  if (!context) {
    throw new Error(
      "useRadarHover must be used within a RadarProvider. " +
        "Make sure your component is wrapped in <RadarChart>."
    );
  }
  return context;
}

export function useRadar(): RadarContextValue {
  return { ...useRadarStable(), ...useRadarHover() };
}

export default RadarStableContext;
