"use client";

import {
  defaultScatterColors,
  useChartStable,
  useYScale,
} from "@bklitui/ui/charts/chart-context";
import {
  scatterJitterOffset,
  useScatterJitter,
} from "@bklitui/ui/charts/scatter-jitter";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  type EntranceSettings,
  easingCss,
  pointRandom,
  staggerCurve,
} from "./lab-config";

/**
 * Lab fork of `Scatter` (packages/ui/src/charts/scatter.tsx) — markers only,
 * with a configurable entrance. Unlike production it never swaps to a
 * different marker tree when the chart reports `isLoaded`, so a dot can't be
 * cut off mid-animation; the lab sets the chart's `animationDuration` to the
 * full entrance instead.
 */

export interface DotTiming {
  start: number;
  end: number;
}

export interface LabScatterProps {
  dataKey: string;
  radius?: number;
  strokeWidth?: number;
  ringGap?: number;
  fill?: string;
  settings: EntranceSettings;
  seed: number;
  /** 0.1–1; applied as WAAPI playbackRate so scrub times stay in real ms. */
  speed: number;
  /** Freeze every dot at this time (ms into the entrance); null = play. */
  hold: number | null;
  onTimeline?: (dataKey: string, timings: DotTiming[]) => void;
}

const FADE_EASE = "cubic-bezier(0.33, 1, 0.68, 1)";

function applyPlayback(
  animations: Animation[],
  speed: number,
  hold: number | null
) {
  for (const a of animations) {
    a.playbackRate = speed;
    if (hold === null) {
      if (a.playState === "paused") {
        a.play();
      }
    } else {
      a.pause();
      a.currentTime = hold;
    }
  }
}

export function LabScatter({
  dataKey,
  radius = 5,
  strokeWidth = 0,
  ringGap = 2,
  fill,
  settings,
  seed,
  speed,
  hold,
  onTimeline,
}: LabScatterProps) {
  const {
    data,
    xScale,
    xAccessor,
    lines,
    innerWidth,
    innerHeight,
    revealEpoch,
  } = useChartStable();
  const jitter = useScatterJitter();
  const seriesIndex = Math.max(
    0,
    lines.findIndex((line) => line.dataKey === dataKey)
  );
  const yScale = useYScale(lines[seriesIndex]?.yAxisId);
  const color =
    fill ??
    defaultScatterColors[seriesIndex % defaultScatterColors.length] ??
    defaultScatterColors[0];

  const points = useMemo(() => {
    const raw = data.flatMap((d, index) => {
      const value = d[dataKey];
      if (typeof value !== "number") {
        return [];
      }
      const offset = jitter
        ? scatterJitterOffset(jitter, index, seriesIndex)
        : { x: 0, y: 0 };
      return [
        {
          index,
          cx: (xScale(xAccessor(d)) ?? 0) + offset.x,
          cy: (yScale(value) ?? 0) + offset.y,
        },
      ];
    });
    return raw;
  }, [data, dataKey, jitter, seriesIndex, xScale, xAccessor, yScale]);

  const timings = useMemo<DotTiming[]>(() => {
    const s = settings;
    const origins = {
      center: { x: innerWidth / 2, y: innerHeight / 2 },
      left: { x: 0, y: innerHeight / 2 },
      "bottom-left": { x: 0, y: innerHeight },
    };
    const origin = origins[s.radialOrigin];
    const maxDist = Math.max(
      1,
      Math.hypot(
        Math.max(origin.x, innerWidth - origin.x),
        Math.max(origin.y, innerHeight - origin.y)
      )
    );
    return points.map((p) => {
      const r = pointRandom(seed, seriesIndex, p.index);
      let o: number;
      switch (s.order) {
        case "radial":
          o = Math.hypot(p.cx - origin.x, p.cy - origin.y) / maxDist;
          break;
        case "y":
          o = 1 - p.cy / Math.max(1, innerHeight);
          break;
        case "random":
          o = r;
          break;
        case "together":
          o = 0;
          break;
        default:
          o = p.cx / Math.max(1, innerWidth);
      }
      o = Math.min(1, Math.max(0, o));
      if (s.order !== "random" && s.order !== "together") {
        o = (1 - s.orderJitter) * o + s.orderJitter * r;
      }
      const start = staggerCurve(s.staggerShape, o) * s.spread;
      return { start, end: start + s.duration };
    });
  }, [points, settings, seed, seriesIndex, innerWidth, innerHeight]);

  const groupRef = useRef<SVGGElement>(null);
  const latest = useRef({
    points,
    timings,
    settings,
    innerHeight,
    speed,
    hold,
  });
  latest.current = { points, timings, settings, innerHeight, speed, hold };
  const animationsRef = useRef<Animation[]>([]);

  // Replays on reveal epoch / data only (the lab remounts on knob changes);
  // everything else is read from `latest`.
  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) {
      return;
    }
    const {
      points: pts,
      timings: tms,
      settings: s,
      innerHeight: h,
    } = latest.current;
    const easing = easingCss(s.easing, s.bounce);
    const overshoots = s.easing === "spring" || s.easing === "out-back";
    const fadeEasing = overshoots ? FADE_EASE : easing;
    const nodes = group.querySelectorAll<SVGGElement>("g[data-enter]");
    const animations: Animation[] = [];
    nodes.forEach((node, i) => {
      const p = pts[i];
      const t = tms[i];
      if (!(p && t)) {
        return;
      }
      const dy = (s.fromBaseline ? h - p.cy : 0) + s.offsetY;
      if (dy !== 0 || s.scaleFrom !== 1) {
        animations.push(
          node.animate(
            [
              { transform: `translate(0px, ${dy}px) scale(${s.scaleFrom})` },
              { transform: "translate(0px, 0px) scale(1)" },
            ],
            {
              delay: t.start,
              duration: s.duration,
              easing,
              fill: "backwards",
            }
          )
        );
      }
      const from: Keyframe = { opacity: s.opacityFrom };
      const to: Keyframe = { opacity: 1 };
      if (s.blur > 0) {
        from.filter = `blur(${s.blur}px)`;
        to.filter = "blur(0px)";
      }
      animations.push(
        node.animate([from, to], {
          delay: t.start,
          duration: Math.max(16, s.duration * s.fadeRatio),
          easing: fadeEasing,
          fill: "backwards",
        })
      );
    });
    animationsRef.current = animations;
    applyPlayback(animations, latest.current.speed, latest.current.hold);
    return () => {
      for (const a of animations) {
        a.cancel();
      }
    };
  }, [revealEpoch, points]);

  useLayoutEffect(() => {
    applyPlayback(animationsRef.current, speed, hold);
  }, [speed, hold]);

  useLayoutEffect(() => {
    onTimeline?.(dataKey, timings);
  }, [onTimeline, dataKey, timings]);

  const ringR = radius + ringGap + strokeWidth / 2;
  return (
    <g ref={groupRef}>
      {points.map((p) => (
        <g key={p.index} transform={`translate(${p.cx}, ${p.cy})`}>
          <g data-enter="">
            <circle fill={color} r={radius} />
            {strokeWidth > 0 ? (
              <circle
                fill="none"
                r={ringR}
                stroke={color}
                strokeWidth={strokeWidth}
              />
            ) : null}
          </g>
        </g>
      ))}
    </g>
  );
}

LabScatter.displayName = "Scatter";
