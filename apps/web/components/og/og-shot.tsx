"use client";

import { MotionGlobalConfig } from "motion/react";
import {
  type CSSProperties,
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FeaturedChartExample } from "@/components/charts/chart-examples";
import {
  designWidth,
  freezeMotionCss,
  nextFrame,
} from "@/components/og/chart-og-fit";
import {
  OgWordmark,
  stopCardLoops,
  TILE_CHROME,
  TILE_PADDING,
  TileChart,
  useWorldDataReady,
} from "@/components/og/chart-og-tile";
import { OgLight, OgVignette } from "@/components/og/og-atmosphere";
import {
  type OgShotConfig,
  seededRandom,
} from "@/components/og/og-shot-config";
import {
  fillerExamples,
  type OgShotHeadline,
  type OgShotSubject,
  sidebarEntries,
} from "@/components/og/og-shot-subjects";
import { Frame, FramePanel } from "@/components/ui/frame";
import {
  CHART_OG_CARD_ATTR,
  CHART_OG_READY_ATTR,
  CHART_OG_SIZES,
} from "@/lib/chart-og";
import { cn } from "@/lib/utils";

// Screenshot pages and the lab: Motion jumps straight to its end state.
if (typeof window !== "undefined") {
  MotionGlobalConfig.skipAnimations = true;
}

/**
 * "Product shot" OG card. Rules (fixed): the subject is the route's real
 * chart; the plane is tilted back and twisted; everything is grey except the
 * featured chart; one focus band is sharp and the frame blurs away from it;
 * grain and a light spill, no flat black. Chart and docs cards carry only the
 * wordmark and a path pill; subjects with a `headline` (changelog, home,
 * default) set a title over a scrim instead. Every other number is a knob in
 * `OgShotConfig`, with one saved pick per card kind (`og-shot-presets.ts`).
 */

interface Placed {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  featured: boolean;
  example: FeaturedChartExample;
}

interface Layout {
  tiles: Placed[];
  /** Window mode app shell, featured-centre coordinates. */
  shell: { x: number; y: number; width: number; height: number } | null;
  sidebar: { x: number; y: number; width: number; height: number } | null;
  header: { x: number; y: number; width: number } | null;
  /** Grid-line extent around the featured tile (floor mode). */
  grid: { pitchX: number; pitchY: number; reach: number };
}

const TILE_ASPECT = 0.63;
const SIDEBAR_WIDTH = 280;
const HEADER_HEIGHT = 96;

function shuffle<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** Tile positions relative to the featured tile's centre. Seeded. */
function computeLayout(subject: OgShotSubject, config: OgShotConfig): Layout {
  const rand = seededRandom(config.seed);
  const [featured] = subject.examples;
  const tileW = config.tileWidth;
  const tileH = Math.round(tileW * TILE_ASPECT);
  const { gap } = config;
  const pitchX = tileW + gap;
  const pitchY = tileH + gap;
  const grid = { pitchX, pitchY, reach: 7 };
  if (!featured) {
    return { tiles: [], shell: null, sidebar: null, header: null, grid };
  }
  const pool = shuffle(fillerExamples(subject), rand);
  const pick = (i: number) =>
    pool.length > 0
      ? (pool[i % pool.length] as FeaturedChartExample)
      : featured;

  if (config.mode === "floor") {
    // Rings around the featured tile; dense grids (home, default) reach
    // further so the far corner never runs out of tiles.
    const ring = Math.max(3, Math.ceil(Math.sqrt(config.tiles + 1) / 2) + 1);
    const slots: { c: number; r: number; d: number }[] = [];
    for (let r = -ring; r <= ring; r++) {
      for (let c = -ring; c <= ring; c++) {
        if (c === 0 && r === 0) {
          continue;
        }
        slots.push({ c, r, d: Math.abs(c) + Math.abs(r) * 0.9 + rand() * 0.6 });
      }
    }
    slots.sort((a, b) => a.d - b.d);
    const tiles: Placed[] = [
      {
        key: "featured",
        x: -tileW / 2,
        y: -tileH / 2,
        width: tileW,
        height: tileH,
        featured: true,
        example: featured,
      },
      ...slots.slice(0, config.tiles).map((slot, i) => ({
        key: `${slot.c}:${slot.r}`,
        x: slot.c * pitchX - tileW / 2,
        y: slot.r * pitchY - tileH / 2,
        width: tileW,
        height: tileH,
        featured: false,
        example: pick(i),
      })),
    ];
    return { tiles, shell: null, sidebar: null, header: null, grid };
  }

  // Window: an app shell — sidebar, page header, a large featured panel,
  // a column of panels to its right and a row below.
  const fw = Math.round(tileW * 1.8);
  const fh = Math.round(fw * 0.58);
  const sideH = Math.round((fh - gap) / 2);
  const slots = [
    { x: fw / 2 + gap, y: -fh / 2, width: tileW, height: sideH },
    { x: fw / 2 + gap, y: -fh / 2 + sideH + gap, width: tileW, height: sideH },
    { x: -fw / 2, y: fh / 2 + gap, width: tileW, height: tileH },
    { x: -fw / 2 + pitchX, y: fh / 2 + gap, width: tileW, height: tileH },
    { x: -fw / 2 + pitchX * 2, y: fh / 2 + gap, width: tileW, height: tileH },
    { x: -fw / 2 + pitchX * 3, y: fh / 2 + gap, width: tileW, height: tileH },
    { x: fw / 2 + gap + pitchX, y: -fh / 2, width: tileW, height: sideH },
    {
      x: fw / 2 + gap + pitchX,
      y: -fh / 2 + sideH + gap,
      width: tileW,
      height: sideH,
    },
  ];
  const used = slots.slice(0, config.tiles);
  const tiles: Placed[] = [
    {
      key: "featured",
      x: -fw / 2,
      y: -fh / 2,
      width: fw,
      height: fh,
      featured: true,
      example: featured,
    },
    ...used.map((slot, i) => ({
      key: `w${i}`,
      ...slot,
      featured: false,
      example: pick(i),
    })),
  ];
  const pad = 32;
  const left = -fw / 2 - gap - SIDEBAR_WIDTH;
  const top = -fh / 2 - HEADER_HEIGHT - gap;
  const right = Math.max(fw / 2, ...used.map((s) => s.x + s.width)) + pad;
  const bottom = Math.max(fh / 2, ...used.map((s) => s.y + s.height)) + pad;
  return {
    tiles,
    shell: {
      x: left - pad,
      y: top - pad,
      width: right - left + pad,
      height: bottom - top + pad,
    },
    sidebar: {
      x: left,
      y: top,
      width: SIDEBAR_WIDTH - gap,
      height: bottom - top - pad,
    },
    header: { x: -fw / 2, y: top, width: right - pad + fw / 2 },
    grid,
  };
}

/** Camera after the seeded sway. */
function camera(config: OgShotConfig, size: { width: number; height: number }) {
  const rand = seededRandom(config.seed + 7919);
  const j = () => (rand() * 2 - 1) * config.sway;
  return {
    rotateX: config.rotateX + j() * 6,
    rotateZ: config.rotateZ + j() * 12,
    x: (config.anchorX + j() * 0.06) * size.width,
    y: (config.anchorY + j() * 0.06) * size.height,
  };
}

/** Slack around the canvas so a tile whose shadow or edge peeks in stays. */
const CULL_MARGIN = 24;

/**
 * Tiles the camera can see. Projects each tile's corners through the same
 * transform the plane gets (`scale(zoom) rotateX rotateZ`, `translateZ(lift)`
 * for the featured tile, perspective from the camera point) and drops tiles
 * whose box misses the canvas, so off-frame charts never mount or fit. Dense
 * floor grids (home, default) render a fraction of their tiles.
 */
function visibleTiles(
  tiles: readonly Placed[],
  config: OgShotConfig,
  cam: ReturnType<typeof camera>,
  size: { width: number; height: number },
  margin = CULL_MARGIN
): Placed[] {
  const ax = (cam.rotateX * Math.PI) / 180;
  const az = (cam.rotateZ * Math.PI) / 180;
  const [cosX, sinX, cosZ, sinZ] = [
    Math.cos(ax),
    Math.sin(ax),
    Math.cos(az),
    Math.sin(az),
  ];
  const p = config.perspective;
  const project = (x: number, y: number, z: number) => {
    const x1 = x * cosZ - y * sinZ;
    const y1 = x * sinZ + y * cosZ;
    const y2 = y1 * cosX - z * sinX;
    const z2 = y1 * sinX + z * cosX;
    if (z2 >= p) {
      return null; // At or behind the eye: keep the tile to be safe.
    }
    const k = p / (p - z2);
    return {
      x: cam.x + x1 * config.zoom * k,
      y: cam.y + y2 * config.zoom * k,
    };
  };
  return tiles.filter((tile) => {
    if (tile.featured) {
      return true;
    }
    const corners = [
      project(tile.x, tile.y, 0),
      project(tile.x + tile.width, tile.y, 0),
      project(tile.x, tile.y + tile.height, 0),
      project(tile.x + tile.width, tile.y + tile.height, 0),
    ];
    if (corners.some((c) => c === null)) {
      return true;
    }
    const xs = corners.map((c) => (c as { x: number }).x);
    const ys = corners.map((c) => (c as { y: number }).y);
    return (
      Math.max(...xs) > -margin &&
      Math.min(...xs) < size.width + margin &&
      Math.max(...ys) > -margin &&
      Math.min(...ys) < size.height + margin
    );
  });
}

function focusMask(config: OgShotConfig, layer: number, layers: number) {
  const c = config.focusCenter * 100;
  const half = (config.focusWidth * 100) / 2;
  const f = config.focusFalloff * 100;
  const inner = half + (f * (layer - 1)) / layers;
  const outer = half + (f * layer) / layers;
  const angle = config.focusAngle + 180;
  return `linear-gradient(${angle}deg, #000 0%, #000 ${c - outer}%, transparent ${c - inner}%, transparent ${c + inner}%, #000 ${c + outer}%, #000 100%)`;
}

const FOCUS_LAYERS = 4;

/**
 * Blur for focus layer `layer` (1 = nearest the band). Layers stack (each
 * blurs what the ones below already blurred, and Gaussian blurs add in
 * quadrature), so each adds just enough that the total past layer k is
 * `max · k / layers`: a linear ramp ending at exactly `max` px.
 */
function FocusBlur({ config }: { config: OgShotConfig }) {
  if (config.blur <= 0) {
    return null;
  }
  return Array.from({ length: FOCUS_LAYERS }, (_, i) => {
    const mask = focusMask(config, i + 1, FOCUS_LAYERS);
    const blur = layerBlur(config.blur, i + 1);
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        key={i}
        style={{
          backdropFilter: `blur(${blur}px)`,
          WebkitBackdropFilter: `blur(${blur}px)`,
          maskImage: mask,
          WebkitMaskImage: mask,
        }}
      />
    );
  });
}

/**
 * Editing aid over the tilt-shift: clear inside the focus band, a tint that
 * deepens with the blur ramp, and lines at the band edge (blur starts) and
 * band + falloff (full blur). Same geometry as `focusMask`.
 */
function FocusGuide({ config }: { config: OgShotConfig }) {
  const c = config.focusCenter * 100;
  const half = (config.focusWidth * 100) / 2;
  const f = config.focusFalloff * 100;
  const tint = 0.12 + 0.5 * Math.min(1, config.blur / 12);
  const color = (a: number) => `rgb(255 64 129 / ${a})`;
  const line = (at: number, a: number) =>
    `transparent ${at - 0.15}%, ${color(a)} ${at - 0.15}%, ${color(a)} ${at + 0.15}%, transparent ${at + 0.15}%`;
  const angle = config.focusAngle + 180;
  const ramp = `linear-gradient(${angle}deg, ${color(tint)} 0%, ${color(tint)} ${c - half - f}%, ${color(0)} ${c - half}%, ${color(0)} ${c + half}%, ${color(tint)} ${c + half + f}%, ${color(tint)} 100%)`;
  const lines = [c - half - f, c - half, c, c + half, c + half + f].map(
    (at, i) =>
      `linear-gradient(${angle}deg, transparent 0%, ${line(at, i === 2 ? 0.5 : 0.9)}, transparent 100%)`
  );
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{ backgroundImage: [...lines, ramp].join(", ") }}
    />
  );
}

function layerBlur(max: number, layer: number): number {
  const total = (k: number) => (max * k) / FOCUS_LAYERS;
  return Math.sqrt(total(layer) ** 2 - total(layer - 1) ** 2);
}

const WORDMARK = {
  wide: { x: 56, y: 48, mark: 36, text: 40 },
  square: { x: 80, y: 72, mark: 48, text: 54 },
} as const;

export function OgShot({
  config,
  subject,
  freeze = false,
  className,
  size: sizeOverride,
  animate = false,
  replayKey = 0,
  cullMargin,
  focusGuide = false,
}: {
  config: OgShotConfig;
  subject: OgShotSubject;
  /** Screenshot pages: stop every loop once the frame is final. */
  freeze?: boolean;
  className?: string;
  /** Any canvas size (social formats); defaults to `config.format`'s. */
  size?: { width: number; height: number };
  /**
   * Let charts animate (video exports): no motion freeze, and tiles mount
   * without the static-preview flag so entrances play.
   */
  animate?: boolean;
  /** Changing it remounts every tile's chart (replays its entrance). */
  replayKey?: number;
  /** Keep tiles this far (px) outside the frame (camera moves reveal them). */
  cullMargin?: number;
  /** Editing aid: tint where the tilt-shift blurs, with its band edges. */
  focusGuide?: boolean;
}) {
  const size = sizeOverride ?? CHART_OG_SIZES[config.format];
  /** Wordmark / headline / pill placement: portrait-ish canvases use square's. */
  const look = size.height >= size.width ? "square" : "wide";
  const layout = useMemo(
    () => computeLayout(subject, config),
    // Layout depends on these only; camera / tone knobs never remount tiles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      subject,
      config.seed,
      config.mode,
      config.tiles,
      config.tileWidth,
      config.gap,
    ]
  );
  // Which charts sit in the tiles: a new pick must re-fit every tile.
  const examplesKey = subject.examples.map((e) => e.title).join(",");
  const cam = camera(config, size);
  // Only tiles in frame mount; camera knobs that move tiles in or out of
  // frame change the set (and remount the plane).
  const shown = {
    ...layout,
    tiles: visibleTiles(layout.tiles, config, cam, size, cullMargin),
  };
  const tilesKey = shown.tiles.map((t) => t.key).join(",");
  const layoutKey = `${subject.id}|${examplesKey}|${config.mode}|${config.seed}|${config.tiles}|${config.tileWidth}|${config.gap}|${size.width}x${size.height}|${config.compactPadding}|${config.widePadding}|${animate}|${tilesKey}`;
  const showHeadline = config.headline && subject.headline !== undefined;
  const [ready, setReady] = useState(false);
  const onPlaneReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    setReady(false);
  }, [layoutKey]);
  useEffect(() => {
    if (ready && freeze) {
      stopCardLoops();
    }
  }, [ready, freeze]);

  return (
    <div
      aria-label={subject.label}
      className={cn(
        "dark relative isolate select-none overflow-hidden bg-sidebar text-foreground [color-scheme:dark]",
        className
      )}
      role="img"
      {...{
        [CHART_OG_CARD_ATTR]: "",
        [CHART_OG_READY_ATTR]: ready ? "true" : "false",
      }}
      style={
        {
          width: size.width,
          height: size.height,
          "--og-illustration-scale": config.illustrationScale,
        } as CSSProperties
      }
    >
      {animate ? null : <style>{freezeMotionCss}</style>}

      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          perspective: config.perspective,
          perspectiveOrigin: `${cam.x}px ${cam.y}px`,
          // Social videos drift the camera here (set on an ancestor).
          transform: "var(--og-camera-drift, none)",
        }}
      >
        <Plane
          animate={animate}
          camera={cam}
          config={config}
          key={layoutKey}
          layout={shown}
          needsWorld={subject.needsWorld === true}
          onReady={onPlaneReady}
          replayKey={replayKey}
          subject={subject}
        />
      </div>

      {/* Tilt-shift: progressively stronger blur away from the focus band. */}
      <FocusBlur config={config} />
      {focusGuide ? <FocusGuide config={config} /> : null}

      {/* Vignette into the background (dithered canvas: no banding). */}
      <OgVignette
        centerX={cam.x}
        centerY={cam.y}
        height={size.height}
        seed={config.seed}
        strength={config.vignette}
        width={size.width}
      />

      {/* Headline scrim: the plane fades out under the title. */}
      {showHeadline && config.headlineScrim > 0 ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: config.headlineScrim,
            backgroundImage:
              "linear-gradient(to top, var(--sidebar) 0%, color-mix(in oklab, var(--sidebar) 85%, transparent) 28%, transparent 62%), radial-gradient(ellipse 70% 60% at 0% 100%, var(--sidebar) 20%, transparent 100%)",
          }}
        />
      ) : null}

      {/* Light spill (dithered canvas). */}
      <OgLight
        height={size.height}
        intensity={config.lightIntensity}
        seed={config.seed}
        size={config.lightSize}
        width={size.width}
        x={config.lightX}
        y={config.lightY}
      />

      {/* Grain (seeded). */}
      {config.grain > 0 ? (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          height={size.height}
          style={{ opacity: config.grain * 2 }}
          width={size.width}
        >
          <filter id={`og-grain-${config.seed}`}>
            <feTurbulence
              baseFrequency={0.85 / config.grainScale}
              numOctaves={2}
              seed={config.seed % 10_000}
              stitchTiles="stitch"
              type="fractalNoise"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect
            filter={`url(#og-grain-${config.seed})`}
            height="100%"
            width="100%"
          />
        </svg>
      ) : null}

      {config.wordmark ? <OgWordmark {...WORDMARK[look]} /> : null}

      {showHeadline && subject.headline ? (
        <OgHeadline
          config={config}
          headline={subject.headline}
          look={look}
          width={size.width}
        />
      ) : null}

      {config.pathLabel && !showHeadline ? (
        <div
          className="absolute rounded-full bg-foreground px-[0.7em] py-[0.3em] font-medium text-background leading-none shadow-[0_6px_24px_-6px_rgb(0_0_0/0.8)]"
          style={{
            left: look === "square" ? 80 : 56,
            bottom: look === "square" ? 72 : 48,
            fontSize: look === "square" ? 30 : 22,
          }}
        >
          {subject.path}
        </div>
      ) : null}
    </div>
  );
}

const HEADLINE_INSET = {
  wide: { x: 56, bottom: 52 },
  square: { x: 80, bottom: 80 },
} as const;

/** Eyebrow + title, bottom-left over the scrim. */
function OgHeadline({
  config,
  look,
  headline,
  width,
}: {
  config: OgShotConfig;
  look: "wide" | "square";
  headline: OgShotHeadline;
  width: number;
}) {
  const inset = HEADLINE_INSET[look];
  const size = config.headlineSize;
  return (
    <div
      className="absolute flex flex-col"
      style={{
        left: inset.x,
        bottom: inset.bottom,
        width: (width - inset.x * 2) * config.headlineWidth,
        gap: Math.round(size * 0.28),
      }}
    >
      {headline.eyebrow ? (
        <div
          className="font-medium text-muted-foreground leading-none"
          style={{ fontSize: Math.round(Math.max(18, size * 0.36)) }}
        >
          {headline.eyebrow}
        </div>
      ) : null}
      <div
        className="text-balance font-heading font-semibold text-foreground"
        style={{
          fontSize: size,
          lineHeight: 1.04,
          letterSpacing: "-0.02em",
          textShadow: "0 2px 24px rgb(0 0 0 / 0.6)",
        }}
      >
        {headline.title}
      </div>
    </div>
  );
}

/**
 * The tilted plane. Tiles are fitted flat (fit measuring reads client rects),
 * then the plane tilts. Keyed by layout, so camera knobs never re-measure.
 */
function Plane({
  layout,
  config,
  camera: cam,
  subject,
  needsWorld,
  onReady,
  animate,
  replayKey,
}: {
  layout: Layout;
  config: OgShotConfig;
  camera: ReturnType<typeof camera>;
  subject: OgShotSubject;
  needsWorld: boolean;
  onReady: () => void;
  animate: boolean;
  replayKey: number;
}) {
  const dataReady = useWorldDataReady(needsWorld);
  const [mounted, setMounted] = useState(false);
  const [readyTiles, setReadyTiles] = useState(0);
  const [tilted, setTilted] = useState(false);
  useEffect(() => setMounted(true), []);
  const onTileReady = useCallback(() => setReadyTiles((n) => n + 1), []);
  const showCharts = mounted && dataReady;

  useEffect(() => {
    if (!showCharts || readyTiles < layout.tiles.length) {
      return;
    }
    let cancelled = false;
    setTilted(true);
    (async () => {
      await nextFrame();
      await nextFrame();
      if (!cancelled) {
        onReady();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showCharts, readyTiles, layout.tiles.length, onReady]);

  const { pitchX, pitchY, reach } = layout.grid;
  const neighbourFilter = `saturate(${config.neighbourSaturation}) brightness(${config.neighbourBrightness})`;

  return (
    <div
      className="absolute"
      style={{
        left: cam.x,
        top: cam.y,
        width: 0,
        height: 0,
        transformStyle: "preserve-3d",
        transform: tilted
          ? // Camera moves (social videos) set the orbit / pan variables.
            `scale(${config.zoom}) rotateX(${cam.rotateX}deg) rotateZ(${cam.rotateZ}deg) rotateZ(var(--og-orbit, 0deg)) translate3d(var(--og-pan-x, 0px), var(--og-pan-y, 0px), 0)`
          : `scale(${config.zoom})`,
        // Opacity, not visibility: compact tiles fit to their painted marks,
        // and `visibility: hidden` would read as unpainted to every child.
        // Unset once tilted, as opacity < 1 would flatten the 3D plane.
        opacity: tilted ? undefined : 0,
      }}
    >
      {config.mode === "floor" ? (
        <div
          className="absolute"
          style={{
            left: -pitchX * reach - pitchX / 2,
            top: -pitchY * reach - pitchY / 2,
            width: pitchX * (reach * 2 + 1),
            height: pitchY * (reach * 2 + 1),
            backgroundImage:
              "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
            backgroundSize: `${pitchX}px ${pitchY}px`,
            backgroundPosition: "0 0",
          }}
        />
      ) : null}

      {layout.shell ? (
        <div
          className="absolute rounded-[28px] border border-foreground/8 bg-background"
          style={{
            left: layout.shell.x,
            top: layout.shell.y,
            width: layout.shell.width,
            height: layout.shell.height,
          }}
        />
      ) : null}

      {layout.sidebar ? (
        <WindowSidebar
          box={layout.sidebar}
          filter={neighbourFilter}
          subject={subject}
        />
      ) : null}

      {layout.header ? (
        <div
          className="absolute flex flex-col gap-2"
          style={{
            left: layout.header.x,
            top: layout.header.y,
            width: layout.header.width,
          }}
        >
          <div className="font-heading font-semibold text-[44px] leading-none tracking-tight">
            {subject.label}
          </div>
          <div className="font-mono text-[18px] text-muted-foreground">
            {subject.path}
          </div>
        </div>
      ) : null}

      {showCharts
        ? layout.tiles.map((tile) => (
            <Frame
              className={cn(
                "absolute",
                tile.featured &&
                  "shadow-[0_60px_140px_-30px_rgb(0_0_0/0.95)] ring-1 ring-foreground/14"
              )}
              data-og-example={tile.example.title}
              key={tile.key}
              style={
                {
                  left: tile.x,
                  top: tile.y,
                  width: tile.width,
                  height: tile.height,
                  filter: tile.featured
                    ? `saturate(${config.featuredSaturation})`
                    : neighbourFilter,
                  transform: tile.featured
                    ? `translateZ(${config.lift}px)`
                    : undefined,
                  "--og-stretch-height": `${tile.height - TILE_CHROME - TILE_PADDING * 2}px`,
                } as CSSProperties
              }
            >
              <FramePanel className="flex-1 overflow-hidden p-0">
                <TileChart
                  layout={tile.example.previewLayout}
                  onReady={onTileReady}
                  padding={fitPadding(tile, config)}
                  staticPreview={!animate}
                >
                  <Fragment key={replayKey}>{tile.example.render()}</Fragment>
                </TileChart>
              </FramePanel>
            </Frame>
          ))
        : null}
    </div>
  );
}

/**
 * Breathing room around zoomed / scaled charts, from the tile height: compact
 * charts (pie, ring, radar, sunburst) and wide ones (gantt, sankey, heatmap)
 * otherwise fill their tile edge to edge.
 */
function fitPadding(tile: Placed, config: OgShotConfig): number | undefined {
  const layout = tile.example.previewLayout;
  if (designWidth[layout] === null) {
    return;
  }
  const share =
    layout === "compact" ? config.compactPadding : config.widePadding;
  return Math.round(tile.height * share);
}

function WindowSidebar({
  box,
  subject,
  filter,
}: {
  box: { x: number; y: number; width: number; height: number };
  subject: OgShotSubject;
  filter: string;
}) {
  const entries = sidebarEntries(subject);
  return (
    <div
      className="absolute flex flex-col gap-1 overflow-hidden text-[19px]"
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
    >
      <div className="mb-5 flex h-11 items-center rounded-xl border border-foreground/10 px-4 text-muted-foreground/60">
        Search docs…
      </div>
      <div className="mb-2 px-3 font-medium text-[14px] text-muted-foreground/60 uppercase tracking-widest">
        {subject.section}
      </div>
      {entries.map((entry) => {
        const active = entry === subject.label;
        return (
          <div
            className={cn(
              "rounded-lg px-3 py-1.5",
              active
                ? "bg-foreground/8 font-medium text-foreground"
                : "text-muted-foreground"
            )}
            key={entry}
            style={active ? undefined : { filter }}
          >
            {entry}
          </div>
        );
      })}
    </div>
  );
}
