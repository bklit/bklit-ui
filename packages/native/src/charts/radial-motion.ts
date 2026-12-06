import { useEffect, useRef } from "react";
import {
  type SharedValue,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { CHART_EASING } from "./motion";

/**
 * Pixel radius per bin, animated on the UI thread: grows out from `base`
 * on mount when `grow` (after `delay`), then morphs between targets over
 * `morphDuration` (0 cuts). Bin-count changes cut instead of morphing.
 */
export function useRadialRadii({
  targets,
  base,
  grow,
  delay,
  duration,
  morphDuration,
}: {
  targets: number[];
  base: number;
  grow: boolean;
  delay: number;
  duration: number;
  morphDuration: number;
}): SharedValue<number[]> {
  const from = useSharedValue(targets);
  const to = useSharedValue(targets);
  const morph = useSharedValue(1);
  const enter = useSharedValue(grow ? 0 : 1);
  const baseValue = useSharedValue(base);

  const first = useRef(true);
  useEffect(() => {
    baseValue.value = base;
    if (first.current) {
      first.current = false;
      return;
    }
    // Start from wherever the morph is now.
    const m = morph.value;
    const current = to.value.map((v, i) => {
      const f = from.value[i] ?? v;
      return f + (v - f) * m;
    });
    from.value = current.length === targets.length ? current : targets;
    to.value = targets;
    morph.value = 0;
    morph.value =
      morphDuration > 0
        ? withTiming(1, { duration: morphDuration, easing: CHART_EASING })
        : 1;
  }, [targets, base, morphDuration, from, to, morph, baseValue]);

  // Mount only: replays remount the chart.
  useEffect(() => {
    if (!grow) {
      return;
    }
    enter.value = withDelay(
      delay,
      withTiming(1, { duration, easing: CHART_EASING })
    );
  }, []);

  return useDerivedValue(() => {
    const m = morph.value;
    const e = enter.value;
    const b = baseValue.value;
    const f = from.value;
    return to.value.map((v, i) => {
      const start = f[i] ?? v;
      const r = start + (v - start) * m;
      return b + (r - b) * e;
    });
  });
}
