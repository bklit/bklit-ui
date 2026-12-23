"use client";

import { type Transition, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { useChartStable } from "./chart-context";
import { dataMorphTransition, transitionWithDelay } from "./motion-utils";

const SNAP: Transition = { duration: 0 };

export interface ViolinMotion {
  /** `false` with `animate={false}`, reduced motion or a zero duration. */
  moves: boolean;
  /** The entrance is still playing. */
  isRevealing: boolean;
  revealEpoch: number;
  /** Seconds a data change takes; 0 when motion is off. */
  morphSeconds: number;
  /** Staggered like `Bar` on enter, then together with the axis. */
  transitionFor: (index: number) => Transition;
}

/** Enter and data-change transitions shared by the violin layers. */
export function useViolinMotion(animate: boolean): ViolinMotion {
  const {
    data,
    animationDuration,
    enterTransition,
    isLoaded,
    revealEpoch = 0,
    yDomainTweenDuration,
  } = useChartStable();
  const reducedMotion = useReducedMotion() ?? false;
  const moves = animate && !reducedMotion && animationDuration > 0;
  const count = data.length;

  return useMemo(() => {
    const morph = dataMorphTransition(yDomainTweenDuration, moves) ?? SNAP;
    const isRevealing = moves && !isLoaded;
    const stagger = count > 1 ? (animationDuration * 0.4) / 1000 / count : 0;
    const enter = Array.from({ length: isRevealing ? count : 0 }, (_, i) =>
      transitionWithDelay(enterTransition, i * stagger)
    );
    return {
      moves,
      isRevealing,
      revealEpoch,
      morphSeconds: Number((morph as { duration?: number }).duration ?? 0),
      transitionFor: (index) => enter[index] ?? morph,
    };
  }, [
    moves,
    isLoaded,
    revealEpoch,
    count,
    animationDuration,
    enterTransition,
    yDomainTweenDuration,
  ]);
}
