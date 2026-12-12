# Shader reveal lab — notes

Checkpoint: 2026-12-11. Lab at `/lab/shader-reveal`, branch `feat/lab-shader-reveal`.

## What exists

- `chart-shader-reveal.tsx` — `<ChartShaderReveal />` for area/line. "Sweep" driver:
  replays the chart's own clip-reveal tween (`clipRevealTransition`), so the light
  sits on the clip edge. Shape from series data, or `shape="dom"` for dither.
- `shader-reveal.tsx` — `<ShaderReveal />` for any SVG chart (bar, pie, donut,
  radar). "Heat" driver: diffs the live SVG mask frame to frame and lights what
  just appeared, so it follows each chart's own reveal pattern.
- `shader-reveal-gl.ts` — one WebGL2 shader: mask (R edge, G glow, B fill) +
  `revealAt()` (front / trail) + effects: aurora, strings, electric, glitch,
  matrix, smoke, particles. Halftone screen on top.
- `effect-params.ts` — per-effect settings (`fx` prop → `uFx[6]`).
- `dom-mask.ts` / `series-mask.ts` — the two shape sources.

## Next direction (built, uncommitted — see "Hover + capture" below): canvasui.dev-style capture + interaction

canvasui.dev (David Haz, reactbits) wraps real DOM in a `<canvas>`, paints it
with the html-in-canvas API (`drawElementImage()`, Chrome 157+), uploads that as
a texture and lets the shader move the real pixels. Effects react to the
pointer, not just to a timed reveal.

Ideas to bring here:

- **Hover-reactive effects** — feed the pointer position (and the chart's
  hover state: crosshair x, hovered bar/slice) as uniforms. Glitch tears and
  RGB-splits around the hover area; strings fray near the cursor; electric arcs
  to the hovered point; particles shed from the hovered mark.
- **Capture mode** — on Chrome 157+, draw the real chart into the shader so
  effects distort the chart's own pixels (gradients, dither, labels), not just
  add light. Fall back to today's mask elsewhere (Firefox, Safari, Android).
- **Their engine shape** — plain-TS engine per effect + thin framework wrapper;
  pause when offscreen (IntersectionObserver) / tab hidden; stop the loop when
  settled; DPR cap 2; reduced motion → pass-through.

Licence: canvas-ui is MIT + Commons Clause, and its FAQ forbids redistributing
the components "alone, in a bundle, or as a port". bklit-ui is a library, so
learn the approach and write our own; do not copy their source. (Same for the
swipe-to-send zip, whose licence forbids any reuse in a component library.)

## Hover + capture (built after the checkpoint)

- **Hover** (all browsers): `surface.ts` `usePointerPresence` tracks the pointer
  on the chart host and eases a 0–1 presence. The shader treats the pointer as a
  second, local reveal (`uHover`, `uHoverRadius` in `revealAt`), so every effect
  wakes in a pool round the cursor, on the marks only. The loop runs only while
  revealing or while presence > 0. Props: `hover`, `hoverRadius`.
- **Capture** (Chrome with html-in-canvas): wrap the chart in `<ShaderStage>`.
  The stage lays the chart out as a `drawable` child of
  `<canvas content="drawable">`, and on `paint` it draws it with
  `drawElementImage`, hands it to the attached plugins (`attach({ onScene })`),
  then clears itself. The plugin's GL canvas moves to cover the whole stage
  (+ bleed), uploads the scene and draws chart + light in that same paint
  (`sceneComposite` bends it per effect, scaled by `distort`). It never clears
  on stop, because that canvas *is* the chart. Props: `capture`, `distort`.
- Geometry: `placeInCanvas` gives plotX/Y and `maskRect` in canvas space, so
  the same uniforms work whether the canvas covers the plot or the stage.
- Known: when the stage turns on after mount, the chart remounts once (its
  reveal restarts).
- Hover on cartesian charts follows the data, not the cursor: the anchor is
  the hovered point from the chart's hover store (`tooltipData.x` + the
  nearest series' `yPositions`), gliding like the hover dot.
- Keep rects: `[data-slot="tooltip-panel"]`, `[data-slot="date-pill"]` and
  `[data-shader-keep]` are neither lit nor bent (`uKeep`, max 4).
- Idea (not built): give the tooltip panel its own small shader surface
  (e.g. a glass/refraction or edge-light look) instead of just excluding it.
