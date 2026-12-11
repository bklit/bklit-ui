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

## Next direction (not started): canvasui.dev-style capture + interaction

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
