"use client";

import { useChartHoverStore, useChartStable } from "@bklitui/ui/charts";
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
import { useShaderStage } from "./shader-stage";
import {
  collectKeepRects,
  type Glide,
  placeInCanvas,
  stepGlide,
  stepPresence,
  useElementSize,
  usePointerPresence,
} from "./surface";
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
 * After the reveal the effect stays asleep until the pointer comes near —
 * then it wakes in a pool round the cursor. Inside a `<ShaderStage>` on a
 * browser with html-in-canvas, it also bends the chart's real pixels.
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
  const { bleed } = light;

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

  // Capture mode: inside a stage that can draw the chart into a canvas.
  const stage = useShaderStage();
  const [glFailed, setGlFailed] = useState(false);
  const capturing = Boolean(
    light.capture && stage?.supported && stage.stage && !glFailed
  );
  const stageSize = useElementSize(capturing ? stage?.stage : null);

  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [renderer, setRenderer] = useState<ShaderRevealRenderer | null>(null);
  const rendererRef = useRef<ShaderRevealRenderer | null>(null);
  const maskCanvas = useRef<HTMLCanvasElement | null>(null);
  const sceneReady = useRef(false);
  const rafRef = useRef(0);
  const lastFrame = useRef(performance.now());
  const mountedAt = useRef(performance.now());
  const dpr = currentDpr();

  const firstStroke = lines[0]?.stroke;
  const paletteKey = JSON.stringify(light.palette);
  const palette = useMemo(
    () => resolvePalette(light.palette, firstStroke, host),
    [paletteKey, firstStroke, host]
  );

  // Everything the frame loop reads, refreshed each render without restarting it.
  const snapshot = {
    ...light,
    innerWidth,
    innerHeight,
    dpr,
    palette,
    shape,
    margin,
    capturing,
  };
  const live = useRef(snapshot);
  live.current = snapshot;

  const frameRef = useRef<() => void>(() => undefined);
  const startLoop = () => {
    if (!rafRef.current) {
      lastFrame.current = performance.now();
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

  const pointer = usePointerPresence(
    host,
    light.hover && !reducedMotion,
    startLoop
  );

  // Hover follows the data, not the cursor: the effect sits on the point the
  // crosshair has snapped to (the hover dot), gliding between points.
  const hoverStore = useChartHoverStore();
  const anchor = useRef<Glide>({ x: 0, y: 0, live: false });
  useEffect(() => {
    if (!hoverStore) {
      return;
    }
    return hoverStore.subscribe(startLoop);
  }, [hoverStore]);

  // DOM shape source: the chart's own svg, read in plot space (+ bleed).
  const paintLiveMask = (r: ShaderRevealRenderer, v: typeof live.current) => {
    const svg = host?.querySelector("svg");
    if (!svg) {
      return;
    }
    maskCanvas.current ??= document.createElement("canvas");
    const mc = maskCanvas.current;
    const w = Math.max(1, Math.round((v.innerWidth + v.bleed * 2) * v.dpr));
    const h = Math.max(1, Math.round((v.innerHeight + v.bleed * 2) * v.dpr));
    if (mc.width !== w || mc.height !== h) {
      mc.width = w;
      mc.height = h;
    }
    const ctx = mc.getContext("2d");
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
    r.setMask(mc);
  };

  /** Draw one frame. Returns true while there is still something moving. */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one frame of the render loop
  const renderFrame = () => {
    const r = rendererRef.current;
    if (!(r && host && canvas)) {
      return false;
    }
    const s = reveal.current;
    const v = live.current;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrame.current) / 1000);
    lastFrame.current = now;

    // The hovered point: the series nearest the cursor at the snapped x.
    const tip = hoverStore?.getSnapshot().tooltipData ?? null;
    const hb = host.getBoundingClientRect();
    const plotTop = hb.top + host.clientTop + v.margin.top;
    let target: { x: number; y: number } | null = null;
    if (tip && v.hover) {
      const cursorY = pointer.current.clientY - plotTop;
      for (const line of lines) {
        const y =
          tip.yPositions[line.dataKey] ??
          (line.plotKey ? tip.yPositions[line.plotKey] : undefined);
        if (
          typeof y === "number" &&
          Number.isFinite(y) &&
          (!target || Math.abs(y - cursorY) < Math.abs(target.y - cursorY))
        ) {
          target = { x: tip.x, y };
        }
      }
    }
    const hovering = stepPresence(pointer.current, dt, target !== null);
    if (target) {
      stepGlide(anchor.current, target.x, target.y, dt);
    } else if (!hovering) {
      anchor.current.live = false;
    }
    const revealing = s.startedAt !== null;
    if (v.shape === "dom" && (revealing || hovering)) {
      paintLiveMask(r, v);
    }

    let settle = 1;
    if (revealing) {
      settle =
        s.doneAt === null
          ? 0
          : easeOutCubic(Math.min(1, (now - s.doneAt) / Math.max(1, v.linger)));
    }
    // Clip-reveal geometry: the rect grows from -pad to width + pad.
    const pad = xDomain ? 0 : CLIP_PADDING;
    const front = -pad + s.progress * (v.innerWidth + pad * 2);

    // Lay the plot and mask out in canvas space — over the plot itself, or
    // over the whole stage when capturing.
    const c = canvas.getBoundingClientRect();
    const h = hb;
    const origin = { x: c.left, y: c.top };
    const { plotX, plotY, maskRect } = placeInCanvas(
      origin,
      {
        left: h.left + host.clientLeft + v.margin.left,
        top: h.top + host.clientTop + v.margin.top,
      },
      { width: v.innerWidth, height: v.innerHeight },
      v.bleed
    );
    const capture = v.capturing && sceneReady.current;
    const keep = collectKeepRects(
      capture ? (stage?.stage ?? host) : host,
      origin
    );

    r.render({
      driver: "sweep",
      front,
      plotX,
      plotY,
      plotWidth: v.innerWidth,
      plotHeight: v.innerHeight,
      canvasWidth: c.width,
      canvasHeight: c.height,
      dpr: v.dpr,
      time: (now - mountedAt.current) / 1000,
      settle,
      effect: v.effect,
      fx: resolveFx(v.effect, v.fx),
      maskRect,
      hover: [
        plotX + anchor.current.x,
        plotY + anchor.current.y,
        pointer.current.presence,
      ],
      hoverRadius: v.hoverRadius,
      capture,
      sceneRect: [
        v.bleed,
        v.bleed,
        c.width - v.bleed * 2,
        c.height - v.bleed * 2,
      ],
      distort: v.distort,
      keep,
      intensity: v.intensity,
      band: v.band,
      trail: v.trail,
      wobble: v.wobble,
      wash: v.wash,
      halftone: v.halftone,
      palette: v.palette,
    });

    if (settle >= 1 && !hovering) {
      // Capturing, the canvas *is* the chart: leave the last (plain) frame up.
      if (!capture) {
        r.clear();
      }
      return false;
    }
    return true;
  };

  frameRef.current = () => {
    rafRef.current = 0;
    if (renderFrame()) {
      startLoop();
    }
  };

  // GL context lives as long as the canvas element (it moves when capture flips).
  useEffect(() => {
    if (!canvas) {
      return;
    }
    let created: ShaderRevealRenderer | null = null;
    try {
      created = createShaderRevealRenderer(canvas);
    } catch (error) {
      console.warn(error);
      setGlFailed(true);
    }
    rendererRef.current = created;
    sceneReady.current = false;
    setRenderer(created);
    if (reveal.current.startedAt !== null) {
      startLoop();
    }
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      created?.dispose();
      if (rendererRef.current === created) {
        rendererRef.current = null;
      }
    };
  }, [canvas]);

  // Capture: every new snapshot of the chart is uploaded and drawn at once,
  // in the same paint, so the bent chart never lags the real one.
  useEffect(() => {
    if (!(capturing && renderer && stage)) {
      return;
    }
    const detach = stage.attach({
      onScene: (source) => {
        renderer.setScene(source);
        sceneReady.current = true;
        if (renderFrame()) {
          startLoop();
        }
      },
    });
    return () => {
      sceneReady.current = false;
      detach();
    };
  }, [capturing, renderer, stage]);

  // Series shape source: repaint the mask when the series or plot geometry moves.
  useEffect(() => {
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
    renderer,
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

  // Capture: cover the whole stage (+ bleed) and show chart + light, unblended.
  if (capturing && stage?.stage) {
    if (!stageSize) {
      return null;
    }
    const w = stageSize.width + bleed * 2;
    const h = stageSize.height + bleed * 2;
    return createPortal(
      <SurfaceCanvas
        blend="normal"
        dpr={dpr}
        height={h}
        left={-bleed}
        onCanvas={setCanvas}
        slot="chart-shader-reveal"
        top={-bleed}
        width={w}
      />,
      stage.stage
    );
  }

  return createPortal(
    <SurfaceCanvas
      blend={light.blend}
      dpr={dpr}
      height={innerHeight + bleed * 2}
      left={margin.left - bleed}
      onCanvas={setCanvas}
      slot="chart-shader-reveal"
      top={margin.top - bleed}
      width={innerWidth + bleed * 2}
    />,
    host
  );
}

/** The GL canvas, absolutely placed and out of the way of the pointer. */
export function SurfaceCanvas({
  left,
  top,
  width,
  height,
  dpr,
  blend,
  slot,
  onCanvas,
}: {
  left: number;
  top: number;
  width: number;
  height: number;
  dpr: number;
  blend: ShaderLightProps["blend"];
  slot: string;
  onCanvas: (canvas: HTMLCanvasElement | null) => void;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      data-slot={slot}
      style={{ left, top, width, height, mixBlendMode: blend }}
    >
      <canvas
        className="block size-full"
        height={Math.round(height * dpr)}
        ref={onCanvas}
        width={Math.round(width * dpr)}
      />
    </div>
  );
}

export function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  ) as Partial<T>;
}
