"use client";

import { type MotionValue, m, useTransform } from "motion/react";
import { memo, useCallback, useId, useRef } from "react";
import { arcPath } from "./arc-path";
import { useParticleMark } from "./particle-reveal/context";
import { arcProgressAt } from "./particle-reveal/geometry";
import {
  getRingHitRadii,
  ringCssVars,
  useRingHover,
  useRingStable,
} from "./ring-context";
import { useEnterComplete } from "./use-enter-complete";
import { useHydratedReducedMotion } from "./use-hydrated-reduced-motion";
import { useMountProgress } from "./use-mount-progress";
import { useValueMorph } from "./use-value-morph";

export type RingLineCap = "round" | "butt";

export interface RingProps {
  index: number;
  color?: string;
  /** Progress-arc fill (`url(#…)` for patterns). Default: the ring data's `fill`, then `color` */
  fill?: string;
  animate?: boolean;
  showGlow?: boolean;
  lineCap?: RingLineCap;
}

function ringHoverScale(isHovered: boolean, isPushedOut: boolean): number {
  if (isHovered) {
    return 1.03;
  }
  if (isPushedOut) {
    return 1.02;
  }
  return 1;
}

function RingProgressPath({
  progressComplete,
  progressPath,
  animatedProgressPath,
  color,
  clipped,
}: {
  progressComplete: boolean;
  progressPath: string;
  animatedProgressPath: MotionValue<string>;
  color: string;
  /**
   * Keep the sweep inside the finished arc. A short arc has no room for round
   * caps, so without this it starts as a slab wider than the particles it meets.
   */
  clipped: boolean;
}) {
  const clipId = useId();
  if (progressComplete) {
    if (!progressPath) {
      return null;
    }
    return <path d={progressPath} fill={color} />;
  }
  if (clipped) {
    return (
      <>
        <clipPath id={clipId}>
          <path d={progressPath} />
        </clipPath>
        <m.path
          clipPath={`url(#${clipId})`}
          d={animatedProgressPath}
          fill={color}
        />
      </>
    );
  }
  return <m.path d={animatedProgressPath} fill={color} />;
}

/**
 * After the reveal, a new value tweens the progress arc (and radii); the
 * path is static again once the tween settles.
 */
function useRingProgressMorph({
  progress,
  radii,
  startAngle,
  arcRange,
  lineCap,
  enabled,
}: {
  progress: number;
  radii: { innerRadius: number; outerRadius: number };
  startAngle: number;
  arcRange: number;
  lineCap: RingProps["lineCap"];
  enabled: boolean;
}) {
  const { values, morphing } = useValueMorph(
    [progress, radii.innerRadius, radii.outerRadius],
    { enabled }
  );
  const path = useTransform(values, ([value = 0, inner = 0, outer = 0]) => {
    const currentEndAngle = startAngle + arcRange * value;
    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }
    const corner = lineCap === "round" ? (outer - inner) / 2 : 0;
    return arcPath(inner, outer, startAngle, currentEndAngle, corner);
  });
  return { morphing, path };
}

function RingRestingProgress({
  morph,
  progressPath,
  fill,
}: {
  morph: ReturnType<typeof useRingProgressMorph>;
  progressPath: string;
  fill: string;
}) {
  if (morph.morphing) {
    return <m.path d={morph.path} fill={fill} />;
  }
  return progressPath ? <path d={progressPath} fill={fill} /> : null;
}

/** Forms the progress arc out of particles inside `<ParticleReveal>`; see `useParticleMark`. */
function useRingParticles({
  animate,
  color,
  delay,
  index,
  lineCap,
  progress,
}: {
  animate: boolean;
  color: string;
  delay: number;
  index: number;
  lineCap: RingLineCap;
  progress: number;
}) {
  const { animationKey, endAngle, enterTransition, getRingRadii, startAngle } =
    useRingStable();
  const frameRef = useRef<SVGGElement>(null);
  const lead = useParticleMark({
    kind: "ring",
    enabled: animate,
    delay,
    transition: enterTransition,
    replayKey: animationKey,
    spec: () => {
      const progressEndAngle = startAngle + (endAngle - startAngle) * progress;
      // Same cut-off as the solid arc below, which draws nothing under it.
      if (progressEndAngle <= startAngle + 0.01) {
        return null;
      }
      const { innerRadius, outerRadius } = getRingRadii(index);
      return {
        frame: frameRef.current,
        path: arcPath(
          innerRadius,
          outerRadius,
          startAngle,
          progressEndAngle,
          lineCap === "round" ? (outerRadius - innerRadius) / 2 : 0
        ),
        bounds: [-outerRadius, -outerRadius, outerRadius, outerRadius],
        color,
        progressAt: (x, y) => arcProgressAt(x, y, startAngle, progressEndAngle),
        flow: {
          type: "polar",
          center: [0, 0],
          direction: endAngle >= startAngle ? 1 : -1,
        },
      };
    },
  });
  return { frameRef, lead };
}

export const Ring = memo(function Ring({
  index,
  color: colorProp,
  fill: fillProp,
  animate = true,
  showGlow = true,
  lineCap = "round",
}: RingProps) {
  const {
    data,
    getColor,
    getRingRadii,
    startAngle,
    endAngle,
    enterTransition,
    enterStaggerScale,
    animationKey,
    baseInnerRadius,
    strokeWidth,
    ringGap,
  } = useRingStable();
  const { hoveredIndex, setHoveredIndex } = useRingHover();
  const reducedMotion = useHydratedReducedMotion();

  const expandDelay = index * 0.08 * enterStaggerScale;
  const expandProgress = useMountProgress(
    enterTransition,
    expandDelay,
    `${animationKey}-expand-${index}`
  );
  const expandComplete = useEnterComplete(expandProgress);

  const ringData = data[index];
  const progress = ringData ? ringData.value / ringData.maxValue : 0;
  const color = colorProp || getColor(index);
  const progressFill = fillProp ?? ringData?.fill ?? color;

  const progressDelay = (0.6 + index * 0.1) * enterStaggerScale;
  const particles = useRingParticles({
    animate,
    // A pattern or gradient has no single colour to give the particles.
    color: progressFill.startsWith("url(") ? color : progressFill,
    delay: progressDelay,
    index,
    lineCap,
    progress,
  });
  const progressMount = useMountProgress(
    enterTransition,
    progressDelay + particles.lead,
    `${animationKey}-progress-${index}`
  );
  const progressComplete = useEnterComplete(progressMount);

  const arcRange = endAngle - startAngle;

  const animatedProgressPath = useTransform(progressMount, (v) => {
    if (!ringData) {
      return "";
    }
    const currentEndAngle = startAngle + arcRange * progress * v;
    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }
    const radii = getRingRadii(index);
    const corner =
      lineCap === "round" ? (radii.outerRadius - radii.innerRadius) / 2 : 0;
    return arcPath(
      radii.innerRadius,
      radii.outerRadius,
      startAngle,
      currentEndAngle,
      corner
    );
  });

  const enterScale = useTransform(expandProgress, [0, 1], [0, 1]);

  const morph = useRingProgressMorph({
    arcRange,
    enabled: animate && expandComplete && progressComplete,
    lineCap,
    progress,
    radii: getRingRadii(index),
    startAngle,
  });

  const handleMouseEnter = useCallback(
    () => setHoveredIndex(index),
    [index, setHoveredIndex]
  );
  const handleMouseLeave = useCallback(
    () => setHoveredIndex(null),
    [setHoveredIndex]
  );

  if (!ringData) {
    return null;
  }

  const { innerRadius, outerRadius } = getRingRadii(index);

  const isHovered = hoveredIndex === index;
  const isFaded = hoveredIndex !== null && hoveredIndex !== index;
  const isPushedOut = hoveredIndex !== null && hoveredIndex < index;

  const cornerRadius =
    lineCap === "round" ? (outerRadius - innerRadius) / 2 : 0;
  const bgPath = arcPath(
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    cornerRadius
  );
  const progressEndAngle = startAngle + arcRange * progress;
  const progressPath =
    progressEndAngle <= startAngle + 0.01
      ? ""
      : arcPath(
          innerRadius,
          outerRadius,
          startAngle,
          progressEndAngle,
          cornerRadius
        );

  const hoverScale = ringHoverScale(isHovered, isPushedOut);
  const layerOpacity = isFaded ? 0.35 : 1;
  const enterDone =
    !animate || reducedMotion || (expandComplete && progressComplete);

  const groupStyle = {
    transformOrigin: "0px 0px",
    filter: showGlow && isHovered ? `drop-shadow(0 0 12px ${color})` : "none",
  };

  // Static hit band (does not scale with hover) so the pointer can't fall
  // off the edge of a growing ring and flicker between hover states.
  const hitRadii = getRingHitRadii(
    index,
    baseInnerRadius,
    strokeWidth,
    ringGap
  );
  const hitboxPath = arcPath(
    hitRadii.innerRadius,
    hitRadii.outerRadius,
    startAngle,
    endAngle,
    0
  );
  const hitbox = (
    // biome-ignore lint/a11y/noStaticElementInteractions: SVG path used as hover hitbox for visualization
    <path
      d={hitboxPath}
      fill="transparent"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ cursor: "pointer" }}
    />
  );

  if (enterDone) {
    return (
      <g ref={particles.frameRef}>
        {hitbox}
        <m.g
          animate={{ scale: hoverScale, opacity: layerOpacity }}
          initial={false}
          pointerEvents="none"
          style={groupStyle}
          transition={{
            scale: { type: "spring", stiffness: 400, damping: 25 },
            opacity: { duration: 0.15 },
          }}
        >
          <path d={bgPath} fill={ringCssVars.ringBackground} />
          <RingRestingProgress
            fill={progressFill}
            morph={morph}
            progressPath={progressPath}
          />
        </m.g>
      </g>
    );
  }

  if (!expandComplete) {
    return (
      <g ref={particles.frameRef}>
        {hitbox}
        <m.g
          pointerEvents="none"
          style={{
            ...groupStyle,
            scale: enterScale,
            opacity: layerOpacity,
          }}
        >
          <path d={bgPath} fill={ringCssVars.ringBackground} />
        </m.g>
        {/* Particles land at the ring's final size and fade on schedule, so
            the solid arc can't wait for the track to finish growing. */}
        {particles.lead > 0 ? (
          <g opacity={layerOpacity} pointerEvents="none">
            <RingProgressPath
              animatedProgressPath={animatedProgressPath}
              clipped
              color={progressFill}
              progressComplete={progressComplete}
              progressPath={progressPath}
            />
          </g>
        ) : null}
      </g>
    );
  }

  return (
    <g ref={particles.frameRef}>
      {hitbox}
      <m.g
        animate={{ scale: hoverScale, opacity: layerOpacity }}
        initial={false}
        pointerEvents="none"
        style={groupStyle}
        transition={{
          scale: { type: "spring", stiffness: 400, damping: 25 },
          opacity: { duration: 0.15 },
        }}
      >
        <path d={bgPath} fill={ringCssVars.ringBackground} />
        <RingProgressPath
          animatedProgressPath={animatedProgressPath}
          clipped={particles.lead > 0}
          color={progressFill}
          progressComplete={progressComplete}
          progressPath={progressPath}
        />
      </m.g>
    </g>
  );
});

Ring.displayName = "Ring";

export default Ring;
