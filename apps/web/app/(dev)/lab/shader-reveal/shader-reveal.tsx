"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { stripUndefined } from "./chart-shader-reveal";
import { paintDomMask } from "./dom-mask";
import { resolveFx } from "./effect-params";
import {
  currentDpr,
  easeOutCubic,
  LIGHT_DEFAULTS,
  resolvePalette,
  type ShaderLightProps,
} from "./light";
import {
  createShaderRevealRenderer,
  type ShaderRevealRenderer,
} from "./shader-reveal-gl";

/**
 * Chart-agnostic shader reveal — drop it into any SVG chart as a child:
 *
 *   <PieChart data={data}>
 *     {data.map((_, i) => <PieSlice index={i} key={i} />)}
 *     <ShaderReveal />
 *   </PieChart>
 *
 * It needs no chart context. It finds the chart's <svg> from where it's
 * rendered, reads the marks' live geometry every frame while they animate,
 * and lights the pixels that have just appeared (the "heat" driver). So it
 * follows each chart's own reveal — bars rising in stagger, slices sweeping,
 * a radar opening from the centre — without knowing which chart it's in.
 */
export interface ShaderRevealProps extends ShaderLightProps {
  /** CSS selector for the marks to light. Default: filled shapes and thick strokes. */
  marks?: string;
  /** Keep lighting changes after the reveal (data updates, hover). Default false. */
  trackChanges?: boolean;
  /** Colour for `palette="series"`. Default: first mark's fill. */
  seriesColor?: string;
}

/** The reveal window stays open until marks have been still this long. */
const QUIET_MS = 350;
/** …but never closes before this, so staggered starts are caught. */
const MIN_WINDOW_MS = 700;
const MAX_WINDOW_MS = 8000;

export function ShaderReveal(props: ShaderRevealProps) {
  const { marks, trackChanges = false, seriesColor } = props;
  const light = { ...LIGHT_DEFAULTS, ...stripUndefined(props) };
  const reducedMotion = Boolean(useReducedMotion());

  const anchorRef = useRef<SVGGElement>(null);
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const [box, setBox] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ShaderRevealRenderer | null>(null);
  const maskCtx = useRef<CanvasRenderingContext2D | null>(null);
  const rafRef = useRef(0);
  const mountedAt = useRef(performance.now());
  const lastFrame = useRef(0);
  const lastMutation = useRef(performance.now());
  const closedAt = useRef<number | null>(null);
  const dpr = currentDpr();

  useLayoutEffect(() => {
    setSvg(anchorRef.current?.ownerSVGElement ?? null);
  }, []);

  // Fallback series colour: the first filled mark.
  const [firstFill, setFirstFill] = useState<string | undefined>();
  const paletteKey = JSON.stringify(light.palette);
  const palette = useMemo(
    () => resolvePalette(light.palette, seriesColor ?? firstFill, svg),
    [paletteKey, seriesColor, firstFill, svg]
  );

  const live = useRef({ ...light, palette, marks, trackChanges });
  live.current = { ...light, palette, marks, trackChanges };

  // Keep the canvas over the svg (plus bleed), relative to its offset parent.
  useLayoutEffect(() => {
    if (!svg) {
      return;
    }
    const measure = () => {
      const canvas = canvasRef.current;
      const parent = (canvas?.parentElement?.offsetParent ??
        svg.parentElement) as HTMLElement | null;
      if (!parent) {
        return;
      }
      const s = svg.getBoundingClientRect();
      const p = parent.getBoundingClientRect();
      const next = {
        left: s.left - p.left - parent.clientLeft,
        top: s.top - p.top - parent.clientTop,
        width: s.width,
        height: s.height,
      };
      setBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    // Second pass once the canvas exists and knows its offset parent.
    const id = requestAnimationFrame(measure);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [svg]);

  const frameRef = useRef<() => void>(() => undefined);
  const startLoop = () => {
    if (!rafRef.current) {
      lastFrame.current = performance.now();
      rafRef.current = requestAnimationFrame(() => frameRef.current());
    }
  };

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one frame of the render loop
  frameRef.current = () => {
    const renderer = rendererRef.current;
    const canvas = canvasRef.current;
    if (!(renderer && canvas && svg)) {
      rafRef.current = 0;
      return;
    }
    const v = live.current;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrame.current) / 1000);
    lastFrame.current = now;

    const sinceMount = now - mountedAt.current;
    const quiet = now - lastMutation.current;
    // The reveal window opens on mount and, once shut, stays shut: springs
    // settling or a hover later must not light the chart up again.
    const windowOpen =
      v.trackChanges ||
      (closedAt.current === null &&
        (sinceMount < MIN_WINDOW_MS || quiet < QUIET_MS) &&
        sinceMount < MAX_WINDOW_MS);
    if (!(windowOpen || v.trackChanges) && closedAt.current === null) {
      closedAt.current = now;
    }
    // Same afterglow fade as the sweep: `linger` ms from when the reveal ends.
    const settle =
      closedAt.current === null
        ? 0
        : easeOutCubic(
            Math.min(1, (now - closedAt.current) / Math.max(1, v.linger))
          );
    const tau = Math.max(0.05, v.trail / 400);

    // Re-read the marks while anything can still be moving.
    const bleed = v.bleed;
    const rect = svg.getBoundingClientRect();
    const cssW = rect.width + bleed * 2;
    const cssH = rect.height + bleed * 2;
    if (windowOpen || quiet < QUIET_MS) {
      maskCtx.current ??= document.createElement("canvas").getContext("2d");
      const ctx = maskCtx.current;
      if (ctx) {
        // Mask at 1 CSS px per texel: the light is soft, and this runs per frame.
        const w = Math.max(1, Math.round(cssW));
        const h = Math.max(1, Math.round(cssH));
        if (ctx.canvas.width !== w || ctx.canvas.height !== h) {
          ctx.canvas.width = w;
          ctx.canvas.height = h;
        }
        paintDomMask({
          ctx,
          svg,
          originX: rect.left - bleed,
          originY: rect.top - bleed,
          scale: 1,
          marks: v.marks,
        });
        renderer.setMask(ctx.canvas);
      }
    }
    renderer.stepHeat(Math.exp(-dt / tau), windowOpen ? 1 : 0);

    renderer.render({
      driver: "heat",
      front: 0,
      plotX: bleed,
      plotY: bleed,
      plotWidth: rect.width,
      plotHeight: rect.height,
      canvasWidth: cssW,
      canvasHeight: cssH,
      dpr,
      time: sinceMount / 1000,
      settle,
      effect: v.effect,
      fx: resolveFx(v.effect, v.fx),
      intensity: v.intensity,
      band: v.band,
      trail: v.trail,
      wobble: v.wobble,
      wash: v.wash,
      halftone: v.halftone,
      palette: v.palette,
    });

    // Done once the afterglow has faded (or, tracking, once the heat is gone).
    const cooled = quiet > QUIET_MS + tau * 4000;
    if (settle >= 1 || (v.trackChanges && cooled)) {
      renderer.clear();
      rafRef.current = 0;
      return;
    }
    rafRef.current = requestAnimationFrame(() => frameRef.current());
  };

  // Watch the svg: any geometry change re-opens the loop.
  useEffect(() => {
    if (!svg || reducedMotion) {
      return;
    }
    const mo = new MutationObserver(() => {
      lastMutation.current = performance.now();
      startLoop();
    });
    mo.observe(svg, { attributes: true, childList: true, subtree: true });
    const first = svg.querySelector<SVGElement>(
      "path[fill]:not([fill='none']):not([fill='transparent']), rect[fill]:not([fill='transparent'])"
    );
    if (first) {
      setFirstFill(getComputedStyle(first).fill);
    }
    return () => mo.disconnect();
  }, [svg, reducedMotion]);

  // GL lives as long as the canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || rendererRef.current) {
      return;
    }
    try {
      rendererRef.current = createShaderRevealRenderer(canvas);
    } catch (error) {
      console.warn(error);
      rendererRef.current = null;
    }
    if (!reducedMotion) {
      startLoop();
    }
  }, [box !== null]);

  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      rendererRef.current?.dispose();
      rendererRef.current = null;
    },
    []
  );

  const anchor = <g data-shader-reveal-anchor="" ref={anchorRef} />;
  const host = svg?.parentElement;
  if (!(host && box)) {
    return anchor;
  }

  const bleed = light.bleed;
  const cssWidth = box.width + bleed * 2;
  const cssHeight = box.height + bleed * 2;

  return (
    <>
      {anchor}
      {createPortal(
        <div
          aria-hidden="true"
          className="pointer-events-none absolute"
          data-slot="shader-reveal"
          style={{
            left: box.left - bleed,
            top: box.top - bleed,
            width: cssWidth,
            height: cssHeight,
            mixBlendMode: light.blend,
          }}
        >
          <canvas
            className="block size-full"
            height={Math.round(cssHeight * dpr)}
            ref={canvasRef}
            width={Math.round(cssWidth * dpr)}
          />
        </div>,
        host
      )}
    </>
  );
}
