# Shader reveal lab — notes

Checkpoint: 2026-12-11. Lab at `/lab/shader-reveal`, branch `feat/lab-shader-reveal`.

## Where the code lives (since 2026-12-12)

The library moved to `packages/ui/src/charts/shader-reveal/` and is exported
from `@bklitui/ui/charts` (`ChartShaderReveal`, `ShaderReveal`, `ShaderStage`,
props / effect / palette types). Registry item: `shader-reveal`. This folder
keeps only the lab (`page.tsx`, `shader-reveal-lab-client.tsx`) and these notes.

Public effects: aurora, strings, electric, glitch, matrix. `smoke` and
`particles` are experimental: their GLSL and helpers stay in the package
(`effects.ts` → `EXPERIMENTAL_SHADER_REVEAL_EFFECTS`,
`effect-params.ts` → `EXPERIMENTAL_EFFECT_PARAMS`), but the public components
type `effect` as the five public names. The lab imports the wide components
from `@bklitui/ui/charts/shader-reveal/unstable` (not re-exported from the
charts index, not in the registry). To ship one later, move its name from
`EXPERIMENTAL_SHADER_REVEAL_EFFECTS` to `SHADER_REVEAL_EFFECTS` and its params
into `SHADER_REVEAL_EFFECT_PARAMS` (keep `SHADER_EFFECT_ORDER` = GLSL order).

## What exists

Paths below are relative to `packages/ui/src/charts/shader-reveal/`.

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
- `effects.ts` — effect names (public vs experimental) and shader order.
- `light.ts` — shared light props, defaults, palettes, `mode` policy.
- `shader-stage.tsx` — `<ShaderStage>` (capture). `surface.ts` — pointer,
  hover anchors, keep rects, exclude mask. `particles-life.ts` — particles'
  resting loop. `surface-canvas.tsx` — the absolutely placed GL canvas.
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
- Hover emits only from the focus: up to 8 anchors (`uHoverBox[8]` +
  `uHoverTag[8]` = [id, mode]). Area/line (mode 1): where the crosshair
  meets each series' line, gated by the id map (`setIdMap`, which series owns
  each pixel), lighting only that stroke (mask R/G) and falling off along it
  by `hoverRadius`. Bar/pie/radar/ring (mode 2): the hovered marks'
  *outlines* are painted at DPR like a line mask (`paintFocusMask` →
  `setFocus`: R = edge core, G = glow outward over neighbours + a softer
  inner falloff, B = 0) and `shade()` runs the same effect a second time
  with `gFocus` set, so `maskAt()` reads that outline and `revealAt()` is the
  hover (front 0.4 / trail 0.75 — a whole outline at the line's 0.85 anchor
  peak reads as a white band). The mark emits like a line; neighbours catch
  its glow but are never sources. (Earlier: a NEAREST 1x id map, then a
  rim clipped to the mark — stepped, then thin and flat.)
- Keep rects: `[data-slot="tooltip-panel-surface"]`, `[data-slot="date-pill"]`
  and `[data-shader-keep]` are neither lit nor bent (`uKeep` + `uKeepShape`,
  max 4): a rounded-box SDF with the element's own radius and opacity,
  measured on the surface so the entrance scale / size tween is included.
  (It was the outer `tooltip-panel` box + 2px pad with square corners: the
  light was cut in a hard rectangle bigger than the rounded panel, which read
  as a flat dark "shadow".)
- `palette="series"`: a colour map texture (`setColorMap`, mask-aligned) of
  which series / mark owns each pixel; `palette()` builds its stops from it.
- `affect={{ grid, background, crosshair }}` (all false = marks only). Grid
  (`.chart-grid`, `[data-shader-grid]`) and crosshair
  (`[data-slot="tooltip-crosshair"]`, `[data-shader-crosshair]`) are painted
  into an exclude texture at canvas DPR, exact width + dashes: R = coverage
  (held still, not bent), G = coverage × the line's real alpha (incl. the
  crosshair's fade gradient). The light is scaled by (1 − G), i.e. it passes
  behind the line as if the real line sat on top — no hole cut in the glow; `background: false` limits
  capture bending to the marks (`markAt`). `ChartCrosshair` has no slot yet.
- Idea (not built): give the tooltip panel its own small shader surface
  (e.g. a glass/refraction or edge-light look) instead of just excluding it.

## Overlay vs capture (`mode`, default `"auto"`)

Why the bar/pie/radar output looked rasterised (fixed):
- `ShaderReveal` painted its mask (and so the heat buffer) at 1 CSS px per
  texel "because it runs per frame": on a DPR-2 screen every edge was
  upscaled 2×, and the id map was NEAREST-sampled on top — stair-steps.
  Now every texture (mask, heat, colour, id, focus, exclude) is at device
  DPR (cap 2), like the GL canvas.
- In capture mode the refraction pulled the gaps between slices and the
  background into mark edges: black seams/notches. The capture composite now
  never goes darker than the chart (`max(bent, home)`), except glitch.
- Even sharp, capture shows a *raster* of the chart: any bend resamples it.

Policy:
- **overlay**: a transparent GL canvas over the live SVG; the shader only
  adds light (plus-lighter / premultiplied). The chart stays vector-sharp,
  works in every browser, and is all the light-only effects need (aurora,
  strings, electric, matrix, smoke, particles).
- **capture**: html-in-canvas draws the chart into the shader (at DPR) so
  its pixels can move. Only worth it when moving pixels *is* the effect.
- **auto** (default) = capture for glitch with `distort` > 0, else overlay.
  `mode="capture"` opts any effect in (refraction etc.); `capture={false}`
  (legacy) forces overlay. Capture falls back to overlay without
  `drawElementImage`. Wrap in `<ShaderStage>` only when the resolved mode is
  capture — an active stage with no consumer shows a canvas copy of the
  chart, not the live DOM. The lab panel shows the resolved mode.
- Evidence: headless DPR-2 donut render (aurora, hovered slice): focus edge
  has ~650 partial-coverage px (anti-aliased, no steps); 0 lit px outside
  the hovered slice; capture output never below the chart in any channel.
