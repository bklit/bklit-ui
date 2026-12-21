"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { join, pen, sway } from "@/components/design/plotter/pen";
import {
  bindPrecisionCanvas,
  type Frame,
  turn,
} from "@/components/design/precision-geometry";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Actions } from "./actions";
import { Numerals } from "./numerals";

const cx = 300;
const cy = 220;
const orbit = 196;
const breach = 184;
const gap = 24;

type Mode = "idle" | "play" | "paused" | "over";

interface Outlier {
  alive: boolean;
  ring: number;
  slot: number;
}
interface Burst {
  age: number;
  x: number;
  y: number;
}
interface Game {
  angle: number;
  bolts: { a: number; r: number }[];
  bursts: Burst[];
  clock: number;
  cooldown: number;
  dir: number;
  enemies: Outlier[];
  flip: number;
  held: { left: boolean; right: boolean; fire: boolean };
  hurt: number;
  lives: number;
  marks: { x: number; y: number }[];
  mode: Mode;
  next: number;
  radius: number;
  score: number;
  shots: { a: number; r: number }[];
  spin: number;
  volley: number;
  wave: number;
  waveAge: number;
}

interface Hud {
  lives: number;
  mode: Mode;
  score: number;
  wave: number;
}

function polar(angle: number, radius: number) {
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

function slots(ring: number) {
  return 8 + ring * 2;
}

function formation(): Outlier[] {
  const enemies: Outlier[] = [];
  for (let ring = 0; ring < 3; ring++) {
    for (let slot = 0; slot < slots(ring); slot++) {
      enemies.push({ alive: true, ring, slot });
    }
  }
  return enemies;
}

function fresh(mode: Mode): Game {
  return {
    angle: -turn / 4,
    bolts: [],
    bursts: [],
    clock: 0,
    cooldown: 0,
    dir: 1,
    enemies: formation(),
    flip: 4,
    held: { left: false, right: false, fire: false },
    hurt: 0,
    lives: 3,
    marks: [],
    mode,
    next: 0,
    radius: 28,
    score: 0,
    shots: [],
    spin: 0,
    volley: 2,
    wave: 1,
    waveAge: 0,
  };
}

function place(game: Game, e: Outlier) {
  const count = slots(e.ring);
  const angle = game.spin * (e.ring % 2 ? -1 : 1) + (e.slot * turn) / count;
  return { angle, radius: game.radius + e.ring * gap };
}

function arc(a: number, b: number) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

function step(game: Game, dt: number) {
  game.clock += dt;
  game.waveAge += dt;
  for (const b of game.bursts) {
    b.age += dt;
  }
  game.bursts = game.bursts.filter((b) => b.age < 0.5);
  game.flip -= dt;
  if (game.flip < 0) {
    game.dir *= -1;
    game.flip = 3 + 2 * Math.random();
  }
  const alive = game.enemies.filter((e) => e.alive);
  const thinned = 1 - alive.length / game.enemies.length;
  game.spin += game.dir * dt * (0.16 + 0.04 * game.wave + 0.3 * thinned);

  if (game.mode !== "play") {
    game.angle = -turn / 4 + 0.9 * (sway(game.clock * 0.7) - 0.5);
    return;
  }

  const { held } = game;
  game.angle += (Number(held.right) - Number(held.left)) * 2.6 * dt;
  game.cooldown -= dt;
  game.hurt -= dt;
  if (held.fire && game.cooldown <= 0 && game.shots.length < 2) {
    game.shots.push({ a: game.angle, r: orbit - 8 });
    game.cooldown = 0.22;
  }

  // The series spread outward faster as they thin out and the waves climb.
  game.radius += dt * (4 + 1.5 * game.wave) * (1 + 2 * thinned);

  shoot(game, alive, dt);
  volley(game, alive, dt);
  settle(game, alive);
}

function shoot(game: Game, alive: Outlier[], dt: number) {
  for (const shot of game.shots) {
    shot.r -= 420 * dt;
    const p = polar(shot.a, shot.r);
    const target = alive.find((e) => {
      const at = place(game, e);
      const q = polar(at.angle, at.radius);
      return e.alive && Math.hypot(p.x - q.x, p.y - q.y) < 11;
    });
    if (target) {
      const at = place(game, target);
      const q = polar(at.angle, at.radius);
      target.alive = false;
      shot.r = -1;
      game.score += 30 - target.ring * 10;
      game.bursts.push({ age: 0, ...q });
      game.marks.push(q);
    }
  }
  game.shots = game.shots.filter((s) => s.r > 14);
}

function volley(game: Game, alive: Outlier[], dt: number) {
  game.next -= dt;
  if (game.next < 0 && alive.length) {
    for (let i = 0; i < game.volley; i++) {
      const from = alive[Math.floor(Math.random() * alive.length)];
      if (from) {
        const at = place(game, from);
        game.bolts.push({ a: at.angle, r: at.radius });
      }
    }
    game.next = Math.max(0.5, 1.6 - 0.15 * game.wave) * (0.7 + Math.random());
  }
  for (const bolt of game.bolts) {
    bolt.r += (120 + 12 * game.wave) * dt;
    if (
      game.hurt <= 0 &&
      Math.abs(bolt.r - orbit) < 8 &&
      arc(bolt.a, game.angle) * orbit < 10
    ) {
      bolt.r = 999;
      hit(game);
    }
  }
  game.bolts = game.bolts.filter((b) => b.r < 214);
}

function settle(game: Game, alive: Outlier[]) {
  const outer = Math.max(
    ...alive.filter((e) => e.alive).map((e) => place(game, e).radius),
    0
  );
  if (outer > breach) {
    hit(game);
    game.radius = 28;
    game.bolts = [];
  }
  if (!game.enemies.some((e) => e.alive)) {
    game.wave += 1;
    game.volley = Math.min(4, 1 + Math.ceil(game.wave / 2));
    game.enemies = formation();
    game.radius = 28;
    game.waveAge = 0;
    game.marks = [];
    game.bolts = [];
    game.next = 1.5;
  }
}

function hit(game: Game) {
  game.lives -= 1;
  game.hurt = 1.6;
  game.bursts.push({ age: 0, ...polar(game.angle, orbit) });
  if (game.lives <= 0) {
    game.mode = "over";
    game.shots = [];
    game.bolts = [];
  }
}

function marker(ring: number, x: number, y: number, size: number) {
  const path = new Path2D();
  if (ring === 0) {
    path.arc(x, y, size, 0, turn);
  } else if (ring === 1) {
    path.rect(x - size, y - size, size * 2, size * 2);
  } else {
    path.moveTo(x, y - size * 1.2);
    path.lineTo(x + size * 1.1, y + size * 0.8);
    path.lineTo(x - size * 1.1, y + size * 0.8);
    path.closePath();
  }
  return path;
}

function drawSeries(game: Game, frame: Frame) {
  const { ink } = frame;
  const { stroke } = pen(frame);
  // Each ring is a radar series: the survivors stay joined as a polygon.
  for (let ring = 0; ring < 3; ring++) {
    const series = game.enemies.filter((e) => e.ring === ring && e.alive);
    if (!series.length) {
      continue;
    }
    const points = series.map((e) => {
      const at = place(game, e);
      return polar(at.angle, at.radius);
    });
    const outline = join(...points);
    if (points.length > 2) {
      outline.closePath();
    }
    stroke(outline, 0.22 + ring * 0.08);
    for (const [i, e] of series.entries()) {
      const p = points[i];
      const grow = Math.min(
        1,
        Math.max(0, (game.waveAge - 0.04 * (e.slot + ring * 4)) / 0.3)
      );
      if (p && grow > 0) {
        stroke(marker(ring, p.x, p.y, 4.5 * grow), 0.9, ink, 1.4);
      }
    }
  }
}

function draw(game: Game, frame: Frame) {
  const { ctx, accent, ink } = frame;
  const { stroke, dot, ruler } = pen(frame);

  ruler(120, (t, length) => polar(turn * t, 204 + length * 0.4));
  for (const radius of [52, 120, breach]) {
    const ring = new Path2D();
    ring.arc(cx, cy, radius, 0, turn);
    stroke(ring, radius === breach ? 0.3 : 0.14);
  }

  for (const mark of game.marks) {
    const x = new Path2D();
    x.moveTo(mark.x - 3, mark.y - 3);
    x.lineTo(mark.x + 3, mark.y + 3);
    x.moveTo(mark.x + 3, mark.y - 3);
    x.lineTo(mark.x - 3, mark.y + 3);
    stroke(x, 0.28);
  }

  drawSeries(game, frame);

  ctx.setLineDash([2, 4]);
  for (const bolt of game.bolts) {
    stroke(join(polar(bolt.a, bolt.r - 10), polar(bolt.a, bolt.r)), 0.9);
  }
  ctx.setLineDash([3, 6]);
  if (game.mode !== "over") {
    stroke(
      join(polar(game.angle, 20), polar(game.angle, orbit - 10)),
      0.25,
      accent
    );
  }
  ctx.setLineDash([]);

  for (const shot of game.shots) {
    stroke(
      join(polar(shot.a, shot.r), polar(shot.a, shot.r + 12)),
      1,
      accent,
      2
    );
  }
  for (const b of game.bursts) {
    const t = b.age / 0.5;
    const ring = new Path2D();
    ring.arc(b.x, b.y, 4 + 16 * t, 0, turn);
    stroke(ring, 1 - t, accent, 1.5);
  }

  const blink = game.hurt > 0 && Math.floor(game.hurt * 10) % 2 === 0;
  if (game.mode !== "over" && !blink) {
    const tip = polar(game.angle, orbit - 9);
    const left = polar(game.angle - 0.045, orbit + 2);
    const right = polar(game.angle + 0.045, orbit + 2);
    stroke(join(left, tip, right), 1, accent, 1.6);
    dot(polar(game.angle, orbit), 4.5);
  }
  dot({ x: cx, y: cy }, 2.5, ink, 0.6);
}

function snapshot(game: Game): Hud {
  return {
    lives: game.lives,
    mode: game.mode,
    score: game.score,
    wave: game.wave,
  };
}

const keymap: Record<string, "left" | "right" | "fire"> = {
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
  " ": "fire",
  ArrowUp: "fire",
  w: "fire",
  W: "fire",
};

/** Applies a key to the game; returns true when it should start a new run. */
function press(game: Game, key: string, repeat: boolean) {
  const action = keymap[key];
  if (key === "Escape" || key === "p" || key === "P") {
    togglePause(game);
  } else if (game.mode === "play" && action) {
    game.held[action] = true;
  } else if (game.mode === "paused") {
    togglePause(game);
  } else if (game.mode !== "play" && !repeat) {
    return true;
  }
  return false;
}

function togglePause(game: Game) {
  if (game.mode === "play") {
    game.mode = "paused";
  } else if (game.mode === "paused") {
    game.mode = "play";
  }
}

export function NotFoundArcade() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>(fresh("idle"));
  const [hud, setHud] = useState<Hud>(() => snapshot(game.current));
  const [best, setBest] = useState(0);

  useEffect(() => {
    const element = canvas.current;
    if (!element) {
      return;
    }
    const render = bindPrecisionCanvas(element, (frame) =>
      draw(game.current, frame)
    );
    if (!render) {
      return;
    }
    let frame = 0;
    let previous = 0;
    let shown = "";
    const tick = (now: number) => {
      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
      previous = now;
      if (game.current.mode !== "paused") {
        step(game.current, dt);
      }
      render(0);
      const next = snapshot(game.current);
      const key = JSON.stringify(next);
      if (key !== shown) {
        shown = key;
        setHud(next);
        setBest((b) => Math.max(b, next.score));
      }
      frame = requestAnimationFrame(tick);
    };
    const hide = () => {
      if (document.hidden && game.current.mode === "play") {
        game.current.mode = "paused";
      }
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  function start() {
    game.current = fresh("play");
    game.current.next = 1.5;
    (document.activeElement as HTMLElement | null)?.blur();
  }

  // The game owns its keys for the whole page: capture them before the page
  // scrolls, a focused button clicks, or the lab picker switches variants.
  useEffect(() => {
    const release = () => {
      game.current.held = { left: false, right: false, fire: false };
    };
    const typing = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.closest("input, textarea, select, [role=dialog]"));
    const onKeyDown = (event: KeyboardEvent) => {
      const owned =
        keymap[event.key] || ["Enter", "Escape", "p", "P"].includes(event.key);
      const shortcut = event.metaKey || event.ctrlKey || event.altKey;
      // Outside a run, Enter and Space keep activating a focused link or button.
      const activates =
        (event.key === "Enter" || event.key === " ") &&
        game.current.mode !== "play" &&
        event.target instanceof Element &&
        event.target.closest("a, button, summary, [role=button]");
      if (!owned || shortcut || activates || typing(event.target)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (press(game.current, event.key, event.repeat)) {
        start();
        const action = keymap[event.key];
        if (action && action !== "fire") {
          game.current.held[action] = true;
        }
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const action = keymap[event.key];
      if (action) {
        game.current.held[action] = false;
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("keyup", onKeyUp, { capture: true });
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("keyup", onKeyUp, { capture: true });
      window.removeEventListener("blur", release);
    };
  }, []);

  function hold(action: "left" | "right" | "fire", down: boolean) {
    return (event: PointerEvent) => {
      event.preventDefault();
      if (down && game.current.mode !== "play") {
        start();
      }
      game.current.held[action] = down;
    };
  }

  const pad = (action: "left" | "right" | "fire", label: string) => (
    <Button
      aria-label={action}
      className="h-12 flex-1 touch-none select-none"
      onPointerCancel={hold(action, false)}
      onPointerDown={hold(action, true)}
      onPointerLeave={hold(action, false)}
      onPointerUp={hold(action, false)}
      variant="outline"
    >
      {label}
    </Button>
  );

  return (
    <main className="mx-auto grid min-h-[calc(100svh-var(--site-header-height))] w-full max-w-5xl flex-1 content-center items-center gap-6 px-4 pt-8 pb-24 lg:grid-cols-[2fr_3fr] lg:gap-12 lg:px-6">
      <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
        <h1 className="font-bold font-heading leading-none">
          <span className="sr-only">404</span>
          <Numerals className="mx-auto w-[min(100%,20rem)] lg:mx-0 lg:-ml-3 lg:w-[22rem]" />
          <span className="mt-2 block text-3xl text-foreground/65 lg:text-5xl">
            Off the charts
          </span>
        </h1>
        <p className="max-w-sm text-pretty text-muted-foreground sm:text-lg">
          We couldn’t find a page at this address. While you’re here, keep the
          outliers inside the dial.
        </p>
        <Actions />
        <dl className="pointer-fine:grid hidden grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-muted-foreground text-sm">
          <dt>
            <KbdGroup>
              <Kbd aria-label="Left arrow">←</Kbd>
              <Kbd aria-label="Right arrow">→</Kbd>
            </KbdGroup>
          </dt>
          <dd>Orbit the dial</dd>
          <dt>
            <Kbd>Space</Kbd>
          </dt>
          <dd>Fire inward</dd>
          <dt>
            <Kbd>P</Kbd>
          </dt>
          <dd>Pause</dd>
        </dl>
      </div>

      <div className="mx-auto flex w-full min-w-0 max-w-[35rem] flex-col gap-3">
        <div className="relative">
          <canvas
            aria-hidden
            className="block aspect-[600/440] w-full bg-sidebar"
            height={440}
            ref={canvas}
            width={600}
          />
          <div className="pointer-events-none absolute inset-x-3 top-2 flex justify-between font-mono text-muted-foreground text-xs tabular-nums">
            <span>
              Reading{" "}
              <span className="text-foreground">
                {String(hud.score).padStart(4, "0")}
              </span>
            </span>
            <span>
              Wave <span className="text-foreground">{hud.wave}</span>
              <span className="ml-3 tracking-widest">
                {"●".repeat(Math.max(0, hud.lives))}
                <span className="opacity-30">
                  {"●".repeat(3 - Math.max(0, hud.lives))}
                </span>
              </span>
            </span>
          </div>
          {hud.mode !== "play" && (
            <button
              className="absolute inset-0 flex cursor-pointer flex-col items-center justify-end gap-0.5 pb-3 text-center font-mono text-xs outline-none"
              onClick={() =>
                hud.mode === "paused" ? togglePause(game.current) : start()
              }
              type="button"
            >
              <span className="text-foreground">
                {hud.mode === "idle" && (
                  <>
                    <span className="pointer-coarse:hidden">
                      Press Enter to plot
                    </span>
                    <span className="pointer-coarse:inline hidden">
                      Tap Fire to plot
                    </span>
                  </>
                )}
                {hud.mode === "paused" && "Paused"}
                {hud.mode === "over" &&
                  `Final reading ${String(hud.score).padStart(4, "0")}`}
              </span>
              <span className="text-muted-foreground">
                {hud.mode === "paused" && "Enter or click to resume"}
                {hud.mode === "over" &&
                  `Best ${String(best).padStart(4, "0")} · Enter to retry`}
                {hud.mode === "idle" && (
                  <span className="pointer-coarse:hidden">
                    or click the dial
                  </span>
                )}
              </span>
            </button>
          )}
        </div>
        <div className="flex pointer-fine:hidden gap-2">
          {pad("left", "◀")}
          {pad("fire", "Fire")}
          {pad("right", "▶")}
        </div>
      </div>
    </main>
  );
}
