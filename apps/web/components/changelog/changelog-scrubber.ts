import {
  approach,
  type ChangelogPost,
  clamp,
  dayOf,
  type Frame,
  mix,
  smooth,
} from "./changelog-scene";
import {
  buildAxis,
  buildCurve,
  type ChangelogAxis,
  type ChangelogCurve,
  monthOf,
} from "./changelog-timeline";

/** Height the scrubber keeps once it has become a ruler. */
export const RULER_HEIGHT = 112;

const PARTICLES = 2600;
/** How far dust hangs from the line, and how far ahead it gathers. */
const SCATTER = 80;
const BAND = 270;
const DRIFT = 12;
/** Morph: how far grains swing out, and how much they leave one by one. */
const BURST = 58;
const STAGGER = 0.85;
/** Ruler: reach and lift of the lens around the reading window. */
const LENS = 55;
const LENS_LIFT = 1.6;
const CONTOURS = 9;
const PAD = 12;

interface Dot {
  post: ChangelogPost;
  /** Index in the newest-first list. */
  index: number;
  /** Position on the day axis, and height in that day's stack. */
  u: number;
  level: number;
}

interface Grain {
  ahead: boolean;
  x: number;
  /** Fractional post it belongs to. */
  t: number;
  contour: number;
  angle: number;
  distance: number;
  /** 0–1: size, brightness and turn in the morph. */
  seed: number;
}

export interface ScrubberTimeline {
  axis: ChangelogAxis;
  curve: ChangelogCurve;
  /** Oldest first, matching the curve. */
  dots: Dot[];
  dust: Grain[];
}

/** Seeded, so the dust hangs the same way on every visit. */
function randomSource() {
  let seed = 7;
  return () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
}

export function buildTimeline(posts: ChangelogPost[]): ScrubberTimeline {
  const axis = buildAxis(posts);
  const curve = buildCurve(posts);
  const stacks = new Map<string, number>();
  const dots = posts
    .map((post, index) => ({ post, index }))
    .reverse()
    .map(({ post, index }) => {
      const level = stacks.get(post.date) ?? 0;
      stacks.set(post.date, level + 1);
      return { post, index, level, u: axis.at.get(dayOf(post.date)) ?? 0 };
    });
  const random = randomSource();
  const dust = Array.from({ length: PARTICLES }, (_, i) => {
    const ahead = i % 4 === 0; // a quarter hangs past the newest post
    const x = random();
    const lane = random();
    return {
      ahead,
      x: ahead ? x ** 1.5 : x,
      t: ahead ? posts.length - 1 : curve.inverse(x),
      contour: lane < 0.55 ? 1 : Math.ceil(lane * CONTOURS) / CONTOURS,
      angle: random() * 2 * Math.PI,
      distance: random() ** 0.6,
      seed: random(),
    };
  });
  return { axis, curve, dots, dust };
}

/** Eased state that outlives a frame. */
export interface ScrubberMotion {
  /** Cursor, in fractional posts from the oldest. */
  position: number;
  target: number;
  dragging: boolean;
  intro: boolean;
  /** Recent speed, 0–1; stirs the dust. */
  kick: number;
  /** 0 = line, 1 = ruler. Bound to the scroll. */
  morph: number;
  /** Ends of the bracket around the posts on screen. */
  from: number;
  to: number;
  ready: boolean;
}

export const restingMotion = (target: number): ScrubberMotion => ({
  position: -1.5,
  target,
  dragging: false,
  intro: true,
  kick: 0,
  morph: 0,
  from: 0,
  to: 0,
  ready: false,
});

export interface ScrubberView {
  timeline: ScrubberTimeline;
  /** Posts on screen. */
  reading: ChangelogPost[];
  hovered: ChangelogPost | null;
  /** Slugs that match the search; null while not searching. */
  matches: Set<string> | null;
}

const tailOf = (width: number) => Math.min(150, width * 0.13);
const rulerX = (u: number, span: number, width: number) =>
  10 + (u / span) * (width - 20);

/** Pointer x → fractional post on the line. */
export function postAtLine(
  { curve }: ScrubberTimeline,
  x: number,
  width: number
) {
  return curve.inverse(clamp((x - PAD) / (width - PAD - tailOf(width))));
}

/** Pointer → index of the nearest dot on the ruler. */
export function postAtRuler(
  { axis, dots }: ScrubberTimeline,
  pointer: { x: number; fromBottom: number },
  width: number,
  matches: Set<string> | null
) {
  let best = 0;
  let score = Number.POSITIVE_INFINITY;
  for (const dot of dots) {
    if (matches && !matches.has(dot.post.slug)) {
      continue;
    }
    const cost =
      Math.abs(rulerX(dot.u, axis.span, width) - pointer.x) * 100 +
      Math.abs(pointer.fromBottom - 40 - dot.level * 8.5);
    if (cost < score) {
      score = cost;
      best = dot.index;
    }
  }
  return best;
}

/** Everything one frame's layers share. */
interface Scene extends Frame, ScrubberView {
  motion: ScrubberMotion;
  /** Morph progress; snaps under reduced motion. */
  p: number;
  eased: number;
  /** Opacity of the line's and the ruler's own marks. */
  line: number;
  ruler: number;
  base: number;
  roof: number;
  run: number;
  tail: number;
  position: number;
  cursor: number;
  focus: number;
  X: (t: number) => number;
  Y: (t: number, contour?: number) => number;
  U: (u: number) => number;
  lens: (x: number) => number;
  homes: { x: number; y: number }[];
  /** False when the search left nothing to bracket. */
  bracketed: boolean;
  settled: boolean;
}

function advance(frame: Frame, motion: ScrubberMotion) {
  const { dt, reduced } = frame;
  const before = motion.position;
  let rate = 9;
  if (motion.dragging) {
    rate = 30;
  }
  if (motion.intro) {
    rate = 2.6;
  }
  motion.position = reduced
    ? motion.target
    : approach(motion.position, motion.target, rate, dt);
  if (Math.abs(motion.position - motion.target) < 0.4) {
    motion.intro = false;
  }
  const speed = Math.abs(motion.position - before) / Math.max(dt, 0.001);
  motion.kick = approach(motion.kick, reduced ? 0 : clamp(speed / 14), 7, dt);
}

function buildScene(
  frame: Frame,
  motion: ScrubberMotion,
  view: ScrubberView
): Scene {
  const { w, h, dt, reduced } = frame;
  const { axis, curve, dots } = view.timeline;
  advance(frame, motion);

  const p = reduced ? Math.round(motion.morph) : motion.morph;
  const base = h - 32;
  // The roof follows the top of the visible strip, so the hills press down 1:1
  // with the scroll.
  const roof = 64 + motion.morph * (h - RULER_HEIGHT);
  const tail = tailOf(w);
  const run = w - PAD - tail;
  const X = (t: number) => PAD + (t < 0 ? t * PAD : curve.along(t) * run);
  const Y = (t: number, contour = 1) =>
    base - (curve.height(t) / curve.top) * (base - roof) * contour;
  const U = (u: number) => rulerX(u, axis.span, w);
  const placeOf = (post: ChangelogPost) =>
    U(axis.at.get(dayOf(post.date)) ?? 0);

  const reading = view.reading.map(placeOf);
  const bracketed = reading.length > 0;
  const from = bracketed ? Math.min(...reading) - 7 : 0;
  const to = bracketed ? Math.max(...reading) + 7 : 0;
  const rate = reduced || !motion.ready ? 1e6 : 16;
  motion.from = approach(motion.from, from, rate, dt);
  motion.to = approach(motion.to, to, rate, dt);
  motion.ready = true;

  const focus = view.hovered
    ? placeOf(view.hovered)
    : (motion.from + motion.to) / 2;
  const lens = (x: number) => p * Math.exp(-(((x - focus) / LENS) ** 2));

  return {
    ...frame,
    ...view,
    motion,
    p,
    eased: smooth(p),
    line: clamp(1 - p * 1.7),
    ruler: clamp(p * 2 - 0.8),
    base,
    roof,
    run,
    tail,
    position: Math.max(0, motion.position),
    cursor: X(motion.position),
    focus,
    X,
    Y,
    U,
    lens,
    homes: dots.map((dot) => {
      const x = U(dot.u);
      return {
        x,
        y: base - 8 - dot.level * (7.5 + LENS_LIFT * lens(x)),
      };
    }),
    bracketed,
    settled: motion.from === from && motion.to === to,
  };
}

function segment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number
) {
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
}

/** Rules and ticks. One tick per post becomes one per day. */
function drawScales(scene: Scene) {
  const { ctx, w, h, base, roof, line, ruler, position, X, U, lens } = scene;
  const { axis, dots } = scene.timeline;
  if (line) {
    ctx.globalAlpha = 0.1 * line;
    ctx.beginPath();
    for (let k = 0; k <= 3; k++) {
      const y = mix(base, roof, k / 3);
      segment(ctx, 0, y, w, y);
    }
    ctx.stroke();
  }
  let month = "";
  let monthIndex = 0;
  let lastLabel = -99;
  for (const [i, dot] of dots.entries()) {
    const label = monthOf(dot.post.date);
    const first = label !== month;
    const x = X(i);
    if (line) {
      const near = Math.exp(-(((i - position) / 2) ** 2));
      ctx.globalAlpha = (0.28 + 0.6 * near) * line;
      ctx.beginPath();
      segment(ctx, x, base + 4, x, base + (first ? 14 : 9) + 3 * near);
      ctx.stroke();
    }
    if (first) {
      // Month names slide between the two scales.
      month = label;
      const to = axis.months[monthIndex++];
      const at = mix(x + 4, to === undefined ? x : U(to), scene.eased);
      if (at - lastLabel > 28) {
        ctx.globalAlpha = 0.55;
        ctx.fillText(label, at, h - 4);
        lastLabel = at;
      }
    }
  }
  if (!ruler) {
    return;
  }
  for (const u of axis.at.values()) {
    const x = U(u);
    const near = lens(x);
    ctx.globalAlpha = (0.24 + 0.5 * near) * ruler;
    ctx.beginPath();
    segment(ctx, x, base, x, base + 5 + 5 * near);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.45 * ruler;
  ctx.beginPath();
  for (const u of axis.breaks) {
    const x = U(u);
    segment(ctx, x - 5, base + 7, x - 1, base - 3);
    segment(ctx, x + 1, base + 7, x + 5, base - 3);
  }
  ctx.stroke();
}

/** The line as far as it has been drawn, lit just behind the cursor. */
function drawLine(scene: Scene) {
  const { ctx, h, line, position, cursor, accent, motion, X, Y } = scene;
  if (!(line && motion.position > 0)) {
    return;
  }
  const samples = Math.ceil(position * 14);
  const stroke = (contour: number) => {
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * position;
      ctx.lineTo(X(t), Y(t, contour));
    }
    ctx.stroke();
  };
  const strokeAll = (inner: number, outer: number) => {
    ctx.globalAlpha = inner * line;
    for (let k = 1; k < CONTOURS; k++) {
      stroke(k / CONTOURS);
    }
    ctx.globalAlpha = outer * line;
    stroke(1);
  };
  strokeAll(0.2, 0.95);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cursor - 170, 0, 171, h);
  ctx.clip();
  const light = ctx.createLinearGradient(cursor - 170, 0, cursor, 0);
  light.addColorStop(0, "transparent");
  light.addColorStop(1, accent);
  ctx.strokeStyle = light;
  strokeAll(0.55, 1);
  ctx.restore();
}

/**
 * Ahead of the cursor dust hangs loose. During the morph the whole line lets
 * go, and every grain lands on the post it belongs to.
 */
function drawDust(scene: Scene) {
  const { w, p, reduced } = scene;
  if (p === 1) {
    return;
  }
  const { dust } = scene.timeline;
  const count = Math.round(dust.length * clamp(w / 1300, 0.35, 1));
  const size = w < 640 ? 1.2 : 1.5;
  const drift = reduced ? 0 : DRIFT;
  for (const grain of dust.slice(0, count)) {
    drawGrain(scene, grain, size, drift);
  }
}

function drawGrain(scene: Scene, grain: Grain, size: number, drift: number) {
  const { ctx, p, base, run, tail, cursor, time, motion, accent, ink, Y } =
    scene;
  const { angle, distance, seed } = grain;
  const x = PAD + (grain.ahead ? run + grain.x * tail : grain.x * run);
  const ahead = x - cursor;
  const home = scene.homes[Math.round(grain.t)];
  if ((ahead < 0 && p === 0) || !home) {
    return;
  }
  const q = smooth(clamp((p - STAGGER * seed) / (1 - STAGGER)));
  const far = clamp(ahead / BAND);
  const beyond = grain.ahead ? grain.x : 0;
  const loose =
    ahead < 0
      ? 0
      : (far ** 0.8 * SCATTER * distance + 2) *
        (1 + 0.5 * motion.kick) *
        (1 - 0.6 * p);
  const wobble = drift * far * (1 - q);
  const arc = Math.sin(Math.PI * q) * BURST * distance;
  const looseX =
    x +
    Math.cos(angle) * loose * 0.7 +
    Math.sin(time * (0.5 + seed) + angle * 3) * wobble;
  const looseY =
    Y(grain.t, grain.contour) -
    beyond * 46 * (1 - p) +
    Math.sin(angle) * loose * 0.62 +
    Math.cos(time * (0.4 + seed) + angle * 5) * wobble;
  const gx = mix(looseX, home.x, q) + Math.cos(angle) * arc;
  const gy = mix(looseY, home.y, q) + Math.sin(angle) * arc * 0.55;
  if (gy > base + 2) {
    return;
  }
  const glow =
    ahead < 0
      ? 0.75 * clamp(p * 5)
      : (0.3 + 0.65 * (1 - far) * seed + 0.3 * seed) * (1 - 0.8 * beyond);
  const lit =
    (ahead >= 0 && far < 0.5 && seed > far * 1.6) || (q > 0 && seed < 0.3);
  const r = size * (0.6 + seed * 0.8);
  ctx.globalAlpha = clamp(glow * (1 - q ** 5));
  ctx.fillStyle = lit ? accent : ink;
  ctx.fillRect(gx - r / 2, gy - r / 2, r, r);
}

/** Nodes on the line travel to their dots on the ruler. */
function drawPosts(scene: Scene) {
  const reading = new Set(scene.reading.map((post) => post.slug));
  for (const [i, { post }] of scene.timeline.dots.entries()) {
    const active =
      scene.p > 0.5 && (reading.has(post.slug) || post === scene.hovered);
    drawPost(scene, post, i, active);
  }
}

function drawPost(
  scene: Scene,
  post: ChangelogPost,
  i: number,
  active: boolean
) {
  const { ctx, p, line, matches } = scene;
  const home = scene.homes[i];
  if (!home) {
    return;
  }
  const drawn = i <= scene.position ? 1 : 0;
  const found = matches?.has(post.slug) ?? false;
  const near = scene.lens(home.x);
  const onRuler = active ? 1 : 0.42 + 0.3 * near;
  const alpha = mix(drawn * 0.95, onRuler, p) * (matches && !found ? 0.22 : 1);
  if (alpha < 0.02) {
    return;
  }
  const q = smooth(clamp((p - (0.2 * ((i * 7) % 11)) / 11) / 0.8));
  const radius = post === scene.hovered ? 4 : 2.3 + 0.7 * near;
  ctx.beginPath();
  ctx.arc(
    mix(scene.X(i), home.x, q),
    mix(scene.Y(i), home.y, q),
    mix(2.6, radius, p),
    0,
    7
  );
  if (line) {
    ctx.globalAlpha = drawn * line;
    ctx.fillStyle = scene.bg;
    ctx.fill();
  }
  ctx.globalAlpha = alpha;
  if (active || found) {
    ctx.fillStyle = scene.accent;
    ctx.fill();
  } else {
    ctx.strokeStyle = scene.ink;
    ctx.stroke();
  }
}

/** The cursor opens into a bracket around the posts on screen. */
function drawCursor(scene: Scene) {
  const { ctx, h, p, line, base, roof, cursor, position, motion, eased } =
    scene;
  ctx.strokeStyle = scene.accent;
  ctx.fillStyle = scene.accent;
  if (line) {
    const y = scene.Y(position);
    ctx.globalAlpha = 0.6 * line;
    ctx.beginPath();
    segment(ctx, cursor, roof - 30, cursor, y - 9);
    segment(ctx, cursor, y + 9, cursor, base + 16);
    ctx.stroke();
    ctx.globalAlpha = line;
    ctx.beginPath();
    ctx.arc(cursor, y, 3.4, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 0.7 * line;
    ctx.beginPath();
    ctx.arc(cursor, y, 8.5, 0, 7);
    ctx.stroke();
  }
  if (p && scene.bracketed) {
    const from = mix(cursor, motion.from, eased);
    const to = mix(cursor, motion.to, eased);
    ctx.globalAlpha = p;
    ctx.beginPath();
    ctx.moveTo(from, base - 2);
    ctx.lineTo(from, base + 3);
    ctx.lineTo(to, base + 3);
    ctx.lineTo(to, base - 2);
    ctx.stroke();
  }
  if (scene.hovered) {
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    segment(ctx, scene.focus, h - RULER_HEIGHT, scene.focus, base);
    ctx.stroke();
  }
}

export function drawScrubber(
  frame: Frame,
  motion: ScrubberMotion,
  view: ScrubberView
) {
  const scene = buildScene(frame, motion, view);
  const { ctx, ink, p, reduced } = scene;
  const mono = getComputedStyle(document.body).getPropertyValue(
    "--font-geist-mono"
  );
  ctx.font = `11px ${mono || "monospace"}`;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  drawScales(scene);
  drawLine(scene);
  drawDust(scene);
  drawPosts(scene);
  drawCursor(scene);
  return {
    /** Dust keeps drifting until the ruler has taken over. */
    more: !scene.settled || (!reduced && p < 1),
    cursor: scene.cursor,
    focus: scene.focus,
    p,
  };
}
