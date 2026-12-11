"use client";

import { useChartStable } from "@bklitui/ui/charts";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { paintDomMask } from "./dom-mask";
import { resolveFx } from "./effect-params";
import {
  currentDpr,
  easeOutCubic,
  LIGHT_DEFAULTS,
  resolvePalette,
  type ShaderLightProps,
} from "./light";
import { paintSeriesMask } from "./series-mask";
import {
  createShaderRevealRenderer,
  type ShaderRevealRenderer,
} from "./shader-reveal-gl";
import { useRevealFront } from "./use-reveal-front";

/**
 * Shader reveal for cartesian (area / line) charts — drop in as a child:
 *
 *   <AreaChart data={data}>
 *     <Area dataKey="value" />
 *     <ChartShaderReveal palette="siri" />
 *   </AreaChart>
 *
 * The "sweep" driver: the front replays the chart's own clip-reveal tween,
 * so the light sits exactly on the clip edge. The shape comes from the series
 * data in context (`paintSeriesMask`), not the DOM. For any other chart, use
 * `<ShaderReveal />`, which reads the live SVG instead.
 *
 * `effect` picks the look (aurora, strings, electric, glitch, matrix, smoke,
 * particles); all of them ride the same front.
 */
export interface ChartShaderRevealProps extends ShaderLightProps {
  /** Paint the fill channel. Default true (set false on line charts). */
  fill?: boolean;
  /**
   * Where the shape comes from. `"series"` (default) rasterises the series
   * data — clean and cheap. `"dom"` reads the live SVG each frame, so styled
   * fills like dither light pixel by pixel. Timing is the sweep either way.
   */
  shape?: "series" | "dom";
}

/** Matches `SERIES_CLIP_EDGE_BLEED` in the time-series shell. */
const CLIP_PADDING = 24;

export function ChartShaderReveal(props: ChartShaderRevealProps) {
  const { fill = true, shape = "series" } = props;
  const light = { ...LIGHT_DEFAULTS, ...stripUndefined(props) };
  const { bleed, blend } = light;

  const {
    containerRef,
    margin,
    innerWidth,
    innerHeight,
    renderData,
    lines,
    xScale,
    yScale,
    yScales,
    xAccessor,
    chartPhase,
    revealEpoch,
    enterTransition,
    animationDuration,
    xDomain,
  } = useChartStable();
  const reducedMotion = Boolean(useReducedMotion());

  const [host, setHost] = useState<HTMLDivElement | null>(null);
  useEffect(() => setHost(containerRef.current), [containerRef]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ShaderRevealRenderer | null>(null);
  const maskCanvas = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);
  const mountedAt = useRef(performance.now());
  const dpr = currentDpr();

  const firstStroke = lines[0]?.stroke;
  const paletteKey = JSON.stringify(light.palette);
  const palette = useMemo(
    () => resolvePalette(light.palette, firstStroke, host),
    [paletteKey, firstStroke, host]
  );

  // Everything the frame loop reads, refreshed each render without restarting it.
  const live = useRef({
    ...light,
    innerWidth,
    innerHeight,
    dpr,
    palette,
    shape,
    margin,
  });
  live.current = {
    ...light,
    innerWidth,
    innerHeight,
    dpr,
    palette,
    shape,
    margin,
  };

  const frameRef = useRef<() => void>(() => undefined);
  const startLoop = () => {
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => frameRef.current());
    }
  };

  const reveal = useRevealFront({
    chartPhase,
    revealEpoch,
    enterTransition,
    animationDuration,
    disabled: reducedMotion,
    onStart: startLoop,
  });

  frameRef.current = () => {
    const renderer = rendererRef.current;
    if (!renderer) {
      rafRef.current = 0;
      return;
    }
    const s = reveal.current;
    const v = live.current;
    const now = performance.now();

    if (v.shape === "dom") {
      paintLiveMask(renderer, v);
    }

    let settle = 1;
    if (s.startedAt !== null) {
      settle =
        s.doneAt === null
          ? 0
          : easeOutCubic(Math.min(1, (now - s.doneAt) / Math.max(1, v.linger)));
    }
    // Clip-reveal geometry: the rect grows from -pad to width + pad.
    const pad = xDomain ? 0 : CLIP_PADDING;
    const front = -pad + s.progress * (v.innerWidth + pad * 2);

    renderer.render({
      driver: "sweep",
      front,
      plotX: v.bleed,
      plotY: v.bleed,
      plotWidth: v.innerWidth,
      plotHeight: v.innerHeight,
      canvasWidth: v.innerWidth + v.bleed * 2,
      canvasHeight: v.innerHeight + v.bleed * 2,
      dpr: v.dpr,
      time: (now - mountedAt.current) / 1000,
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

    if (settle >= 1) {
      renderer.clear();
      rafRef.current = 0;
      return;
    }
    rafRef.current = requestAnimationFrame(() => frameRef.current());
  };

  // GL context lives as long as the canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    try {
      rendererRef.current = createShaderRevealRenderer(canvas);
    } catch (error) {
      console.warn(error);
      rendererRef.current = null;
    }
    if (reveal.current.startedAt !== null) {
      startLoop();
    }
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [host]);

  // DOM shape source: the chart's own svg, read in plot space (+ bleed).
  const paintLiveMask = (
    renderer: ShaderRevealRenderer,
    v: typeof live.current
  ) => {
    const svg = host?.querySelector("svg");
    if (!svg) {
      return;
    }
    maskCanvas.current ??= document.createElement("canvas");
    const canvas = maskCanvas.current;
    const w = Math.max(1, Math.round((v.innerWidth + v.bleed * 2) * v.dpr));
    const h = Math.max(1, Math.round((v.innerHeight + v.bleed * 2) * v.dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    const rect = svg.getBoundingClientRect();
    paintDomMask({
      ctx,
      svg,
      originX: rect.left + v.margin.left - v.bleed,
      originY: rect.top + v.margin.top - v.bleed,
      scale: v.dpr,
    });
    renderer.setMask(canvas);
  };

  // Series shape source: repaint the mask when the series or plot geometry moves.
  useEffect(() => {
    const renderer = rendererRef.current;
    if (shape === "dom" || !renderer || innerWidth <= 0 || innerHeight <= 0) {
      return;
    }
    maskCanvas.current ??= document.createElement("canvas");
    paintSeriesMask({
      canvas: maskCanvas.current,
      dpr,
      bleed,
      innerWidth,
      innerHeight,
      data: renderData,
      lines,
      xScale,
      yScale,
      yScales,
      xAccessor,
      fill,
    });
    renderer.setMask(maskCanvas.current);
  }, [
    host,
    dpr,
    bleed,
    innerWidth,
    innerHeight,
    renderData,
    lines,
    xScale,
    yScale,
    yScales,
    xAccessor,
    fill,
    shape,
  ]);

  if (!host || innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }

  const cssWidth = innerWidth + bleed * 2;
  const cssHeight = innerHeight + bleed * 2;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      data-slot="chart-shader-reveal"
      style={{
        left: margin.left - bleed,
        top: margin.top - bleed,
        width: cssWidth,
        height: cssHeight,
        mixBlendMode: blend,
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
  );
}

export function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  ) as Partial<T>;
}
