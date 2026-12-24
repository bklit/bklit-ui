import type { ParticleMark, ParticleMarkSpec } from "./context";
import { createEnterClock } from "./enter-clock";
import type { ParticleRevealSettings } from "./settings";
import { MAX_COOLING_S, TRAIL_COOLED } from "./shaders";

/** x, y, landing time (f32) + rand ×4, rgb + kind (u8) + flow xy, opacity, cooling time (i8). */
export const PARTICLE_BYTES = 24;
/** The hot trail gets one spot per square of this size that a mark touches, px. */
const TRAIL_PITCH = 6;
/** Limits on how long a spot stays hot, s: a slow front would leave it lit. */
const COOLING_S = [0.06, 0.3] as const;
/** Above this many texels, a mark is rasterised coarser than 1 px. */
const MAX_TEXELS = 250_000;

type Rgb = readonly [number, number, number];
type Rgba = readonly [number, number, number, number];

export interface PlacedMark {
  mark: ParticleMark;
  /** Seconds after the batch started that this mark did. */
  offset: number;
}

export interface ParticleGeometry {
  data: Uint8Array;
  count: number;
  /** Batch time at which the last particle has faded, s. */
  end: number;
  /** Swirl centre in layer px, or null for linear charts. */
  origin: readonly [number, number] | null;
}

let scratch: CanvasRenderingContext2D | null = null;
let probe: CanvasRenderingContext2D | null = null;

/** CPU-side canvas: the engine reads it back straight away. */
function readable(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true });
}

/** Any CSS colour, `var(--…)` included, as 0–255 rgba. */
function resolveRgba(color: string, host: Element): Rgba {
  let css = color;
  if (color.includes("var(") || color === "currentColor") {
    const el = document.createElement("span");
    el.style.color = color;
    host.appendChild(el);
    css = getComputedStyle(el).color;
    el.remove();
  }
  probe ??= readable(1, 1);
  if (!probe) {
    return [255, 255, 255, 255];
  }
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#888";
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const [r = 255, g = 255, b = 255, a = 255] = probe.getImageData(
    0,
    0,
    1,
    1
  ).data;
  return [r, g, b, a];
}

export function resolveRgb(color: string, host: Element): Rgb {
  const [r, g, b] = resolveRgba(color, host);
  return [r, g, b];
}

/** Maps a mark's own coordinates to layer px. Entry transforms must sit below `frame`. */
interface Placement {
  scaleX: number;
  scaleY: number;
  x: number;
  y: number;
}

function placementOf(frame: Element, layer: HTMLElement): Placement | null {
  const box = layer.getBoundingClientRect();
  // A CSS-scaled ancestor inflates client rects but not layout px.
  const zoom = layer.offsetWidth > 0 ? box.width / layer.offsetWidth : 1;
  if (!(zoom > 0)) {
    return null;
  }
  if (frame instanceof SVGGraphicsElement) {
    const m = frame.getScreenCTM();
    if (!(m && m.a !== 0 && m.d !== 0)) {
      return null;
    }
    return {
      scaleX: m.a / zoom,
      scaleY: m.d / zoom,
      x: (m.e - box.left) / zoom,
      y: (m.f - box.top) / zoom,
    };
  }
  const rect = frame.getBoundingClientRect();
  return {
    scaleX: 1,
    scaleY: 1,
    x: (rect.left - box.left) / zoom,
    y: (rect.top - box.top) / zoom,
  };
}

interface Coverage {
  /** Layer px of the raster's top-left, and the size of a texel. */
  left: number;
  top: number;
  texel: number;
  columns: number;
  /** Raster index of each texel inside the mark. */
  covered: number[];
}

/** Which spots of the layer a mark covers, from a throwaway raster of its path. */
function coverageOf(spec: ParticleMarkSpec, at: Placement): Coverage | null {
  const [x0, y0, x1, y1] = spec.bounds;
  const pad = spec.stroke ? spec.stroke / 2 : 0;
  const left = (x0 - pad) * at.scaleX + at.x;
  const top = (y0 - pad) * at.scaleY + at.y;
  const width = (x1 - x0 + pad * 2) * at.scaleX;
  const height = (y1 - y0 + pad * 2) * at.scaleY;
  if (!(width > 0 && height > 0)) {
    return null;
  }
  const texel = Math.max(1, Math.sqrt((width * height) / MAX_TEXELS));
  const columns = Math.ceil(width / texel);
  const rows = Math.ceil(height / texel);
  scratch ??= readable(columns, rows);
  if (!scratch) {
    return null;
  }
  const { canvas } = scratch;
  if (canvas.width < columns || canvas.height < rows) {
    canvas.width = Math.max(canvas.width, columns);
    canvas.height = Math.max(canvas.height, rows);
  }
  scratch.setTransform(1, 0, 0, 1, 0, 0);
  scratch.clearRect(0, 0, columns, rows);
  scratch.setTransform(
    at.scaleX / texel,
    0,
    0,
    at.scaleY / texel,
    (at.x - left) / texel,
    (at.y - top) / texel
  );
  const path = new Path2D(spec.path);
  if (spec.stroke) {
    scratch.strokeStyle = "#fff";
    scratch.lineWidth = spec.stroke;
    scratch.stroke(path);
  } else {
    scratch.fillStyle = "#fff";
    scratch.fill(path);
  }
  const { data } = scratch.getImageData(0, 0, columns, rows);
  const covered: number[] = [];
  for (let i = 0; i < columns * rows; i++) {
    if ((data[i * 4 + 3] ?? 0) >= 110) {
      covered.push(i);
    }
  }
  return { left, top, texel, columns, covered };
}

/** One texel per `TRAIL_PITCH` square the mark touches. */
function trailTexels({ columns, covered, texel }: Coverage): number[] {
  const squares = new Map<number, number>();
  const across = Math.ceil((columns * texel) / TRAIL_PITCH) + 1;
  for (const index of covered) {
    const column = Math.floor(((index % columns) * texel) / TRAIL_PITCH);
    const row = Math.floor((Math.floor(index / columns) * texel) / TRAIL_PITCH);
    // The last one wins, so spots don't all sit in their square's corner.
    squares.set(row * across + column, index);
  }
  return [...squares.values()];
}

/** Deterministic, so every replay looks the same. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

/** Marks share colours, and resolving a `var()` restyles the page: do each once. */
function cachedColors(host: Element) {
  const resolved = new Map<string, Rgba>();
  return (color: string): Rgba => {
    const rgba = resolved.get(color) ?? resolveRgba(color, host);
    resolved.set(color, rgba);
    return rgba;
  };
}

function colorSampler(
  { color }: ParticleMarkSpec,
  resolve: (color: string) => Rgba
) {
  if (typeof color === "string") {
    const rgba = resolve(color);
    return () => rgba;
  }
  const stops = color.stops.map(resolve);
  return (x: number, y: number): Rgba => {
    const at = Math.min(1, Math.max(0, color.at(x, y))) * (stops.length - 1);
    const from = stops[Math.floor(at)] ?? [255, 255, 255, 255];
    const to = stops[Math.ceil(at)] ?? from;
    const t = at - Math.floor(at);
    return [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t,
      from[2] + (to[2] - from[2]) * t,
      from[3] + (to[3] - from[3]) * t,
    ];
  };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Turn a batch of marks into one vertex buffer. Null when nothing is visible. */
export function buildParticles(
  marks: readonly PlacedMark[],
  layer: HTMLElement,
  settings: ParticleRevealSettings,
  budget: number
): ParticleGeometry | null {
  const density = Math.max(0, settings.density);
  const placed = marks.flatMap((mark) => {
    const spec = mark.mark.spec();
    const at = spec?.frame ? placementOf(spec.frame, layer) : null;
    const coverage = spec && at ? coverageOf(spec, at) : null;
    if (!(spec && at && coverage?.covered.length)) {
      return [];
    }
    const wanted = coverage.covered.length * coverage.texel ** 2 * density;
    const trail =
      settings.trail > 0 && settings.heat > 0 ? trailTexels(coverage) : [];
    return [{ mark, spec, at, coverage, wanted, trail }];
  });
  const total = placed.reduce((sum, { wanted }) => sum + wanted, 0);
  const share = Math.min(
    1,
    Math.min(settings.maxParticles, budget) / Math.max(1, total)
  );
  const capacity = placed.reduce(
    (sum, { wanted, trail }) => sum + Math.round(wanted * share) + trail.length,
    0
  );
  if (capacity === 0) {
    return null;
  }

  const buffer = new ArrayBuffer(capacity * PARTICLE_BYTES);
  const floats = new Float32Array(buffer);
  const bytes = new Uint8Array(buffer);
  const signed = new Int8Array(buffer);
  const random = seededRandom(73_313);
  const resolveColor = cachedColors(layer);
  const longestLife = Math.max(...settings.life) / 1000;
  let count = 0;
  let end = 0;
  let origin: [number, number] | null = null;

  for (const { mark, spec, at, coverage, wanted, trail } of placed) {
    const { left, top, texel, columns, covered } = coverage;
    const clock = createEnterClock(mark.mark.transition);
    const colorAt = colorSampler(spec, resolveColor);
    const start = mark.offset + mark.mark.delay + settings.leadIn / 1000;
    const { flow } = spec;
    let flowX = 1;
    let flowY = 0;
    if (flow.type === "polar") {
      flowX = flow.direction;
      origin ??= [
        flow.center[0] * at.scaleX + at.x,
        flow.center[1] * at.scaleY + at.y,
      ];
    } else {
      [flowX, flowY] = flow.direction;
    }

    /** When the mark's own front reaches a point, in batch time. */
    const reachedAt = (x: number, y: number) =>
      start +
      (spec.delayAt?.(x, y) ?? 0) +
      clock.timeAt(clamp01(spec.progressAt(x, y)));

    /** Time the front takes to get `trail` px further, from how fast it passes here. */
    const coolingAt = (x: number, y: number, reached: number) => {
      const secondsPerPx = Math.hypot(
        (reachedAt(x + 1, y) - reached) / at.scaleX,
        (reachedAt(x, y + 1) - reached) / at.scaleY
      );
      return Math.min(
        COOLING_S[1],
        Math.max(COOLING_S[0], secondsPerPx * settings.trail)
      );
    };

    const write = (index: number, isTrail: boolean) => {
      const px = left + ((index % columns) + random()) * texel;
      const py = top + (Math.floor(index / columns) + random()) * texel;
      const x = (px - at.x) / at.scaleX;
      const y = (py - at.y) / at.scaleY;
      const landing = reachedAt(x, y);
      const cooling = isTrail ? coolingAt(x, y, landing) : 0;
      const opacity =
        typeof spec.opacity === "function"
          ? spec.opacity(x, y)
          : (spec.opacity ?? 1);
      const [r, g, b, a] = colorAt(x, y);
      const o = count * PARTICLE_BYTES;
      const f = o / 4;
      floats[f] = px;
      floats[f + 1] = py;
      floats[f + 2] = landing;
      bytes[o + 12] = random() * 255;
      bytes[o + 13] = random() * 255;
      bytes[o + 14] = random() * 255;
      bytes[o + 15] = random() * 255;
      bytes[o + 16] = r;
      bytes[o + 17] = g;
      bytes[o + 18] = b;
      bytes[o + 19] = isTrail ? 0 : 255;
      signed[o + 20] = flowX * 127;
      signed[o + 21] = flowY * 127;
      signed[o + 22] = clamp01((opacity * a) / 255) * 127;
      signed[o + 23] = (cooling / MAX_COOLING_S) * 127;
      count++;
      end = Math.max(
        end,
        landing + (isTrail ? cooling * TRAIL_COOLED : longestLife)
      );
    };

    for (const index of trail) {
      write(index, true);
    }
    // Random within even strides, so the mark fills without clumps or a grid.
    const particles = Math.round(wanted * share);
    for (let i = 0; i < particles; i++) {
      const slot = Math.floor(((i + random()) / particles) * covered.length);
      write(covered[slot] ?? 0, false);
    }
  }

  return { data: bytes, count, end, origin };
}
