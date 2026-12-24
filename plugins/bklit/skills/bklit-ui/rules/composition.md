# Chart Composition

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Bklit charts are composable: a root chart owns data, scales, and hover state through React context; everything else is a child that reads that context. Import paths below assume the default `@/components/charts/` location — use the alias from `shadcn info`.

## Root + children

### Incorrect

```tsx
// Children outside the root have no chart context
<div className="h-80">
  <Line dataKey="users" />
  <XAxis />
</div>
```

### Correct

```tsx
import { ChartTooltip } from "@/components/charts/tooltip";
import { Grid } from "@/components/charts/grid";
import { Line, LineChart } from "@/components/charts/line-chart";
import { XAxis } from "@/components/charts/x-axis";

<LineChart data={data}>
  <Grid horizontal />
  <Line dataKey="users" />
  <XAxis />
  <ChartTooltip />
</LineChart>
```

## Child order

`Grid` or `Background` → series → axes → overlays (`ReferenceArea`, `ProjectionLine`, `TrendLine`, `ChartMarkers`) → `ChartTooltip`. Grid first so series paint above it. `BarWhisker` and `BarTick` sit next to their `Bar`: before it to draw behind the bar, after it to draw on top.

## Which pieces go with which root

| Root | Series | X axis | Notes |
|---|---|---|---|
| `LineChart` | `Line` | `XAxis` | `YAxis` needs `@bklit/y-axis`. `Line strokeDasharray` dashes the whole line; `connectNulls={false}` leaves gaps at missing values (default joins) |
| `AreaChart` | `Area` | `XAxis` | same as line (`Area connectNulls` too). `stacked` stacks every `Area` in child order (first = bottom; negatives stack down); `stackOffset="expand"` makes a 0–1 percent stack (format with `YAxis formatValue`). Tooltip rows keep each series' own value |
| `BarChart` | `Bar`, `BarLollipop`, `BarSquares`, `BarWhisker`, `BarTick`, `Violin`, `ViolinBox`, `ViolinPoints` | `BarXAxis` / `BarYAxis` | categorical band scale; `xDataKey` is a category key; `BarLollipop` / `BarSquares` are vertical, non-stacked only; `Bar baseKey` (range bars, ignored when stacked) and `Bar colorKey` (per-bar fill); `Bar pattern="url(#id)"` lays a pattern over the solid fill, `insideStrokeWidth` adds an inner edge; waterfall = `waterfallData(rows)` from `@/components/charts/waterfall`; `BarWhisker lowKey highKey` (error bars, box whiskers, `outliersKey` dots) and `BarTick valueKey` (median / target line) paint in child order — before the `Bar` = behind it — and draw nothing when stacked; box plot = `boxPlotData(rows)` from `@/components/charts/box-plot`; violin = `violinData(rows)` from `@/components/charts/violin-data` + `Violin` (takes a `Bar`'s place, not when stacked) + `ViolinTooltip` instead of `ChartTooltip` (its value-axis crosshair is opt-in: `showCrosshair`); `valueDomain={[0, 100]}` on the root fixes the value axis (`"auto"` for either end fits the data) |
| `ComposedChart` | `SeriesBar`, `Line`, `Area` | `XAxis` | `SeriesBar` aligns bars to dates — **not** `Bar` |
| `ScatterChart` | `Scatter` | `XAxis` | colors default to `--chart-1…5` in child order; solid dots + opacity hover dim by default (rings via `strokeWidth`, blur via `inactiveMode="blur"`); `jitter` on the root spreads points that share a date (hover snaps to the nearest point; crosshair off by default); `formatXLabel` formats axis labels |
| `CandlestickChart` | `Candlestick` | `XAxis` | |
| `LiveLineChart` | `LiveLine` | `LiveXAxis`, `LiveYAxis` | never `Line` / `XAxis` |
| `PieChart` | `PieSlice` per item, or one `PieTicks` (tick ring) | — | `PieCenter` for a center stat (`valueDisplay="percent"` for shares) |
| `RingChart` | `Ring` per item | — | `RingCenter` |
| `RadarChart` | `RadarArea` per item | — | `RadarGrid`, `RadarAxis`, `RadarLabels` |
| `RadialChart` | one of `RadialBar`, `RadialRingBar`, `RadialDotBar`, `RadialArea` (all series stacked, from `series`), or `RadialLine` per `dataKey` | `RadialAxis` (clock ticks) | `series={[{ dataKey, label, color }]}` on the root; `ghostDataKey` for a faint comparison (e.g. yesterday); `RadialScrubber`, `RadialCenter`, `RadialLegend`; share `hoveredIndex` / `onHoverChange` with the legend |
| `HeatmapChart` | `HeatmapCells` | `HeatmapXAxis`, `HeatmapYAxis` | wrap in `HeatmapInteractionProvider` + `HeatmapInteractionBoundary`; `HeatmapLegend`, `HeatmapTooltip` |
| `SankeyChart` | `SankeyLink`, `SankeyNode` | — | `SankeyTooltip` |
| `ChoroplethChart` | `ChoroplethFeatureComponent` | — | `ChoroplethGraticule`, `ChoroplethTooltip` |
| `GlobeChart` | `GlobeFeature`, `GlobeMarker` | — | `GlobeSphere` first, `GlobeGraticule`, `GlobeTooltip`, `GlobeViewToggle`, `GlobeZoomControls` — see [Globe Chart](#globe-chart) |
| `SunburstChart` | `SunburstSegment` per arc (`buildArcs`) | — | `SunburstCenter`, `SunburstBreadcrumb`, `SunburstLabels`, `SunburstHint` |
| `TreemapChart` | `TreemapCells` | — | `TreemapBreadcrumb` first, then `TreemapGroups`, `TreemapCells`, `TreemapContours`, `TreemapLabels`, `TreemapTooltip`; `treemapLegendItems(data)` for a `Legend` |
| `Gauge`, `FunnelChart` | standalone | — | configured by props |

Mixing line and bar? Use **one** `ComposedChart`, not two stacked roots.

## Data shapes

- **Line / area / scatter / composed:** array of objects with a `Date` under `xDataKey` (default `"date"`) and numeric fields per `dataKey`.
- **Bar:** array of objects; set `xDataKey` to the category field (`"month"`).
- **Candlestick:** `{ date, open, high, low, close }`.
- **Live line:** `data: { time: unixSeconds, value }[]` **and** `value` (latest value) on the root; `window` is seconds (default 30). Append and trim (`prev.slice(-500)`) instead of rebuilding.
- **Pie:** `{ label, value, color? }[]`. **Ring / legend:** `{ label, value, maxValue?, color }[]`.
- **Radar:** `metrics: { key, label }[]` + `data: { label, color, values: Record<key, number> }[]`.
- **Funnel:** `{ label, value, displayValue? }[]`.
- **Sankey:** `{ nodes: { name, category? }[], links: { source, target, value }[] }` (indices).
- **Choropleth / globe:** a GeoJSON `FeatureCollection` (e.g. `topojson.feature(...)`). Globe markers take `[longitude, latitude]`.
- **Heatmap:** columns `{ bin, bins: { bin, count, date }[] }[]` (one column per week).
- **Sunburst / treemap:** a tree `{ name, value?, children? }` with one root node.

When unsure, read the installed root component's `Props` interface — it is authoritative.

## Sizing

Cartesian roots default to `aspectRatio="2 / 1"`. In cards use `aspectRatio` or a sized parent (`style={{ height: 240 }}` / `className="h-60"`). Pie/ring/radar take `size`; `Gauge` fills its parent when `width`/`height` are omitted.

## Gauge

`Gauge` is one component configured by props — no children except `<defs>` content (`PatternPreset`, gradients) referenced by `url(#id)`. `value` is always **0–100**; map real units yourself (`value={(reading / max) * 100}`) and show the reading in `centerValue` (+ `defaultLabel`, `prefix`/`suffix`, `formatOptions`).

Arc-only dial props (ignored by `orientation="linear"`); each takes `true` for defaults or an options object. Sizes noted as "fraction" are relative to the gauge's smaller side.

| Prop | Shape | Notes |
|---|---|---|
| `arcStyle` | `"notches"` (default) \| `"solid"` \| `"none"` | `arcThickness` (fraction, default `0.035`) for `solid`; `none` drops the track so a sector / ring / dots carry the value |
| `ruler` | `{ position: "inside"\|"outside", ticks: 50, majorEvery: 5, color, majorLength, minorLength, gap, highlightActive: true, labels }` | `labels`: `true`/`"majors"`, `"ends"`, or `{ show, min, max, format, color }` (label domain defaults 0–100) |
| `needle` | `true` (= `"gradient"`) \| `"line"\|"gradient"\|"triangle"\|"polygon"` \| `{ variant, color, width, length: 0.55, pivot, tip }` | `tip`: `"inner"` (default, inside the track), `"outer"` (track edge), `"edge"` (past ring / zone band / outside ruler) |
| `zones` + `zoneDisplay` | `{ from, to, color }[]` on 0–100 · `"band"` (default) \| `"fill"` \| `"both"` | `fill` recolours lit notches / the solid fill inside each zone |
| `sector` | `{ gradient: "conic"\|"radial"\|"none", color, opacity: 0.85, innerRadius }` | `none`/`radial` accept any SVG paint incl. `url(#pattern)`; starts at the center disc edge when `centerDisc` is on |
| `progressRing` | `{ color, trackColor, trackOpacity, width, gap }` | thin value ring outside the track |
| `dots` | `{ rings: 5, spacing, radius, color, dimOpacity, litOpacity, fadeInward }` | concentric dot rings lighting up to the value |
| `glow` | `{ blur: 6, intensity: 0.8 }` | on lit notches, solid arc and progress ring |
| `centerDisc` | `{ radius: 0.19, fill, stroke, strokeOpacity, strokeWidth }` | ringed disc behind the label |

Outer layers (progress ring → zone band → outside ruler) reserve space from the outside in and the track shrinks to fit — don't hand-tune radii. Option types (`GaugeRulerOptions`, `GaugeNeedleOptions`, `GaugeZone`, `GaugeSectorOptions`, …) are exported from the installed `gauge.tsx`.

```tsx
import { Gauge } from "@/components/charts/gauge";

<Gauge
  value={(speed / 260) * 100}
  centerValue={speed}
  defaultLabel="km/h"
  totalNotches={90}
  spacing={35}
  notchLengthPercent={55}
  glow
  zones={[{ from: 78, to: 100, color: "var(--destructive)" }]}
  zoneDisplay="fill"
  ruler={{ position: "outside", ticks: 26, majorEvery: 2, highlightActive: false }}
  needle={{ variant: "triangle", tip: "outer" }}
/>
```

Animation is built in (see [animation.md](./animation.md#gauge)) — don't wrap it in your own tween.

## Globe Chart

`GlobeChart` (`@bklit/globe-chart`, import from `@/components/charts/globe`) draws a GeoJSON `FeatureCollection` on a 3D globe (orthographic) that morphs into a flat world map and back. Layers are children, painted in order; the toggle and zoom buttons are HTML overlays.

```tsx
import {
  GlobeChart,
  GlobeFeature,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
  GlobeViewToggle,
  GlobeZoomControls,
} from "@/components/charts/globe";
import { CHART_SCALE_VARS } from "@/components/charts/chart-scale"; // installed with globe-chart

// visitors(feature) → number | null and bucket(n) → 0–4 are your own helpers

<GlobeChart autoRotate={4} clickToZoom data={countries}>
  <GlobeSphere />
  <GlobeFeature
    getFeatureColor={(f) => CHART_SCALE_VARS[bucket(visitors(f))]}
    getFeaturePattern={(f) => visitors(f) == null}
  />
  {cities.map((c) => (
    <GlobeMarker coordinates={c.coordinates} id={c.id} key={c.id} label={c.name} pulse="onChange" value={c.users} />
  ))}
  <GlobeTooltip getFeatureValue={(f) => visitors(f) ?? undefined} markerValueLabel="Online now" valueLabel="Visitors" />
  <GlobeViewToggle />
  <GlobeZoomControls />
</GlobeChart>
```

| Part | Key props (defaults) |
|---|---|
| `GlobeChart` | `data` (required); `view` / `defaultView` (`"globe"`) / `onViewChange` — `"globe"` \| `"flat"`; `flatProjection` (`"equirectangular"` \| `"naturalEarth"` \| `"equalEarth"` \| `"mercator"`); `morph` (`"blend"` cross-fades projections, `"unroll"` peels the sphere flat); `transition` (`{ duration: 1400, ease }`); `recentre` (true — slide to 0° longitude as it flattens); `straightenFirst` (true — level the tilt before flattening); `rotate` (`[-10, -25]`); `draggable` (true); `autoRotate` (false, or degrees/second — 4 reads calm); `globeSize` (0.9); `globeOffset` (`[0, 0]` — park the resting globe off-centre as a fraction of the frame, e.g. beside overlaid UI; slides to centre as you zoom in); `aspectRatio` (`"16 / 9"`); `clickToZoom` (false); `focusMaxZoom` (6); `markerZoom` (4); `focusPadding` (0.2); `zoomTransition` (`{ duration: 1100 }`); `flyArc` (0.35); `zoomEnabled` (false — Ctrl/⌘ + wheel and pinch, cooperative); `zoomMin` (1) / `zoomMax` (8); `ariaLabel` (`"World map"`) |
| `GlobeSphere` | ocean disc / flat frame: `fill` (`var(--muted)`), `fillOpacity` (0.5), `stroke` (none), `strokeWidth` |
| `GlobeGraticule` | `step` (`[10, 10]` degrees), `stroke` (`var(--chart-grid)`), `strokeWidth` (0.5), `hideOnFocus` (true) |
| `GlobeFeature` | `fill` or `getFeatureColor(feature, i)` (default cycles `--chart-scale-*`); `stroke` (`var(--background)`), `strokeWidth` (0.5), `fadedOpacity` (0.4); `getFeaturePattern(feature, i) => boolean` + `pattern` (`"diagonal"` \| `"diagonalDown"` \| `"parallels"` \| `"meridians"` \| `"grid"` \| `"dots"`), `patternSpacing` (2, degrees; `dots` ≥ 2.5), `patternStrokeWidth` (0.75), `patternColor` (`var(--muted-foreground)`), `patternOpacity` (0.45), `patternRefine` (true) |
| `GlobeMarker` | `coordinates` `[lon, lat]`, `label`, `value?`, `id` (= label), `size` (6 px diameter, constant while zoomed), `color` (`var(--foreground)`), `stroke` (`var(--background)`), `pulse` (`"hover"` \| `"none"` \| `"always"` \| `"onChange"`), `showLabel`, `formatValue` |
| `GlobeTooltip` | `getFeatureName`, `getFeatureValue` (undefined = name only), `valueLabel`, `markerValueLabel`, `formatValue`, `content` / `markerContent` for custom panels |
| `GlobeViewToggle` | `position` (`"top-left"`), `labels` (`{ globe: "Globe", flat: "Map" }`) |
| `GlobeZoomControls` | `position` (`"bottom-right"`), `step` (1.5), `showReset` (true); works in both views |

**`useGlobe()`** (inside `GlobeChart` children only) returns `view`, `setView`, `toggleView`, `zoom`, `zoomIn(f)`, `zoomOut(f)`, `resetZoom()`, `focusFeature(i)`, `focusPoint([lon, lat], key, zoom?)`, `focusedKey`, `isFocused`, `isZoomed` — build custom toggles, zoom buttons or a "fly to city" list. `useGlobeProgress()` re-renders with the morph progress (0 = globe, 1 = flat); `globeFeatureKey(feature, i)` gives the stable key `focusedKey` uses.

- Pattern spacing is in **degrees on the sphere**, so hatching stays glued to its country while the globe spins and unrolls. Use it for "no data", not decoration.
- Touch: drag rotates the globe (vertical swipes still scroll the page); with `zoomEnabled` the chart takes all touch gestures (pinch zoom), so leave it off on scroll-heavy mobile pages and use `GlobeZoomControls`.
- Reduced motion: morphs and flights jump, `autoRotate` stops, markers don't pulse.

## Multi-series

One series child per `dataKey`. Distinguish them with `stroke`/`fill` set to `var(--chart-1)` … `var(--chart-5)` (see [theming.md](./theming.md)). Add a `Legend` (see [overlays.md](./overlays.md)) when there are 2+ series.
