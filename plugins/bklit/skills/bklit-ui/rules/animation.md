# Animation

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Defaults live in the installed `components/charts/animation.ts`.

## Defaults

- **Duration:** `1100ms` (`DEFAULT_ANIMATION_DURATION_MS`) for cartesian enter reveals.
- **Easing:** `cubic-bezier(0.85, 0, 0.15, 1)` (`DEFAULT_ANIMATION_EASING`) — the global default, not bar-specific.
- **Bars:** same duration and easing, plus an automatic stagger spread over ~40% of the duration (`Bar` `staggerDelay` overrides it; `animationType: "grow" | "fade"`).
- Root props: `animationDuration` (ms), `animationEasing` (CSS easing for the clip reveal), `enterTransition` (motion `Transition`). Series take `animate={false}` to skip their own enter.

Don't hand-tune these per chart unless asked — consistent timing across a dashboard reads better. The user can tune and copy values in Studio (`bklit.com/studio?chart=<item>`).

## Gauge

The track (and ruler) fades in, then the fill sweeps from 0 to `value` on a zero-bounce spring (`{ type: "spring", visualDuration: 0.9, bounce: 0 }`); notches light in order, and the needle, sector, ring and dots ride the same value. A new `value` continues from the current position (velocity kept) — feed live readings straight in, don't remount. `enterTransition` overrides the sweep; `enterStaggerScale` (0.25–2.5) scales the start delay. Reduced motion renders the value instantly. Replay by changing `key`.

## Replay enter animations

Change `revealSignature` (supported by line, area, bar, candlestick, scatter, composed, heatmap, sankey, choropleth roots) or remount with a new `key`. `GlobeChart` has no enter reveal.

```tsx
const [replay, setReplay] = useState(0);

<LineChart data={data} revealSignature={String(replay)}>
  {/* … */}
</LineChart>

<button type="button" onClick={() => setReplay((n) => n + 1)}>Replay</button>
```

## Globe Chart

`GlobeChart` motion is interaction-driven, not an enter reveal:

- **Globe ↔ flat morph** on `view` change: `transition` (default `{ duration: 1400, ease: [0.65, 0, 0.35, 1] }`). `morph="blend"` (default) cross-fades the two projections; `morph="unroll"` flattens the curvature like peeling a ball. `straightenFirst` levels the tilt first and `recentre` slides to 0° longitude so the map lands upright and centred.
- **Fly-to** (`clickToZoom`, `useGlobe().focusFeature` / `focusPoint`, zoom buttons): `zoomTransition` (1100ms in-out cubic); `flyArc` (0.35) pulls the camera out mid-flight between far-apart targets, `0` flies straight.
- **Auto-rotate:** `autoRotate={4}` (degrees/second); pauses on hover, drag and focus.
- **Marker pulse:** `GlobeMarker pulse="onChange"` ripples once each time `value` changes — the "live visitors" look.
- Frames are drawn imperatively (path `d` updates, no React re-render per frame). Subscribe to morph progress with `useGlobeProgress()` only where you need it.

Reduced motion **is** handled here: morphs and flights jump to the end, `autoRotate` is off, and pulses stop.

## Live charts

- `LiveLineChart` runs its own rAF loop: smooth `value` interpolation (`lerpSpeed`, default `0.08`) and a scrolling `window` (seconds).
- `paused` freezes scrolling without unmounting — use it for hidden tabs or debugging.
- Append points and trim (`prev.slice(-500)`); don't rebuild the array or create new objects for unchanged points every tick.

## Reduced motion

Handled **partially**. `useReducedMotion()` is checked by the line, area and composed enter reveal, data-change path tweens, Y-domain tweens, the gauge, sunburst, treemap, heatmap enter, grid shimmer, and the line loading sweep and pulse. The scatter and candlestick enters, `BarChart` grow/stagger, pie/ring/radar enters, tooltip springs, and live scrolling do **not** check it.

When the app must honor `prefers-reduced-motion`, gate it yourself:

```tsx
import { useReducedMotion } from "motion/react";

const reduce = useReducedMotion();

<BarChart data={data} xDataKey="month">
  <Bar dataKey="revenue" animate={!reduce} />
  …
</BarChart>
```

`Line`, `Area`, and `Bar` all take `animate`. (`animationDuration={0}` alone is not enough for bars — the stagger falls back to 1100ms.)

Don't tell the user the charts are fully reduced-motion safe.

## Performance

- Memoize `data` (and `rows` / `content` callbacks) so hover doesn't rebuild arrays.
- Prefer one chart with several series over many stacked charts.
- For dense series, keep the dataset reasonable (hundreds, not tens of thousands, of SVG points); `decimate-time-series.ts` (from `@bklit/chart-utils`) can downsample.
