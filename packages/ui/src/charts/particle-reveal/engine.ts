import {
  buildParticles,
  PARTICLE_BYTES,
  type ParticleGeometry,
  type PlacedMark,
  resolveRgb,
} from "./build";
import type { ParticleMark } from "./context";
import { createEnterClock } from "./enter-clock";
import { type ParticleRevealSettings, particleLeadSeconds } from "./settings";
import { PARTICLE_FRAGMENT, PARTICLE_VERTEX } from "./shaders";

/**
 * One WebGL context and one frame loop for every particle reveal on the page.
 *
 * Browsers allow roughly 16 live WebGL contexts, so a context per chart breaks
 * a dashboard. Here all running charts are drawn side by side into one hidden
 * canvas, then each region is copied to that chart's own 2D canvas. The loop
 * only runs while something is on screen and moving, and the context is
 * released once the page has been still for a while.
 */

const MAX_DPR = 2;
/** Particles alive across the page. Past it, new charts get fewer. */
const PAGE_BUDGET = 80_000;
const MIN_CHART_BUDGET = 1500;
/** Main-thread time per frame for building particles; the rest waits a frame. */
const BUILD_BUDGET_MS = 5;
const RELEASE_AFTER_MS = 20_000;
/** Frames slower than this (ms) for a while drop the resolution. */
const SLOW_FRAME_MS = 24;
const SLOW_FRAMES = 14;
const MIN_QUALITY = 0.5;
const ATLAS_LIMIT = 4096;

interface Batch {
  marks: Map<symbol, PlacedMark>;
  startedAt: number;
  geometry: ParticleGeometry | null;
  buffer: WebGLBuffer | null;
  vao: WebGLVertexArrayObject | null;
  built: boolean;
  settings: ParticleRevealSettings;
  /** Ends the batch even if its chart is offscreen and never drawn. */
  expiry: number;
}

export interface ParticleHost {
  play: (mark: ParticleMark, settings: ParticleRevealSettings) => () => void;
  dispose: () => void;
}

interface HostState {
  /** Covers the chart plus `bleed` on every side. */
  layer: HTMLElement;
  canvas: HTMLCanvasElement | null;
  context: CanvasRenderingContext2D | null;
  visible: boolean;
  width: number;
  height: number;
  batches: Batch[];
  dark: boolean;
}

interface Gpu {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  /** False while the driver still compiles, so the page never waits for it. */
  ready: () => boolean;
  uniform: (name: string) => WebGLUniformLocation | null;
}

const hosts = new Set<HostState>();
let gpu: Gpu | null = null;
let gpuFailed = false;
let frame = 0;
let releaseTimer = 0;
let quality = 1;
let slowFrames = 0;
let lastFrameAt = 0;
const stats = { cpuMs: 0, buildMs: 0, frameMs: 0 };

export function particlesSupported(): boolean {
  return !gpuFailed && typeof WebGL2RenderingContext !== "undefined";
}

/** Live numbers for the lab. */
export function readParticleStats() {
  let particles = 0;
  let charts = 0;
  for (const host of hosts) {
    charts += host.batches.length > 0 ? 1 : 0;
    for (const batch of host.batches) {
      particles += batch.geometry?.count ?? 0;
    }
  }
  return {
    ...stats,
    particles,
    charts,
    quality,
    contexts: gpu ? 1 : 0,
    running: frame !== 0,
  };
}

function startCompile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
) {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function createGpu(): Gpu | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
  });
  const program = gl?.createProgram();
  const vertex = gl && startCompile(gl, gl.VERTEX_SHADER, PARTICLE_VERTEX);
  const fragment =
    gl && startCompile(gl, gl.FRAGMENT_SHADER, PARTICLE_FRAGMENT);
  if (!(gl && program && vertex && fragment)) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  // Asking for the link status blocks until the driver is done, which costs a
  // frame or two. With this extension we can ask whether it would block first.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let linked = false;
  const ready = () => {
    if (linked) {
      return true;
    }
    if (
      parallel &&
      !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
    ) {
      return false;
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn(
        "[ParticleReveal]",
        gl.getProgramInfoLog(program) ||
          gl.getShaderInfoLog(vertex) ||
          gl.getShaderInfoLog(fragment)
      );
      gpuFailed = true;
      return false;
    }
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    linked = true;
    return true;
  };
  canvas.addEventListener("webglcontextlost", () => {
    if (gpu?.canvas === canvas) {
      // Buffers died with the context. The SVG marks finish on their own.
      gpu = null;
      dropEverything();
    }
  });
  const locations = new Map<string, WebGLUniformLocation | null>();
  return {
    gl,
    canvas,
    ready,
    uniform: (name) => {
      if (!locations.has(name)) {
        locations.set(name, gl.getUniformLocation(program, name));
      }
      return locations.get(name) ?? null;
    },
  };
}

function acquireGpu(): Gpu | null {
  if (gpu || gpuFailed) {
    return gpu;
  }
  gpu = createGpu();
  gpuFailed = gpu === null;
  return gpu;
}

function releaseGpu() {
  const released = gpu;
  gpu = null;
  released?.gl.getExtension("WEBGL_lose_context")?.loseContext();
}

function hideCanvas(host: HostState) {
  host.canvas?.remove();
  host.canvas = null;
  host.context = null;
}

function dropBatch(host: HostState, batch: Batch) {
  window.clearTimeout(batch.expiry);
  host.batches = host.batches.filter((other) => other !== batch);
  if (gpu && batch.buffer) {
    gpu.gl.deleteBuffer(batch.buffer);
    gpu.gl.deleteVertexArray(batch.vao);
  }
  if (host.batches.length === 0) {
    hideCanvas(host);
  }
}

function dropEverything() {
  for (const host of hosts) {
    for (const batch of [...host.batches]) {
      dropBatch(host, batch);
    }
  }
}

/** Light text on the chart means a dark surface. */
function isDarkSurface(element: Element): boolean {
  const [r, g, b] = resolveRgb(getComputedStyle(element).color, element);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128;
}

function upload({ gl }: Gpu, batch: Batch, geometry: ParticleGeometry) {
  batch.vao = gl.createVertexArray();
  batch.buffer = gl.createBuffer();
  gl.bindVertexArray(batch.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, batch.buffer);
  gl.bufferData(gl.ARRAY_BUFFER, geometry.data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, PARTICLE_BYTES, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, PARTICLE_BYTES, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, PARTICLE_BYTES, 16);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.BYTE, true, PARTICLE_BYTES, 20);
  gl.bindVertexArray(null);
}

function build(device: Gpu, host: HostState, batch: Batch) {
  batch.built = true;
  const used = readParticleStats().particles;
  const budget = Math.max(MIN_CHART_BUDGET, PAGE_BUDGET - used);
  host.width = host.layer.offsetWidth;
  host.height = host.layer.offsetHeight;
  host.dark = isDarkSurface(host.layer);
  batch.geometry = buildParticles(
    [...batch.marks.values()],
    host.layer,
    batch.settings,
    budget
  );
  if (batch.geometry) {
    upload(device, batch, batch.geometry);
    // The GPU has its own copy now.
    batch.geometry.data = new Uint8Array(0);
  }
}

function endOf(batch: Batch): number {
  return batch.geometry?.end ?? 0;
}

/** Room for marks that stagger inside one tween (`delayAt`), which only a build measures. */
const UNBUILT_SLACK_S = 1.5;

/** When an offscreen batch is over: its marks have entered without it. */
function unbuiltEndOf(batch: Batch): number {
  let end = 0;
  for (const { mark, offset } of batch.marks.values()) {
    const { duration } = createEnterClock(mark.transition);
    end = Math.max(end, offset + mark.delay + duration);
  }
  return end + particleLeadSeconds(batch.settings) + UNBUILT_SLACK_S;
}

function expireLater(host: HostState, batch: Batch, seconds: number) {
  batch.expiry = window.setTimeout(() => {
    const end = batch.built ? endOf(batch) : unbuiltEndOf(batch);
    const left = end - (performance.now() - batch.startedAt) / 1000;
    if (left > 0) {
      expireLater(host, batch, left);
    } else {
      dropBatch(host, batch);
    }
  }, seconds * 1000);
}

function drawBatch(device: Gpu, host: HostState, batch: Batch, now: number) {
  const { gl, uniform } = device;
  const { geometry, settings: s } = batch;
  if (!geometry) {
    return;
  }
  gl.uniform2f(uniform("u_res"), host.width, host.height);
  gl.uniform1f(uniform("u_time"), Math.max(0, now - batch.startedAt) / 1000);
  gl.uniform2f(uniform("u_flight"), s.flight[0] / 1000, s.flight[1] / 1000);
  gl.uniform2f(uniform("u_life"), s.life[0] / 1000, s.life[1] / 1000);
  gl.uniform1f(uniform("u_spread"), s.spread);
  gl.uniform1f(uniform("u_swirl"), s.swirl);
  gl.uniform1f(uniform("u_turbulence"), s.turbulence);
  gl.uniform1f(uniform("u_landing"), Math.max(1, s.landing));
  gl.uniform2f(uniform("u_size"), s.size[0], s.size[1]);
  gl.uniform1f(uniform("u_heat"), s.heat);
  gl.uniform1f(uniform("u_twinkle"), s.twinkle);
  gl.uniform1f(uniform("u_polar"), geometry.origin ? 1 : 0);
  gl.uniform2f(
    uniform("u_origin"),
    geometry.origin?.[0] ?? 0,
    geometry.origin?.[1] ?? 0
  );
  gl.uniform1f(uniform("u_dark"), host.dark ? 1 : 0);
  // Particles add light on a dark surface; on a light one that would wash
  // their colour out, so they cover like paint.
  gl.blendFunc(gl.ONE, host.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
  const colors = s.colors?.length ? s.colors : null;
  gl.uniform1f(uniform("u_useColors"), colors ? 1 : 0);
  if (colors) {
    const stops = [0, 1, 2, 3].flatMap((i) =>
      resolveCached(colors[i % colors.length] ?? "#fff", host.layer)
    );
    gl.uniform3fv(uniform("u_colors[0]"), stops);
  }
  gl.bindVertexArray(batch.vao);
  gl.drawArrays(gl.POINTS, 0, geometry.count);
}

const colorCache = new Map<string, number[]>();

/** Particle colours are read every frame; plain CSS colours only need resolving once. */
function resolveCached(color: string, host: Element): number[] {
  let rgb = colorCache.get(color);
  if (!rgb) {
    rgb = resolveRgb(color, host).map((channel) => channel / 255);
    if (!color.includes("var(")) {
      colorCache.set(color, rgb);
    }
  }
  return rgb;
}

interface Slot {
  host: HostState;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Shelf-pack charts into as few atlas pages as fit. */
function packAtlas(drawable: HostState[], dpr: number): Slot[][] {
  const pages: Slot[][] = [];
  let page: Slot[] = [];
  let x = 0;
  let y = 0;
  let shelf = 0;
  const sized = drawable
    .map((host) => {
      // A chart wider than the atlas gets a lower resolution, not a squash.
      const scale = Math.min(
        dpr,
        ATLAS_LIMIT / host.width,
        ATLAS_LIMIT / host.height
      );
      return {
        host,
        width: Math.min(ATLAS_LIMIT, Math.ceil(host.width * scale)),
        height: Math.min(ATLAS_LIMIT, Math.ceil(host.height * scale)),
      };
    })
    .sort((a, b) => b.height - a.height);
  for (const { host, width, height } of sized) {
    if (x + width > ATLAS_LIMIT) {
      x = 0;
      y += shelf;
      shelf = 0;
    }
    if (y + height > ATLAS_LIMIT) {
      pages.push(page);
      page = [];
      x = 0;
      y = 0;
      shelf = 0;
    }
    page.push({ host, x, y, width, height });
    x += width;
    shelf = Math.max(shelf, height);
  }
  if (page.length > 0) {
    pages.push(page);
  }
  return pages;
}

function ensureCanvas(host: HostState, width: number, height: number) {
  if (!host.canvas) {
    host.canvas = document.createElement("canvas");
    host.canvas.style.cssText = "display:block;width:100%;height:100%";
    host.context = host.canvas.getContext("2d");
    host.layer.appendChild(host.canvas);
  }
  if (host.canvas.width !== width || host.canvas.height !== height) {
    host.canvas.width = width;
    host.canvas.height = height;
  }
}

function drawPage(device: Gpu, page: Slot[], now: number) {
  const { gl, canvas } = device;
  const width = Math.max(...page.map((slot) => slot.x + slot.width));
  const height = Math.max(...page.map((slot) => slot.y + slot.height));
  // Grow only: resizing reallocates the drawing buffer.
  if (canvas.width < width || canvas.height < height) {
    canvas.width = Math.max(canvas.width, width);
    canvas.height = Math.max(canvas.height, height);
  }
  gl.clearColor(0, 0, 0, 0);
  for (const slot of page) {
    const bottom = canvas.height - slot.y - slot.height;
    gl.viewport(slot.x, bottom, slot.width, slot.height);
    gl.scissor(slot.x, bottom, slot.width, slot.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(device.uniform("u_dpr"), slot.width / slot.host.width);
    for (const batch of slot.host.batches) {
      drawBatch(device, slot.host, batch, now);
    }
  }
  // Copied in the same task, so the drawing buffer is still intact.
  for (const { host, x, y, width: w, height: h } of page) {
    ensureCanvas(host, w, h);
    if (host.context) {
      host.context.globalCompositeOperation = "copy";
      host.context.drawImage(canvas, x, y, w, h, 0, 0, w, h);
    }
  }
}

function buildPending(device: Gpu, now: number) {
  const deadline = performance.now() + BUILD_BUDGET_MS;
  for (const host of hosts) {
    for (const batch of [...host.batches]) {
      if (!batch.built && host.visible) {
        if (performance.now() > deadline) {
          return;
        }
        build(device, host, batch);
      }
      const elapsed = (now - batch.startedAt) / 1000;
      if (batch.built && elapsed > endOf(batch)) {
        dropBatch(host, batch);
      }
    }
  }
}

/** Drop the resolution when frames run long, before anyone sees jank. */
function trackSpeed(now: number) {
  const delta = now - lastFrameAt;
  lastFrameAt = now;
  if (delta <= 0 || delta > 250) {
    return;
  }
  stats.frameMs += (delta - stats.frameMs) * 0.1;
  slowFrames = delta > SLOW_FRAME_MS ? slowFrames + 1 : 0;
  if (slowFrames >= SLOW_FRAMES && quality > MIN_QUALITY) {
    quality = Math.max(MIN_QUALITY, quality * 0.75);
    slowFrames = 0;
  }
}

function tick() {
  frame = 0;
  const now = performance.now();
  const device = acquireGpu();
  if (!device) {
    dropEverything();
    return;
  }
  if (!device.ready()) {
    if (gpuFailed) {
      gpu = null;
      dropEverything();
    } else {
      schedule();
    }
    return;
  }
  trackSpeed(now);
  buildPending(device, now);
  const builtAt = performance.now();
  stats.buildMs = builtAt - now;
  const drawable = [...hosts].filter(
    (host) =>
      host.visible &&
      host.width > 0 &&
      host.height > 0 &&
      host.batches.some((batch) => batch.geometry)
  );
  if (drawable.length > 0) {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR) * quality;
    for (const page of packAtlas(drawable, dpr)) {
      drawPage(device, page, now);
    }
  }
  stats.cpuMs = performance.now() - builtAt;
  schedule();
}

function schedule() {
  const busy = [...hosts].some(
    (host) => host.visible && host.batches.length > 0
  );
  if (!busy) {
    window.clearTimeout(releaseTimer);
    if (gpu) {
      releaseTimer = window.setTimeout(() => {
        quality = 1;
        releaseGpu();
      }, RELEASE_AFTER_MS);
    }
    return;
  }
  window.clearTimeout(releaseTimer);
  if (!frame) {
    frame = requestAnimationFrame(tick);
  }
}

/** Register a chart's particle layer. */
export function createParticleHost(layer: HTMLElement): ParticleHost {
  const rect = layer.getBoundingClientRect();
  const host: HostState = {
    layer,
    canvas: null,
    context: null,
    visible: rect.bottom >= 0 && rect.top <= window.innerHeight,
    width: 0,
    height: 0,
    batches: [],
    dark: true,
  };
  hosts.add(host);

  const intersection = new IntersectionObserver((entries) => {
    host.visible = entries.at(-1)?.isIntersecting ?? true;
    if (host.visible) {
      // Anything that finished offscreen is simply dropped by its clock.
      schedule();
    }
  });
  intersection.observe(layer);

  // The targets belong to the old layout: let the SVG marks carry on alone.
  const resize = new ResizeObserver(() => {
    const moved =
      host.width > 0 &&
      (Math.abs(layer.offsetWidth - host.width) > 1 ||
        Math.abs(layer.offsetHeight - host.height) > 1);
    if (moved) {
      for (const batch of [...host.batches]) {
        if (batch.built) {
          dropBatch(host, batch);
        }
      }
    }
  });
  resize.observe(layer);

  return {
    play: (mark, settings) => {
      const id = Symbol("mark");
      const now = performance.now();
      // Marks that start before the next frame share a batch and a draw call.
      let batch = host.batches.find(
        (candidate) => !candidate.built && candidate.settings === settings
      );
      if (!batch) {
        batch = {
          marks: new Map(),
          startedAt: now,
          geometry: null,
          buffer: null,
          vao: null,
          built: false,
          settings,
          expiry: 0,
        };
        host.batches.push(batch);
        expireLater(host, batch, 2);
      }
      const joined = batch;
      joined.marks.set(id, { mark, offset: (now - joined.startedAt) / 1000 });
      schedule();
      return () => {
        joined.marks.delete(id);
        if (joined.marks.size === 0) {
          dropBatch(host, joined);
        }
      };
    },
    dispose: () => {
      intersection.disconnect();
      resize.disconnect();
      for (const batch of [...host.batches]) {
        dropBatch(host, batch);
      }
      hosts.delete(host);
    },
  };
}
