"use client";

// Hero drawing for /recipes: "One chart, many recipes" (plotter wireframe,
// compact view: no text inside the SVG, 1px non-scaling strokes).
//
// A construction skeleton (axes, ticks, dashed drop guides, a peak dimension,
// the series between open nodes) holds still while real gallery recipes are
// laid over it as wireframe overlays:
// Grid lines → Hatched backdrop → Dot matrix → Range band → Forecast
// projection. Each change: the outgoing recipe fades (700 ms) while the next
// is drawn in left to right behind a faint pen line (1.2 s), both ease-in-out;
// then it holds for 3 s so it can be read. The caption names the recipe.
// Geometry lives in recipe-reel-geometry.ts; this file only writes opacity
// and clip widths through refs, once per frame.
//
// The whole drawing plane sways in 3D (CSS keyframes `recipes-sway`, transform
// only, 18 s round trip): about 20° of yaw, a few degrees of pitch. The recipe
// overlay sits on its own SVG 12px in front of the skeleton, so the two layers
// part slightly as it turns. The caption stays flat, outside the plane.
//
// Reduced motion and the server render show the Hatched backdrop frame with no
// sway, and the loop starts on that same frame, so nothing swaps after
// hydration. The loop and the sway pause off-screen and in background tabs.
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  axes,
  bandBounds,
  bandFill,
  bandWhiskers,
  dimension,
  drops,
  forecast,
  forecastEnd,
  forecastGuides,
  forecastTick,
  grid,
  hatch,
  MATRIX_R,
  matrixPoints,
  NODE_R,
  nodes,
  peakGuide,
  RECIPES,
  REEL_VIEWBOX,
  RING_R,
  STILL_INDEX,
  series,
  ticks,
} from "./recipe-reel-geometry";

const TIMING = { wipe: 1200, fade: 700, hold: 3000 };
const STEP = TIMING.wipe + TIMING.hold;
const LOOP = STEP * RECIPES.length;
/** Start on the still's hold so the first frame matches the server render. */
const START = STILL_INDEX * STEP + TIMING.wipe;

const VB = REEL_VIEWBOX;
const VIEWBOX = `${VB.x} ${VB.y} ${VB.w} ${VB.h}`;
const NS = "non-scaling-stroke" as const;
/** Non-scaling strokes measure dashes in screen px (plotter compact rule). */
const DASH = "2 2";

const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Pose {
  index: number;
  /** 0..1: how far the current recipe has been drawn in. */
  wipe: number;
  /** 0..1: opacity of the previous recipe while it fades out. */
  previous: number;
}

function poseAt(elapsed: number): Pose {
  const t = ((elapsed % LOOP) + LOOP) % LOOP;
  const index = Math.floor(t / STEP);
  const local = t - index * STEP;
  return {
    index,
    wipe: easeInOut(clamp01(local / TIMING.wipe)),
    previous: 1 - easeInOut(clamp01(local / TIMING.fade)),
  };
}

/**
 * One wireframe overlay per recipe, in RECIPES order, laid over the fixed
 * skeleton. Only the Range band carries the drawing's one highlight.
 */
const LAYERS = [
  <g key="grid">
    <path d={grid} opacity={0.14} vectorEffect={NS} />
  </g>,
  <g key="hatch">
    <path d={hatch} opacity={0.18} vectorEffect={NS} />
  </g>,
  <g key="matrix" opacity={0.32}>
    {matrixPoints.map(([cx, cy]) => (
      <circle
        cx={cx}
        cy={cy}
        key={`${cx}-${cy}`}
        r={MATRIX_R}
        vectorEffect={NS}
      />
    ))}
    {nodes.map(([cx, cy]) => (
      <circle cx={cx} cy={cy} key={cx} r={RING_R} vectorEffect={NS} />
    ))}
  </g>,
  <g key="band">
    <path d={bandFill} fill="currentColor" fillOpacity={0.055} stroke="none" />
    <path
      d={bandBounds}
      opacity={0.32}
      strokeDasharray={DASH}
      vectorEffect={NS}
    />
    <path d={bandWhiskers} opacity={0.32} vectorEffect={NS} />
  </g>,
  <g key="forecast">
    <path
      d={forecast}
      opacity={0.32}
      strokeDasharray={DASH}
      vectorEffect={NS}
    />
    <path
      d={forecastGuides}
      opacity={0.14}
      strokeDasharray={DASH}
      vectorEffect={NS}
    />
    <path d={forecastTick} opacity={0.32} vectorEffect={NS} />
    <circle
      cx={forecastEnd[0]}
      cy={forecastEnd[1]}
      opacity={0.32}
      r={NODE_R}
      vectorEffect={NS}
    />
  </g>,
];

export function RecipesTreatmentsIllustration({
  className,
}: {
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(SVGGElement | null)[]>([]);
  const clipRefs = useRef<(SVGRectElement | null)[]>([]);
  const penRef = useRef<SVGPathElement>(null);
  const [index, setIndex] = useState<number>(STILL_INDEX);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let shown: number = STILL_INDEX;

    const apply = ({ index: current, wipe, previous }: Pose) => {
      const prev = (current - 1 + RECIPES.length) % RECIPES.length;
      layerRefs.current.forEach((layer, i) => {
        let opacity = 0;
        if (i === current) {
          opacity = 1;
        } else if (i === prev) {
          opacity = previous;
        }
        layer?.setAttribute("opacity", opacity.toFixed(3));
      });
      clipRefs.current.forEach((rect, i) => {
        const width = i === current ? wipe * VB.w : VB.w;
        rect?.setAttribute("width", width.toFixed(2));
      });
      const x = (VB.x + wipe * VB.w).toFixed(2);
      penRef.current?.setAttribute("d", `M${x} ${VB.y + 8}V${VB.y + VB.h - 8}`);
      penRef.current?.setAttribute(
        "opacity",
        (0.32 * Math.sin(Math.PI * wipe)).toFixed(3)
      );
      if (current !== shown) {
        shown = current;
        setIndex(current);
      }
    };

    let raf = 0;
    let last: number | null = null;
    let elapsed = START;
    let inView = false;

    const tick = (now: number) => {
      elapsed += last == null ? 0 : now - last;
      last = now;
      apply(poseAt(elapsed));
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const visible = inView && !document.hidden;
      planeRef.current?.style.setProperty(
        "animation-play-state",
        visible ? "running" : "paused"
      );
      const run = visible && !motion.matches;
      if (run && !raf) {
        last = null;
        raf = requestAnimationFrame(tick);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      // Reduced motion switched on mid-loop: back to the chosen still.
      if (motion.matches && shown !== STILL_INDEX) {
        elapsed = START;
        apply(poseAt(START));
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      sync();
    });
    io.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none flex select-none flex-col gap-2",
        className
      )}
      ref={rootRef}
    >
      <div className="perspective-[1400px]">
        <div
          className="transform-3d grid motion-safe:animate-recipes-sway [&>svg]:col-start-1 [&>svg]:row-start-1"
          ref={planeRef}
        >
          <svg
            aria-hidden
            className="w-full"
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            viewBox={VIEWBOX}
          >
            <path
              d={drops}
              opacity={0.14}
              strokeDasharray={DASH}
              vectorEffect={NS}
            />
            <path
              d={peakGuide}
              opacity={0.14}
              strokeDasharray={DASH}
              vectorEffect={NS}
            />
            <path d={axes} opacity={0.32} vectorEffect={NS} />
            <path d={ticks} opacity={0.32} vectorEffect={NS} />
            <path d={dimension} opacity={0.32} vectorEffect={NS} />
            <path d={series} vectorEffect={NS} />
            {nodes.map(([cx, cy]) => (
              <circle cx={cx} cy={cy} key={cx} r={NODE_R} vectorEffect={NS} />
            ))}
          </svg>
          <svg
            aria-hidden
            className="translate-z-3 w-full"
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            viewBox={VIEWBOX}
          >
            <defs>
              {LAYERS.map((layer, i) => (
                <clipPath id={`${id}-clip-${i}`} key={layer.key}>
                  <rect
                    height={VB.h}
                    ref={(el) => {
                      clipRefs.current[i] = el;
                    }}
                    width={VB.w}
                    x={VB.x}
                    y={VB.y}
                  />
                </clipPath>
              ))}
            </defs>
            {LAYERS.map((layer, i) => (
              <g
                clipPath={`url(#${id}-clip-${i})`}
                key={layer.key}
                opacity={i === STILL_INDEX ? 1 : 0}
                ref={(el) => {
                  layerRefs.current[i] = el;
                }}
              >
                {layer}
              </g>
            ))}
            <path d="" opacity={0} ref={penRef} vectorEffect={NS} />
          </svg>
        </div>
      </div>
      <p className="ps-[8%] text-muted-foreground text-xs">
        <span className="text-foreground/72">{RECIPES[index]}</span>
        <span className="tabular-nums">
          {" "}
          · {index + 1}/{RECIPES.length}
        </span>
      </p>
    </div>
  );
}
