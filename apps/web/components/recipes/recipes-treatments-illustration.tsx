"use client";

// "One dataset, three treatments" (plotter), compact hero version. The full
// 560 × 440 drawing with its labels is illustrations/one-data-many-treatments.svg;
// at hero size (≈ 400px) its 11-unit labels drop to ~8px, so this is the
// compact view the plotter skill prescribes: the same geometry cropped to the
// kept forms, no text, non-scaling 1px strokes.
//
// Motion: the flat bands hold, then slide onto one baseline and separate in
// depth (orthographic orbit, as on /compare), so each projection guide becomes
// a level rail through the same value on all three planes — a recipe changes
// the treatment, never the data. Then it returns. Geometry lives in
// recipes-treatments-geometry.ts; this file only writes path data through refs.
// Paused off-screen and in background tabs; with prefers-reduced-motion it
// stays on the flat drawing (also the server render).
import { useEffect, useRef } from "react";
import {
  COMPACT_VIEWBOX,
  DOT_R,
  easeInOut,
  treatmentsFrame,
} from "./recipes-treatments-geometry";

/** Loop timing (ms). */
const TIMING = { holdFlat: 2600, go: 1800, hold3d: 2600, back: 1800 };
const CYCLE = TIMING.holdFlat + TIMING.go + TIMING.hold3d + TIMING.back;

function poseAt(elapsed: number) {
  const { holdFlat, go, hold3d, back } = TIMING;
  let t = elapsed % CYCLE;
  if (t < holdFlat) {
    return 0;
  }
  t -= holdFlat;
  if (t < go) {
    return easeInOut(t / go);
  }
  t -= go;
  if (t < hold3d) {
    return 1;
  }
  t -= hold3d;
  return 1 - easeInOut(Math.min(1, t / back));
}

const FLAT = treatmentsFrame(0);
const GUIDE_INK = 0.14;
const PLANE_INK = 0.14;
const BASE_INK = 0.32;
const VIEWBOX = `${COMPACT_VIEWBOX.x} ${COMPACT_VIEWBOX.y} ${COMPACT_VIEWBOX.w} ${COMPACT_VIEWBOX.h}`;

export function RecipesTreatmentsIllustration({
  className,
}: {
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const planesRef = useRef<SVGPathElement>(null);
  const guidesRef = useRef<SVGPathElement>(null);
  const baselinesRef = useRef<SVGPathElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const barsRef = useRef<SVGPathElement>(null);
  const areaFillRef = useRef<SVGPathElement>(null);
  const areaLineRef = useRef<SVGPathElement>(null);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const apply = (s: number) => {
      const fr = treatmentsFrame(s);
      planesRef.current?.setAttribute("d", fr.planes);
      planesRef.current?.setAttribute(
        "opacity",
        (PLANE_INK * fr.depthOpacity).toFixed(3)
      );
      guidesRef.current?.setAttribute("d", fr.guides);
      baselinesRef.current?.setAttribute("d", fr.baselines);
      lineRef.current?.setAttribute("d", fr.line);
      barsRef.current?.setAttribute("d", fr.bars);
      areaFillRef.current?.setAttribute("d", fr.areaFill);
      areaLineRef.current?.setAttribute("d", fr.areaLine);
      fr.dots.forEach(([x, y], i) => {
        const dot = dotRefs.current[i];
        dot?.setAttribute("cx", x.toFixed(2));
        dot?.setAttribute("cy", y.toFixed(2));
      });
    };

    let raf = 0;
    let last: number | null = null;
    let elapsed = 0;
    let pose = 0;
    let inView = false;

    const tick = (now: number) => {
      elapsed += last == null ? 0 : now - last;
      last = now;
      const next = poseAt(elapsed);
      if (next !== pose) {
        apply(next);
        pose = next;
      }
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = inView && !document.hidden && !motion.matches;
      if (run && !raf) {
        last = null;
        raf = requestAnimationFrame(tick);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      // Reduced motion switched on mid-loop: back to the chosen still.
      if (motion.matches && pose !== 0) {
        elapsed = 0;
        pose = 0;
        apply(0);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      sync();
    });
    io.observe(svg);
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
    <svg
      aria-hidden
      className={className}
      fill="none"
      ref={svgRef}
      stroke="currentColor"
      strokeWidth={1}
      viewBox={VIEWBOX}
    >
      <g>
        <path
          d={FLAT.planes}
          opacity={0}
          ref={planesRef}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={FLAT.guides}
          opacity={GUIDE_INK}
          ref={guidesRef}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={FLAT.baselines}
          opacity={BASE_INK}
          ref={baselinesRef}
          vectorEffect="non-scaling-stroke"
        />
        <path d={FLAT.line} ref={lineRef} vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none">
          {FLAT.dots.map(([cx, cy], i) => (
            <circle
              cx={cx.toFixed(2)}
              cy={cy.toFixed(2)}
              key={cx}
              r={DOT_R}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
            />
          ))}
        </g>
        <path d={FLAT.bars} ref={barsRef} vectorEffect="non-scaling-stroke" />
        <path
          d={FLAT.areaFill}
          fill="currentColor"
          fillOpacity={0.055}
          ref={areaFillRef}
          stroke="none"
        />
        <path
          d={FLAT.areaLine}
          ref={areaLineRef}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}
