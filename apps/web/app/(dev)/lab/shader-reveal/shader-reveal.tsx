"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SurfaceCanvas, stripUndefined } from "./chart-shader-reveal";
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
import { useShaderStage } from "./shader-stage";
import {
  collectKeepRects,
  placeInCanvas,
  stepPresence,
  useElementSize,
  usePointerPresence,
} from "./surface";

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

  const stage = useShaderStage();
  const [glFailed, setGlFailed] = useState(false);
  const capturing = Boolean(
    light.capture && stage?.supported && stage.stage && !glFailed
  );
  const stageSize = useElementSize(capturing ? stage?.stage : null);

  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [renderer, setRenderer] = useState<ShaderRevealRenderer | null>(null);
  const rendererRef = useRef<ShaderRevealRenderer | null>(null);
  const maskCtx = useRef<CanvasRenderingContext2D | null>(null);
  const sceneReady = useRef(false);
  const rafRef = useRef(0);
  const mountedAt = useRef(performance.now());
  const lastFrame = useRef(0);
  const lastMutation = useRef(performance.now());
  const lastMaskSize = useRef("");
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

  const snapshot = { ...light, palette, marks, trackChanges, capturing, dpr };
  const live = useRef(snapshot);
  live.current = snapshot;

  // Keep the canvas over the svg (plus bleed), relative to its offset parent.
  useLayoutEffect(() => {
    if (!svg) {
      return;
    }
    const measure = () => {
      // The canvas is absolutely placed in the svg's parent: measure against
      // that parent if it's positioned, else against its offset parent.
      const host = svg.parentElement;
      if (!host) {
        return;
      }
      const parent =
        getComputedStyle(host).position === "static"
          ? ((host.offsetParent as HTMLElement | null) ?? host)
          : host;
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

  const pointer = usePointerPresence(
    svg?.parentElement,
    light.hover && !reducedMotion,
    startLoop
  );

  /** Draw one frame. Returns true while there is still something moving. */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one frame of the render loop
  const renderFrame = () => {
    const r = rendererRef.current;
    if (!(r && canvas && svg)) {
      return false;
    }
    const v = live.current;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrame.current) / 1000);
    lastFrame.current = now;
    const hovering = stepPresence(pointer.current, dt);

    const sinceMount = now - mountedAt.current;
    const quiet = now - lastMutation.current;
    // The reveal window opens on mount and, once shut, stays shut: springs
    // settling or a hover later must not light the chart up again.
    const windowOpen =
      !reducedMotion &&
      (v.trackChanges ||
        (closedAt.current === null &&
          (sinceMount < MIN_WINDOW_MS || quiet < QUIET_MS) &&
          sinceMount < MAX_WINDOW_MS));
    if (!windowOpen && closedAt.current === null) {
      closedAt.current = reducedMotion ? now - v.linger : now;
    }
    // Same afterglow fade as the sweep: `linger` ms from when the reveal ends.
    const settle =
      closedAt.current === null
        ? 0
        : easeOutCubic(
            Math.min(1, (now - closedAt.current) / Math.max(1, v.linger))
          );
    const tau = Math.max(0.05, v.trail / 400);

    // Re-read the marks while anything can still be moving, or the size changed.
    const bleed = v.bleed;
    const rect = svg.getBoundingClientRect();
    const maskW = Math.max(1, Math.round(rect.width + bleed * 2));
    const maskH = Math.max(1, Math.round(rect.height + bleed * 2));
    const sizeKey = `${maskW}x${maskH}`;
    if (windowOpen || quiet < QUIET_MS || sizeKey !== lastMaskSize.current) {
      maskCtx.current ??= document.createElement("canvas").getContext("2d");
      const ctx = maskCtx.current;
      if (ctx) {
        // Mask at 1 CSS px per texel: the light is soft, and this runs per frame.
        if (ctx.canvas.width !== maskW || ctx.canvas.height !== maskH) {
          ctx.canvas.width = maskW;
          ctx.canvas.height = maskH;
        }
        paintDomMask({
          ctx,
          svg,
          originX: rect.left - bleed,
          originY: rect.top - bleed,
          scale: 1,
          marks: v.marks,
        });
        r.setMask(ctx.canvas);
        lastMaskSize.current = sizeKey;
      }
    }
    r.stepHeat(Math.exp(-dt / tau), windowOpen ? 1 : 0);

    const c = canvas.getBoundingClientRect();
    const origin = { x: c.left, y: c.top };
    const { plotX, plotY, maskRect } = placeInCanvas(origin, rect, rect, bleed);
    const p = pointer.current;
    const capture = v.capturing && sceneReady.current;
    const keep = collectKeepRects(
      capture ? (stage?.stage ?? svg.parentElement) : svg.parentElement,
      origin
    );

    r.render({
      driver: "heat",
      front: 0,
      plotX,
      plotY,
      plotWidth: rect.width,
      plotHeight: rect.height,
      canvasWidth: c.width,
      canvasHeight: c.height,
      dpr: v.dpr,
      time: sinceMount / 1000,
      settle,
      effect: v.effect,
      fx: resolveFx(v.effect, v.fx),
      maskRect,
      hover: [p.clientX - origin.x, p.clientY - origin.y, p.presence],
      hoverRadius: v.hoverRadius,
      capture,
      sceneRect: [bleed, bleed, c.width - bleed * 2, c.height - bleed * 2],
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

    // Done once the afterglow has faded (or, tracking, once the heat is gone)
    // and the pointer has let go.
    const cooled = quiet > QUIET_MS + tau * 4000;
    if ((settle >= 1 || (v.trackChanges && cooled)) && !hovering) {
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

  // Watch the svg: any geometry change re-opens the loop.
  useEffect(() => {
    if (!svg) {
      return;
    }
    const mo = new MutationObserver(() => {
      lastMutation.current = performance.now();
      if (!reducedMotion) {
        startLoop();
      }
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

  // GL lives as long as the canvas element (it moves when capture flips).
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
    lastMaskSize.current = "";
    setRenderer(created);
    if (!reducedMotion) {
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

  // Capture: upload each new snapshot of the chart and draw it in the same paint.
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

  const anchor = <g data-shader-reveal-anchor="" ref={anchorRef} />;
  const bleed = light.bleed;

  if (capturing && stage?.stage) {
    if (!stageSize) {
      return anchor;
    }
    return (
      <>
        {anchor}
        {createPortal(
          <SurfaceCanvas
            blend="normal"
            dpr={dpr}
            height={stageSize.height + bleed * 2}
            left={-bleed}
            onCanvas={setCanvas}
            slot="shader-reveal"
            top={-bleed}
            width={stageSize.width + bleed * 2}
          />,
          stage.stage
        )}
      </>
    );
  }

  const host = svg?.parentElement;
  if (!(host && box)) {
    return anchor;
  }

  return (
    <>
      {anchor}
      {createPortal(
        <SurfaceCanvas
          blend={light.blend}
          dpr={dpr}
          height={box.height + bleed * 2}
          left={box.left - bleed}
          onCanvas={setCanvas}
          slot="shader-reveal"
          top={box.top - bleed}
          width={box.width + bleed * 2}
        />,
        host
      )}
    </>
  );
}
