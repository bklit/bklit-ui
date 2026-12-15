"use client";

// "Motion by default": a line chart springs from its t = 0 data to its t = 1
// data, drawn as onion-skin frames, then loops into a 3D view where time is the
// depth axis. Geometry and projection live in motion-orbit-geometry.ts; this
// file only writes path data through refs (no React state per frame). The loop
// pauses off-screen and in background tabs, and doesn't run at all with
// prefers-reduced-motion (the flat drawing stays).
import { useEffect, useRef } from "react";
import { easeInOut, orbitFrame, SLICES } from "./motion-orbit-geometry";

/** Loop timing (ms). The first cycle waits for the draw-in. */
const ORBIT_TIMING = {
  intro: 1800,
  holdFlat: 1500,
  go: 1600,
  hold3d: 2000,
  back: 1600,
};
const CYCLE =
  ORBIT_TIMING.holdFlat +
  ORBIT_TIMING.go +
  ORBIT_TIMING.hold3d +
  ORBIT_TIMING.back;

function poseAt(elapsed: number) {
  const { intro, holdFlat, go, hold3d, back } = ORBIT_TIMING;
  if (elapsed < intro) {
    return 0;
  }
  let t = (elapsed - intro) % CYCLE;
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

const DRAW_CSS = `
.pm-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: pm-draw 900ms cubic-bezier(0.23, 1, 0.32, 1) both; }
.pm-fade { animation: pm-fade 500ms ease-out both; }
@keyframes pm-draw { to { stroke-dashoffset: 0; } }
@keyframes pm-fade { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .pm-draw { animation: none; stroke-dashoffset: 0; }
  .pm-fade { animation: none; }
}
`;

const FLAT = orbitFrame(0);
const SLICE_INK = { start: 0.32, frame: 0.14, peak: 0.32, end: 1 } as const;
const LABEL_INK = 0.72;
const SPRING_D =
  "M152.00 378.00 L153.40 377.92 L154.80 377.67 L156.20 377.28 L157.60 376.75 L159.00 376.09 L160.40 375.31 L161.80 374.42 L163.20 373.43 L164.60 372.34 L166.00 371.18 L167.40 369.93 L168.80 368.62 L170.20 367.25 L171.60 365.82 L173.00 364.35 L174.40 362.85 L175.80 361.31 L177.20 359.74 L178.60 358.16 L180.00 356.56 L181.40 354.96 L182.80 353.35 L184.20 351.75 L185.60 350.15 L187.00 348.57 L188.40 347.00 L189.80 345.44 L191.20 343.92 L192.60 342.41 L194.00 340.94 L195.40 339.49 L196.80 338.08 L198.20 336.70 L199.60 335.37 L201.00 334.07 L202.40 332.81 L203.80 331.59 L205.20 330.42 L206.60 329.29 L208.00 328.21 L209.40 327.17 L210.80 326.18 L212.20 325.23 L213.60 324.33 L215.00 323.48 L216.40 322.67 L217.80 321.91 L219.20 321.19 L220.60 320.52 L222.00 319.89 L223.40 319.30 L224.80 318.76 L226.20 318.25 L227.60 317.79 L229.00 317.37 L230.40 316.98 L231.80 316.64 L233.20 316.33 L234.60 316.05 L236.00 315.81 L237.40 315.60 L238.80 315.42 L240.20 315.27 L241.60 315.15 L243.00 315.06 L244.40 314.99 L245.80 314.95 L247.20 314.93 L248.60 314.93 L250.00 314.95 L251.40 314.99 L252.80 315.06 L254.20 315.13 L255.60 315.22 L257.00 315.33 L258.40 315.45 L259.80 315.59 L261.20 315.73 L262.60 315.88 L264.00 316.04 L265.40 316.22 L266.80 316.39 L268.20 316.58 L269.60 316.76 L271.00 316.96 L272.40 317.15 L273.80 317.35 L275.20 317.55 L276.60 317.76 L278.00 317.96 L279.40 318.16 L280.80 318.36 L282.20 318.57 L283.60 318.76 L285.00 318.96 L286.40 319.16 L287.80 319.35 L289.20 319.54 L290.60 319.72 L292.00 319.90 L293.40 320.07 L294.80 320.25 L296.20 320.41 L297.60 320.57 L299.00 320.73 L300.40 320.88 L301.80 321.02 L303.20 321.16 L304.60 321.30 L306.00 321.42 L307.40 321.55 L308.80 321.66 L310.20 321.77 L311.60 321.88 L313.00 321.97 L314.40 322.07 L315.80 322.15 L317.20 322.24 L318.60 322.31 L320.00 322.38 L321.40 322.45 L322.80 322.51 L324.20 322.56 L325.60 322.62 L327.00 322.66 L328.40 322.70 L329.80 322.74 L331.20 322.77 L332.60 322.80 L334.00 322.82 L335.40 322.84 L336.80 322.86 L338.20 322.87 L339.60 322.88 L341.00 322.89 L342.40 322.89 L343.80 322.89 L345.20 322.89 L346.60 322.89 L348.00 322.88 L349.40 322.87 L350.80 322.86 L352.20 322.85 L353.60 322.83 L355.00 322.82 L356.40 322.80 L357.80 322.78 L359.20 322.76 L360.60 322.74 L362.00 322.72 L363.40 322.69 L364.80 322.67 L366.20 322.65 L367.60 322.62 L369.00 322.60 L370.40 322.57 L371.80 322.55 L373.20 322.52 L374.60 322.49 L376.00 322.47 L377.40 322.44 L378.80 322.42 L380.20 322.39 L381.60 322.37 L383.00 322.34 L384.40 322.32 L385.80 322.30 L387.20 322.27 L388.60 322.25 L390.00 322.23 L391.40 322.21 L392.80 322.19 L394.20 322.17 L395.60 322.15 L397.00 322.13 L398.40 322.11 L399.80 322.10 L401.20 322.08 L402.60 322.06 L404.00 322.05 L405.40 322.03 L406.80 322.02 L408.20 322.01 L409.60 322.00 L411.00 321.98 L412.40 321.97 L413.80 321.96 L415.20 321.96 L416.60 321.95 L418.00 321.94 L419.40 321.93 L420.80 321.92 L422.20 321.92 L423.60 321.91 L425.00 321.91 L426.40 321.90 L427.80 321.90 L429.20 321.90 L430.60 321.89 L432.00 321.89";

declare global {
  interface Window {
    /** Development only: average cost of one orbit frame (see `tick`). */
    __orbitPerf?: { frames: number; avgMs: number };
  }
}

export function MotionOrbit({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const sliceRefs = useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const pathsRef = useRef<SVGPathElement>(null);
  const gridRef = useRef<SVGPathElement>(null);
  const baseRef = useRef<SVGPathElement>(null);
  const axisRef = useRef<SVGPathElement>(null);
  const depthRef = useRef<SVGGElement>(null);
  const flatRef = useRef<SVGGElement>(null);
  const t0Ref = useRef<SVGTextElement>(null);
  const t1Ref = useRef<SVGTextElement>(null);
  const tRef = useRef<SVGTextElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const apply = (s: number) => {
      const fr = orbitFrame(s);
      for (const [i, d] of fr.slices.entries()) {
        sliceRefs.current[i]?.setAttribute("d", d);
      }
      fr.dots.forEach(([x, y], i) => {
        const dot = dotRefs.current[i];
        dot?.setAttribute("cx", x.toFixed(2));
        dot?.setAttribute("cy", y.toFixed(2));
      });
      pathsRef.current?.setAttribute("d", fr.paths);
      gridRef.current?.setAttribute("d", fr.grid);
      baseRef.current?.setAttribute("d", fr.base);
      axisRef.current?.setAttribute("d", fr.axis);
      depthRef.current?.setAttribute("opacity", fr.depthOpacity.toFixed(3));
      flatRef.current?.setAttribute("opacity", fr.flatOpacity.toFixed(3));
      const label = (
        el: SVGTextElement | null,
        [x, y]: [number, number],
        op: number
      ) => {
        el?.setAttribute("x", x.toFixed(2));
        el?.setAttribute("y", y.toFixed(2));
        el?.setAttribute("opacity", op.toFixed(3));
      };
      label(t0Ref.current, fr.labelT0, LABEL_INK * fr.labelFade);
      label(t1Ref.current, fr.labelT1, LABEL_INK * fr.labelFade);
      label(tRef.current, fr.labelT, LABEL_INK);
    };

    let raf = 0;
    let last: number | null = null;
    let elapsed = 0;
    let pose = 0;
    let inView = false;
    let cost = 0;
    let frames = 0;

    const tick = (now: number) => {
      elapsed += last == null ? 0 : now - last;
      last = now;
      const next = poseAt(elapsed);
      if (next !== pose) {
        const start = performance.now();
        apply(next);
        pose = next;
        // Dev perf hook; the whole branch is stripped from production builds.
        if (process.env.NODE_ENV !== "production") {
          cost += performance.now() - start;
          frames += 1;
          window.__orbitPerf = { frames, avgMs: cost / frames };
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = inView && !document.hidden;
      if (run && !raf) {
        last = null;
        raf = requestAnimationFrame(tick);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      sync();
    });
    io.observe(svg);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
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
      viewBox="0 0 560 440"
    >
      <style>{DRAW_CSS}</style>
      <g opacity={FLAT.depthOpacity} ref={depthRef}>
        <path d={FLAT.grid} opacity={0.06} ref={gridRef} />
        <path d={FLAT.paths} opacity={0.14} ref={pathsRef} />
        <path d={FLAT.axis} opacity={0.32} ref={axisRef} />
        <text
          fill="currentColor"
          fontSize={11}
          opacity={LABEL_INK}
          ref={tRef}
          stroke="none"
          x={FLAT.labelT[0]}
          y={FLAT.labelT[1]}
        >
          t
        </text>
      </g>
      <path d={FLAT.base} opacity={0.14} ref={baseRef} />
      {FLAT.slices.map((d, i) => {
        const role = SLICES[i]?.role ?? "frame";
        const setRef = (el: SVGPathElement | null) => {
          sliceRefs.current[i] = el;
        };
        return role === "start" ? (
          <g className="pm-fade" key={role}>
            <path
              d={d}
              opacity={SLICE_INK.start}
              ref={setRef}
              strokeDasharray="3 5"
            />
          </g>
        ) : (
          <path
            className="pm-draw"
            d={d}
            key={`${role}-${i}`}
            opacity={SLICE_INK[role]}
            pathLength={1}
            ref={setRef}
            style={{ animationDelay: `${150 + (i - 1) * 140}ms` }}
          />
        );
      })}
      <g className="pm-fade" style={{ animationDelay: "1100ms" }}>
        {FLAT.dots.map(([cx, cy], i) => (
          <circle
            cx={cx.toFixed(2)}
            cy={cy.toFixed(2)}
            key={i}
            r={3}
            ref={(el) => {
              dotRefs.current[i] = el;
            }}
          />
        ))}
      </g>
      <g className="pm-fade" style={{ animationDelay: "1300ms" }}>
        <text
          fill="currentColor"
          fontSize={11}
          opacity={LABEL_INK}
          ref={t0Ref}
          stroke="none"
          textAnchor="end"
          x={FLAT.labelT0[0]}
          y={FLAT.labelT0[1]}
        >
          t = 0
        </text>
        <text
          fill="currentColor"
          fontSize={11}
          opacity={LABEL_INK}
          ref={t1Ref}
          stroke="none"
          textAnchor="end"
          x={FLAT.labelT1[0]}
          y={FLAT.labelT1[1]}
        >
          t = 1
        </text>
      </g>
      <g ref={flatRef}>
        <path
          className="pm-draw"
          d={SPRING_D}
          opacity={0.32}
          pathLength={1}
          style={{ animationDelay: "150ms", animationDuration: "1300ms" }}
        />
        <g className="pm-fade" style={{ animationDelay: "1300ms" }}>
          <circle cx="180.84" cy="355.60" opacity={0.32} r="2" />
          <circle cx="201.96" cy="333.20" opacity={0.32} r="2" />
          <circle cx="247.75" cy="314.93" opacity={0.32} r="2" />
          <path d="M440 68.82H472M440 86H472" opacity={0.14} />
          <path d="M464 60.82V94M460 72.82l8 -8M460 90l8 -8" opacity={0.32} />
          <text
            fill="currentColor"
            fontSize={11}
            opacity={0.5}
            stroke="none"
            x="476"
            y="81.41"
          >
            overshoot
          </text>
          <path d="M238 216V140" opacity={0.32} strokeDasharray="4 6" />
          <path d="M233.76 144.24L238 140L242.24 144.24" opacity={0.32} />
          <path d="M152 378H432M152 322H432" opacity={0.14} />
          <text
            fill="currentColor"
            fontSize={11}
            opacity={0.5}
            stroke="none"
            textAnchor="end"
            x="144"
            y="382"
          >
            0
          </text>
          <text
            fill="currentColor"
            fontSize={11}
            opacity={0.5}
            stroke="none"
            textAnchor="end"
            x="144"
            y="326"
          >
            1
          </text>
          <path d="M250.75 311.93L265.75 296.93H281.75" opacity={0.32} />
          <text
            fill="currentColor"
            fontSize={11}
            opacity={0.72}
            stroke="none"
            x="287.75"
            y="300.93"
          >
            spring, overshoot
          </text>
        </g>
      </g>
    </svg>
  );
}
