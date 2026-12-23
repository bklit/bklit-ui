# Particle reveal: how it works

`<ParticleReveal>` wraps one chart. The look is `<ParticleLine>`'s "assemble":
soft round particles swirl in, land just as the mark's own front sweeps past,
sparkle there for `life` ms and fade. A hot trail behind the front is there too
(`trail`), but off by default: it hazes over filled marks. Keep the two in step: `shaders.ts` mirrors the `u_mode < 0.5` branch of
`PARTICLE_VS` in `particle-line.tsx`, and shared knobs keep the same defaults.

**The chart's own entry is never replaced.** A mark calls `useParticleMark()`
and adds the returned lead (`leadIn`, 0 without the wrapper) to its own delay.
A particle at (x, y) lands at `leadIn + delay + clock.timeAt(progressAt(x, y))`,
exactly when the solid front gets there, whatever the easing or spring. No
canvas → SVG hand-off, so gradients, patterns and hover are always the real SVG.

| File | Job |
|---|---|
| `context.ts` | `useParticleMark` + the spec a mark supplies. The only file charts import (with `geometry.ts`); no WebGL. |
| `particle-reveal.tsx` | The wrapper: merges props over presets, owns the layer. |
| `engine.ts` | One WebGL2 context + one rAF loop for the page, atlas-packed. Builds under a per-frame time budget, skips offscreen charts, drops resolution on slow frames, releases the context when idle. |
| `build.ts` | Mark specs → one vertex buffer: random spots inside each path, plus the trail's spots. The trail's px length becomes a cooling time from how fast the front passes each spot. |
| `shaders.ts` | Stateless particles: position is a pure function of time. |
| `enter-clock.ts` | Any Motion tween / spring → "when is progress p reached". |
| `presets/<chart>.ts` | Defaults per chart. The lab's "Save as default" rewrites these. |

Rules for integrations: `frame` must be an element the entry animation does not
transform; keep `bounds` tight; without `<ParticleReveal>` the chart must
render and time exactly as before.
