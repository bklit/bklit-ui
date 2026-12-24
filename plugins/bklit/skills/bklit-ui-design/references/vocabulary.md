# Design vocabulary → bklit props

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Phrasebook for turning what people say into exact bklit JSX. Every prop and
default below was read from the bklit source (`packages/ui/src/charts`). If a
phrase is not here, read the installed source before guessing — and if no prop
exists, say so (see "Not supported" at the end).

## Where things live after install

Users install with `npx shadcn@latest add @bklit/<slug>`; files land in the
project's `components/charts/` (resolved from the `components` alias). Import
from the **project alias**, never from `@bklitui/ui/charts` (that package is
private to the bklit monorepo).

| Export(s) | Import from | Registry slug |
|---|---|---|
| `AreaChart`, `Area` | `@/components/charts/area-chart` | `@bklit/area-chart` |
| `PatternArea` | `@/components/charts/pattern-area` | `@bklit/area-chart` |
| `AreaChartLoading` | `@/components/charts/area-chart-loading` | `@bklit/area-chart` |
| `LineChart`, `Line` | `@/components/charts/line-chart` | `@bklit/line-chart` |
| `LineChartLoading` | `@/components/charts/line-chart-loading` | `@bklit/line-chart` |
| `ProjectionLine` | `@/components/charts/projection-line` | `@bklit/line-chart` (also `@bklit/projection-line`) |
| `buildProjectionPath` | `@/components/charts/projection-utils` | `@bklit/line-chart` |
| `LineSeriesTerminalMarker` | `@/components/charts/line-series-terminal-marker` | `@bklit/line-chart` |
| `Band` | `@/components/charts/band` | `@bklit/line-chart` (also `@bklit/band`) |
| `withBollingerBands` | `@/components/charts/bollinger` | `@bklit/line-chart` (also `@bklit/band`) |
| `BarChart` | `@/components/charts/bar-chart` | `@bklit/bar-chart` |
| `Bar` | `@/components/charts/bar` | `@bklit/bar-chart` |
| `BarLollipop` | `@/components/charts/bar-lollipop` | `@bklit/bar-chart` |
| `BarXAxis` / `BarYAxis` | `@/components/charts/bar-x-axis` / `bar-y-axis` | `@bklit/bar-chart` |
| `BarSquares`, `BarColumnTrack` | `@/components/charts/bar-squares` | `@bklit/bar-chart` |
| `BarChartLoading` | `@/components/charts/bar-chart-loading` | `@bklit/bar-chart` |
| `PatternPreset`, `renderPatternPreset`, `PATTERN_PRESETS`, `PATTERN_PRESET_IDS` | `@/components/charts/pattern-preset` | `@bklit/patterns` (also shipped by `@bklit/bar-chart`, `@bklit/background`, `@bklit/radial-chart`) |
| `PatternTile` | `@/components/charts/pattern-tile` | `@bklit/patterns` |
| `BarDepthBack`, `BarDepthFront`, `BarDepthProvider`, `BarPulse` | `@/components/charts/bar-depth` | `@bklit/bar-depth` |
| `ComposedChart` / `SeriesBar` | `@/components/charts/composed-chart` / `series-bar` | `@bklit/composed-chart` |
| `Grid` | `@/components/charts/grid` | `@bklit/grid` |
| `XAxis` / `YAxis` | `@/components/charts/x-axis` / `y-axis` | `@bklit/x-axis` / `@bklit/y-axis` |
| `ChartTooltip` | `@/components/charts/tooltip` | `@bklit/chart-tooltip` |
| `Background` | `@/components/charts/background` | `@bklit/background` |
| `PatternLines`, `PatternCircles`, `PatternWaves`, `PatternHexagons`, `PatternPath`, `Pattern` (**deprecated** — use `PatternPreset` / `PatternTile`) | `@/components/charts/patterns` | `@bklit/patterns` |
| `ReferenceArea` | `@/components/charts/reference-area` | `@bklit/reference-area` |
| `Weekends` / `Deadline` | `@/components/charts/weekends` / `deadline` | `@bklit/weekends` / `@bklit/deadline` |
| `RadialChart`, `RadialBar`, `RadialRingBar`, `RadialDotBar`, `RadialLine`, `RadialArea`, `RadialAxis`, `RadialScrubber`, `RadialCenter`, `RadialLegend` | `@/components/charts/radial-chart` / `radial-bar` / `radial-ring-bar` / `radial-dot-bar` / `radial-line` / `radial-area` / `radial-axis` / `radial-scrubber` / `radial-center` / `radial-legend` | `@bklit/radial-chart` |
| `TrendLine` | `@/components/charts/trend-line` | `@bklit/trend-line` |
| `ChartMarkers` | `@/components/charts/markers` | `@bklit/markers` |
| `Legend`, `LegendItem`, `LegendMarker`, `LegendLabel`, `LegendValue`, `LegendProgress` | `@/components/charts/legend` | `@bklit/legend` |
| `PieChart` / `PieSlice` / `PieCenter` | `@/components/charts/pie-chart` / `pie-slice` / `pie-center` | `@bklit/pie-chart` |
| `RingChart` / `Ring` / `RingCenter` | `@/components/charts/ring-chart` / `ring` / `ring-center` | `@bklit/ring-chart` |
| `HeatmapChart`, `HeatmapCells`, `HeatmapLegend`, `HeatmapTooltip`, `HeatmapXAxis`, `HeatmapYAxis`, `HeatmapChartLoading` | `@/components/charts/heatmap` | `@bklit/heatmap-chart` |
| `GlobeChart`, `GlobeSphere`, `GlobeGraticule`, `GlobeFeature`, `GlobeMarker`, `GlobeTooltip`, `GlobeViewToggle`, `GlobeZoomControls`, `useGlobe`, `useGlobeProgress` | `@/components/charts/globe` | `@bklit/globe-chart` |
| `TreemapChart`, `TreemapCells`, `TreemapGroups`, `TreemapContours`, `TreemapLabels`, `TreemapBreadcrumb`, `TreemapTooltip`, `treemapLegendItems` | `@/components/charts/treemap` | `@bklit/treemap-chart` |
| `CHART_SCALE_VARS`, `chartScaleCssVars` | `@/components/charts/chart-scale` | `@bklit/globe-chart`, `@bklit/choropleth-chart`, `@bklit/heatmap-chart` |
| `chartCssVars`, `useChart`, `useChartStable` | `@/components/charts/chart-context` | `@bklit/chart-context` (pulled in by every chart) |
| `LinearGradient`, `RadialGradient` | `components/charts/gradients.tsx` | `@bklit/gradients`, installed by `@bklit/area-chart`, `@bklit/bar-chart`, `@bklit/line-chart` (pie/ring: `npx shadcn add @bklit/gradients` (for the user to run)) |
| `curveNatural`, `curveMonotoneX`, `curveLinear`, `curveStep`, `curveBasis`, `curveCatmullRom` | `d3-shape` | npm dep of line/area charts |

`@bklit/pie-chart` and `@bklit/ring-chart` do **not** pull in `@bklit/patterns`
— add it when a pie needs `PatternPreset`.

Docs: `bklit.com/docs/components/<slug>` and
`bklit.com/docs/utility/<background|patterns|grid|tooltip|legend|reference-area|projection-line|band>`.
Gallery: `bklit.com/charts/<slug>`. Studio: `bklit.com/studio?chart=<slug>`.

---

## Backgrounds & patterns

`<Background>` fills the plot area with a pattern preset and fades it out.
Defaults (from `background.tsx`): `pattern="diagonal-up"`, `color="var(--chart-grid)"`,
`opacity={1}`, `scale={1}`, `fadeHorizontal` / `fadeVertical` **both true**,
`fadeHorizontalLength` / `fadeVerticalLength` = `10` (% per edge, clamped 0–45).
Presets (`PATTERN_PRESET_IDS`, adapted from Nucleo's free SVG patterns):
`none`; lines `vertical`, `vertical-dense`, `horizontal`, `horizontal-dense`,
`diagonal-up`, `diagonal-up-sparse`, `diagonal-down`, `diagonal-down-sparse`;
grids `grid`; dashed `vertical-dashed`, `horizontal-dashed`,
`horizontal-dashed-dense`, `grid-dashed`, `grid-dotted`; dots `dots`,
`dots-sparse`, `diagonal-dots-up`, `diagonal-dots-up-sparse`,
`diagonal-dots-down`, `diagonal-dots-down-sparse`; circles `circles-dense`,
`circles`, `circles-sparse`; tiles `blocks`, `checkerboard-xs`,
`checkerboard-sm`, `checkerboard`, `checkerboard-lg`, `checkerboard-inset`.
Base names repeat every 6px; `-sparse` doubles and `-dense` halves the spacing.
Legacy ids still resolve: `diagonal` → `diagonal-up`, `cross` → `grid`,
`accent` → `diagonal-up` (in `#e879f9`). Never write the legacy ids in new code.
`radius`, `complement`, `fill`, `dotFill` (and `patternRadius` etc.) are
deprecated no-ops — don't emit them. Works inside Area, Line, Bar, Composed,
Scatter, Candlestick and Profit/Loss charts. Use it **instead of** `<Grid>`.
Docs: `bklit.com/docs/utility/patterns`.

| People say | JSX | Notes |
|---|---|---|
| "diagonal pattern background that fades out on all sides", "hatched backdrop", "striped plot area" | `<Background />` | Diagonal + 4-side fade is the default. `pattern="diagonal-up"` is optional. |
| "fade only left/right", "horizontal fade" | `<Background fadeVertical={false} />` | |
| "fade only top/bottom" | `<Background fadeHorizontal={false} />` | |
| "no fade", "hard edges" | `<Background fadeHorizontal={false} fadeVertical={false} />` | |
| "longer / softer fade", "vignette" | `<Background fadeHorizontalLength={30} fadeVerticalLength={30} />` | Max 45 per edge. |
| "dot grid", "polka dots", "graph paper dots", "stippled" | `<Background pattern="dots" opacity={0.85} />` | Gallery "Dot Grid Background". `dots-sparse` for wider spacing; `diagonal-dots-up` for a staggered stipple. |
| "circles texture", "polka dots (big)" | `<Background pattern="circles" />` | Filled circles; `circles-dense` / `circles-sparse` change spacing. No hollow-ring preset. |
| "graph paper", "lattice", "square grid texture" | `<Background pattern="grid" scale={2} />` | Square grid (6px tile; `scale={2}` reads like graph paper). Dashed / dotted variants: `grid-dashed`, `grid-dotted`. |
| "crosshatch", "cross-hatched" | **No single preset.** | Nearest is `<Background pattern="grid" />`. For a true X hatch, draw both diagonals in a `PatternTile` and use it as a series fill. |
| "checkerboard", "chequered", "pixel tiles" | `<Background pattern="checkerboard-sm" opacity={0.5} />` | `checkerboard-xs` … `checkerboard-lg`, `checkerboard-inset`, `blocks`. Keep it faint. |
| "dashed lines texture" | `<Background pattern="horizontal-dashed" />` | Also `vertical-dashed`, `horizontal-dashed-dense`. |
| "pinstripe", "horizontal lines", "ruled paper" | `<Background pattern="horizontal" />` | `horizontal-dense` for tighter lines. |
| "vertical stripes", "barcode" | `<Background pattern="vertical" />` | `vertical-dense` for tighter lines. |
| "reverse diagonal", "backslash stripes" | `<Background pattern="diagonal-down" />` | `-sparse` doubles the spacing. |
| "denser / finer pattern" | a `-dense` preset or `scale={0.75}` | `scale` scales tile size and stroke. |
| "bigger / chunkier pattern" | `scale={1.5}` or `strokeWidth={2}` | |
| "stronger / more visible background" | `color="var(--chart-foreground-muted)"` | Default `--chart-grid` is deliberately faint. |
| "subtler background" | `opacity={0.6}` | |
| "pattern with tinted tiles" | `tileBackground="var(--muted)"` | Fills each tile behind the strokes. |
| "pink/fuchsia accent stripes" | `pattern="diagonal-up" color="#e879f9"` | Legacy `pattern="accent"` does the same; don't write it. Avoid hardcoded hues in themed apps. |
| "honeycomb", "hexagon background", "hex grid" | **No preset.** | See recipes.md "Honeycomb background (custom)" — a custom `Pattern` tile (hexagon tiles aren't square, so not `PatternTile`). Don't use the deprecated `PatternHexagons`. |
| "wavy", "waves texture", "squiggle" | **No preset.** | Draw a wave path in a `<PatternTile id size>` (paint with `currentColor`) + `fill="url(#id)"` on a series; no fading Background equivalent. |
| "texture on the bars", "hatched bars", "striped bars" | `<PatternPreset id="p" preset="diagonal-up" color="var(--chart-1)" scale={1.5} />` + `<Bar fill="url(#p)" stroke="var(--chart-1)" lineCap={4} />` | Gallery "Bar Chart - Pattern". `stroke` on Bar = tooltip dot color. |
| "hatched over a solid bar", "texture that isn't see-through", "patterned box" | `<PatternPreset id="p" preset="diagonal-up" color="rgba(0,0,0,0.35)" scale={1.5} />` + `<Bar fill="var(--chart-1)" pattern="url(#p)" />` | `pattern` draws over the solid `fill` (like `Candlestick bodyPatternPositive`); `fill="url(#p)"` alone is see-through. |
| "outline inside the bar", "inner border", "keyline" | `<Bar insideStrokeWidth={1} />` (+ `insideStroke`) | Drawn inside the edge, so bars keep their size. Colour defaults to the row's `colorKey`, then `stroke`, then `fill`. |
| "hatched area", "striped fill under the line" | `<PatternPreset id="a" preset="diagonal-up" color="var(--chart-1)" />` + `<PatternArea dataKey="v" fill="url(#a)" />` + `<Area dataKey="v" fillOpacity={0} />` | Gallery "Area Chart - Pattern". `Area fill="url(#a)"` also works (stroke falls back to `--chart-line-primary`, no edge fade). |
| "patterned pie / donut", "accessible print-friendly pie" | `PatternPreset` per slice + `<PieSlice fill="url(#id)" />` | Vary `preset`: `diagonal-up`, `horizontal`, `vertical`, `diagonal-down` (or mix families: `dots`, `checkerboard-sm`). Needs `@bklit/patterns`. |
| "patterned heatmap levels" | `levelStyles={[{ color, fillMode: "pattern", pattern: "diagonal-up", patternColor: "var(--chart-scale-pattern-color)" }, ...]}` | `HeatmapLevelStyle` also has `patternScale`, `patternStrokeWidth`, `patternOpacity`. |
| "patterned funnel" | `<FunnelChart renderPattern={(id, color) => <PatternPreset id={id} preset="diagonal-up" color="rgba(255,255,255,0.35)" tileBackground={color} scale={1.5} />} />` | Pattern on innermost ring only. |

`PatternPreset` props: `id` (required), `preset` (default `"diagonal-up"`),
`color` (default `var(--chart-1)`), `scale` (1), `strokeWidth` (1, line presets,
multiplied by `scale`), `opacity` (1), `tileBackground`.
Function form: `renderPatternPreset("diagonal-up", "my-id", { color: "var(--chart-grid)" })`
returns the same node (same presets as `Background`).
Custom artwork: `<PatternTile id size={12} color>{<path d="…" fill="currentColor" />}</PatternTile>`
(`size` = the artwork's square viewBox, default 48; also `scale`, `opacity`, `background`).
`PatternLines` / `PatternCircles` / `PatternWaves` / `PatternHexagons` are deprecated — never emit them.

## Fades

| People say | JSX | Notes |
|---|---|---|
| "line fades at the edges", "soft ends" | `<Line />` | `fadeEdges` defaults to **true** on `Line`. |
| "line goes all the way to the edge", "no fade" | `<Line fadeEdges={false} />` | Required when `stroke` is a `url(#gradient)` — the fade gradient uses `stroke` as a stop colour. |
| "fade only the left side" | `fadeEdges="left"` | Also `"right"`. |
| "area fades out at the sides" | `<Area fadeEdges />` | Default **false** on `Area`. Ignored for pattern fills. |
| "area fades to nothing at the bottom" | default | `gradientToOpacity={0}` is the default. |
| "keep some colour at the bottom" | `gradientToOpacity={0.05}` | Gallery "Area Chart - Gradient". |
| "gradient only near the top" | `gradientSpan={0.5}` | 0–1; default 1. |
| "grid lines fade at the sides" | `<Grid />` | `fadeHorizontal` default **true**. |
| "vertical grid fades top/bottom" | `<Grid vertical fadeVertical />` | `fadeVertical` default false. |
| "crosshair fades", "solid crosshair" | `<ChartTooltip indicatorFadeEdges="none" />` | `"both"` (default) / `"top"` / `"bottom"` / `"none"`; `indicatorFadeLength` default 10. |
| "reference band fades" | `<ReferenceArea fadeEdges />` | Default true, `fadeEdgesLength` 10. |
| "trend line fades at the ends" | `<TrendLine dataKey="v" fadeEdges />` | Default **false**; `fadeEdgesLength` 15 (% of line length per end). Composes with gradient and dashed strokes. |

## Bar shapes

| People say | JSX | Notes |
|---|---|---|
| "rounded bars", "pill bars", "capsule" | `<Bar lineCap="round" />` | Default is already `"round"`. |
| "square bars", "sharp", "flat ends", "brutalist" | `<Bar lineCap="butt" />` | |
| "slightly rounded", "match my radius" | `<Bar lineCap={4} />` | Number = corner radius in px. See rules/taste.md for the `--radius` mapping. |
| "squircle bars", "rounded square blocks", "pixel/LED/segmented bars", "stacked dots column" | `BarSquares` with `squareRadius={0.5}` | `squareRadius` = fraction of square size: 0 flat, 0.25 default, 0.5 circle. Pair with `BarChart squareSnap={{ squareGap: 3, groupGap: 4 }}`. Recipe: "Squircle ring bars". |
| "segmented with a ghost track", "empty slots", "track behind bars" | `<BarColumnTrack fill="url(#track)" opacity={0.65} squareGap={3} squareRadius={0.5} groupGap={4} />` | Defaults: `fill="var(--chart-grid)"`, `opacity={0.3}`, `squareRadius={0.25}`. Hides while a bar is hovered. |
| "gradient squares", "heat-coloured column" | `<BarSquares useGradient gradientStops={[{ offset: 0, color: "var(--chart-1)" }, …, { offset: 100, color: "var(--chart-5)" }]} />` | `offset` is 0–100. |
| "each bar its own colour", "colour per bar" | `<Bar colorKey="color" />` | Fill from the row's `color` string; rows without one use `fill`. Pair with `ChartTooltip dotColor={(p) => String(p.color)}`. |
| "each column its own colour" (segmented) | `<BarSquares colorKey="color" />` | Datum string at `colorKey` solid-fills that column. |
| "floating bars", "range bars", "low to high bars" | `<Bar baseKey="low" dataKey="high" />` | Bar spans `low` → `high`. Ignored when `stacked`. Tooltip shows `high`; use `ChartTooltip rows` for the range. |
| "waterfall", "bridge chart", "running total bars" | `waterfallData(rows)` + `<Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" />` | Gains `--chart-positive`, losses `--chart-negative`, totals `--chart-line-primary`; `colors` option to override. Docs: `/docs/components/waterfall-chart`. |
| "box plot", "box and whisker", "quartiles", "distribution per category" | `const data = boxPlotData(rows)` (rows hold `values: number[]`) + `<BarWhisker lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" />` + `<Bar baseKey="boxQ1" dataKey="boxQ3" lineCap={4} />` + `<BarTick valueKey="boxMedian" />` | Whisker **before** Bar sits behind the box. `whisker: "minmax"` for full-range whiskers, no outliers. Docs: `/docs/components/box-plot-chart`. |
| "violin plot", "violin chart", "show the shape of the distribution", "two peaks", "raincloud" | `const data = violinData(rows)` (rows hold `values: number[]`) + `<Violin />` + `<ViolinBox />` + `<ViolinTooltip />` in a `BarChart` | Split: `violinData(rows, { valuesKey: ["before", "after"] })` + `side="start"` / `side="end"`. Raincloud: give `Violin`, `ViolinBox` and `ViolinPoints` a `lane` each. Smoother or finer: `adjust`. Read any value on hover: `<ViolinTooltip showCrosshair />` (off by default; only add it when asked). Values that can't go below zero: `bounds`. Fewer than about 20 samples per group: use a box plot. Docs: `/docs/components/violin-chart`. |
| "error bars", "confidence interval on bars", "± margin", "uncertainty whiskers" | `<Bar dataKey="rate" />` + `<BarWhisker lowKey="low" highKey="high" />` | Keys are absolute ends: precompute `value − error` / `value + error`. Defaults: `stroke` `var(--chart-foreground)`, `strokeWidth` 1.5, `capWidth` 0.5 of the bar. Not drawn when `stacked`. |
| "dashed whiskers" | `<BarWhisker strokeDasharray="4 3" />` | Dashes the line, not the caps. |
| "outlier dots", "solid outliers" | `BarWhisker outliersKey="boxOutliers"` (+ `outlierFill="currentColor"` for solid, `outlierRadius`) | Hollow (chart background fill) by default; `currentColor` follows `colorKey`. |
| "median line", "mean line on each bar", "target tick", "target marker per bar" | `<BarTick valueKey="boxMedian" />` (target: `strokeDasharray="3 2" stroke="var(--chart-foreground)"`) | Default stroke is the chart background so it cuts across a filled bar; `width` is a fraction of the bar. One value for the whole chart → `Grid highlightRowValues`. |
| "3D bars", "isometric", "glass blocks", "glassy", "extruded" | `<BarDepthBack dataKey color />` + `<Bar perspective />` + `<BarDepthFront dataKey />` | Back **before** Bar, Front **after**. Recipe: "3D glass bars". |
| "no shadow under 3D bars" | `<BarDepthProvider groundShadow={0}>` around `<BarChart>` | Default 0.26. Provider wraps the chart, not inside it. |
| "3D stacked" | `BarDepthProvider segmentsAccessor={(d) => [{ value, color }, …]}` + `<BarChart stacked>` | Gallery "Bar Chart - 3D Stacked". |
| "pulsing live bar", "heartbeat bar" | `<BarPulse dataKey="v" activeIndex={n} />` after `BarDepthFront` | |
| "lollipop", "stick and dot", "pin bars", "dot on a stem" | `<BarLollipop dataKey="v" />` instead of `<Bar>` | Dashed stem (`stemDasharray="4,4"`), `radius={6}` dot, halo on hover. `stemDasharray="0"` for a solid stem; `colorKey` colours each dot from the row. Vertical, non-stacked only. Pair with `ChartTooltip showCrosshair={false} showDots={false}`. |
| "tiny/zero bars still visible" | `<Bar minBarHeight={4} />` (+ same on `BarDepthProvider`) | Default 0. |
| "no gaps between bars", "histogram" | `<BarChart barGap={0}>` + `<Bar lineCap="butt" />` | `barGap` is a 0–1 band fraction, default 0.2. |
| "thin bars" | `<BarChart barWidth={8}>` | Fixed px width. |
| "horizontal bars" | `<BarChart orientation="horizontal">` + `<BarYAxis />` | `BarSquares` and `BarColumnTrack` render nothing when horizontal or stacked. |
| "stacked bars" | `<BarChart stacked stackGap={2}>` | |
| "gap inside grouped bars" | `<Bar groupGap={4} />` | Default 4. |

## Gradients

| People say | JSX | Notes |
|---|---|---|
| "gradient bars" | `<LinearGradient id="g" from="var(--chart-1)" to="var(--chart-3)" />` + `<Bar fill="url(#g)" stroke="var(--chart-1)" />` | `LinearGradient` from `components/charts/gradients`. |
| "bars that fade to transparent" | `<LinearGradient id="g" from="var(--chart-3)" to="transparent" />` + `<Bar fill="url(#g)" lineCap="butt" />` | Gallery "Bar Chart - No Gap". |
| "soft/glassy area" | `<Area fillOpacity={0.5} gradientToOpacity={0.05} />` | `fillOpacity` default 0.4. |
| "radial gradient pie slices" | `<RadialGradient id="r" from="var(--chart-1)" to="var(--chart-2)" />` + `<PieSlice fill="url(#r)" />` | Gallery uses hex colours — replace with tokens. |
| "gradient trend line" | `<TrendLine dataKey="v" strokeStyle="gradient" gradientStart="var(--chart-1)" gradientEnd="var(--chart-5)" />` | Same defaults as `ProjectionLine`; gradient runs start → end of the fit. |
| "gradient projection line" | `<ProjectionLine strokeStyle="gradient" gradientStart="var(--chart-1)" gradientEnd="var(--chart-5)" />` | Defaults: `gradientStart` = `stroke`, `gradientEnd="var(--chart-5)"`. |
| "preset gradients" (`GradientPinkBlue`, `GradientTealBlue`, …) | named gradients in `components/charts/gradients` | Hardcoded colours — avoid in themed apps. |

## Lines & curves

`Line` defaults: `stroke="var(--chart-line-primary)"`, `strokeWidth={2.5}`,
`curve={curveNatural}`, `fadeEdges` true. `Area` defaults: `curve={curveMonotoneX}`,
`strokeWidth={2}`, `showLine` true.

| People say | JSX |
|---|---|
| "smooth", "curvy", "organic" | default (`curveNatural` on Line) |
| "smooth but never overshoots", "monotone" | `curve={curveMonotoneX}` |
| "straight segments", "sharp", "polyline" | `curve={curveLinear}` |
| "step chart", "staircase" | `curve={curveStep}` |
| "very soft / loose" | `curve={curveBasis}` |
| "tension curve" | `curve={curveCatmullRom.alpha(0.42)}` (Studio's smooth preset) |
| "thin line", "hairline" | `strokeWidth={1.5}` |
| "bold line" | `strokeWidth={3}` |
| "dashed from today", "incomplete period", "dashed tail" | `dashFromIndex={n}` (inclusive) + optional `dashArray="6,4"` (default) |
| "area without the outline", "no stroke" | `<Area showLine={false} />` |
| "line only, no fill" | use `Line` in `LineChart` (or `Area fillOpacity={0}`) |
| "forecast", "projection", "target line" | `ProjectionLine` + `buildProjectionPath` (recipe "Projection") |
| "shaded forecast", "forecast cone", "fill under the projection" | `<ProjectionLine areaFill="gradient" />` (`"solid"` / `"pattern"`; `areaColor`, `areaOpacity`, `areaPattern`, `areaFadeBottom`) |
| "goal line the forecast hits", "when will we reach X" | `<ProjectionLine target={230} />` — dashed goal line, ring at the crossing (`showTargetMarker`); `showGuides` drops dashed verticals; `showEndLabel` prints the end value |
| "glowing line", "neon line" | `<Line glow />` or `glow={{ blur: 8, opacity: 0.6 }}` (defaults blur 6, opacity 0.7, width 2× stroke) |
| "rainbow / gradient line", "colour ramp along the line" | `<Line strokeGradient={["var(--chart-1)", "var(--chart-5)"]} />` (composes with `fadeEdges`; `{ offset, color }` stops for exact placement) |
| "hover highlights just a segment", "brighter segment on hover" | default `showHighlight`; tune with `highlight={{ span: 2, fadeLength: 20, glow: true, dimOpacity: 0.3 }}` |
| "trend line", "line of best fit", "regression" | `<TrendLine dataKey="v" />` after the series — dashed `"6,4"` by default; `strokeStyle="solid"` for a solid fit. Line, area, bar (incl. horizontal), composed. |

## Markers & points

| People say | JSX | Notes |
|---|---|---|
| "dots on every point", "markers", "beads" | `<Line showMarkers />` / `<Area showMarkers />` | `markers={{ radius: 5, ringGap: 2, strokeWidth: 2 }}` — `SeriesPointMarkerStyle`: `fill`, `stroke`, `strokeWidth` (2), `ringGap` (2), `outlineWidth` (0), `outlineColor`, `radius` (5), `fadeOnHover` (true), `inactiveOpacity` (0.5), `inactiveBlur` (2), `enterBlur` (2), `showActiveHighlight` (true). Pair with `fadeEdges={false}` on Line so end points are visible. |
| "scatter rings", "halo dots" | `<Scatter dataKey="v" strokeWidth={2} ringGap={2} />` | Scatter is solid dots by default (`strokeWidth` 0); rings are opt-in. |
| "blur the other dots", "frosted unfocused points" | `<Scatter dataKey="v" inactiveMode="blur" />` | Default `inactiveMode="opacity"` fades others to `inactiveOpacity` (0.3); `"blur"` adds `inactiveBlur` (2px). |
| "jitter", "strip plot", "beeswarm-ish", "spread overlapping dots" | `<ScatterChart data={rows} jitter={{ x: 0.5 }}>` | Many rows per date. `x` = fraction of the band step, `y` = px; deterministic (`seed`), tooltips show original values. Hover snaps to the nearest point, so the crosshair is off by default. `formatXLabel` for month labels. |
| "ring at the last point", "end dot" | `<LineSeriesTerminalMarker dataKey="v" />` | Defaults: `fill` = `stroke` (pass `fill="transparent"` for a hollow ring), `stroke="var(--chart-1)"`, `radius={5}`, `strokeWidth={1.5}`. |
| "event pins", "annotations", "launch markers" | `<ChartMarkers items={[{ date, icon, title, description?, color?, href? }]} />` | `size` default 28, `showLines` default true. |

## Tooltips & crosshair

`ChartTooltip` defaults: `showDatePill` true, `showCrosshair` true (false inside
`BarChart` and `ScatterChart` with `jitter`), `showDots` true,
`dotVariant="dot"`, `dotSize={5}`, `dotScale={1}`.

| People say | JSX |
|---|---|
| "ring indicator", "hollow dot", "outlined hover dot" | `dotVariant="ring"` (ring stroke default 1.5 → `dotStrokeWidth`) |
| "squircle / rounded-square hover ring" | `dotVariant="ring" dotRadiusFraction={0.5}` (0 = square, 0.5 = circle) |
| "no crosshair line" | `showCrosshair={false}` (already the default on `BarChart` and jittered `ScatterChart`) |
| "crosshair line on bars" | `showCrosshair` (opt in on `BarChart`) |
| "dashed crosshair" | `indicatorDasharray="4,4"` |
| "no x-axis pill" / "no date pill" | `showDatePill={false}` |
| "no dots" | `showDots={false}` |
| "snappier / instant tooltip" | `damping={0}`; `matchCrosshair` to lock panel to crosshair spring |
| "frosted / glass tooltip panel" | `panelStyle={{ backdropFilter: "blur(12px)" }}` + `backgroundColor="color-mix(in oklch, var(--popover) 70%, transparent)"` |
| "custom rows / currency" | `rows={(point) => [{ color, label, value }]}` |
| "fully custom tooltip" | `content={({ point, index }) => …}` |
| "crosshair coloured per point" | `indicatorColor={(point) => …}` |

## Grid

`Grid` defaults: `horizontal` true, `vertical` false, `numTicksRows={5}`,
`numTicksColumns={10}`, `stroke="var(--chart-grid)"`, `strokeDasharray="4,4"` (dashed),
`fadeHorizontal` true, `shimmer` false.

| People say | JSX |
|---|---|
| "solid grid lines" | `strokeDasharray="0"` |
| "fewer lines", "minimal grid" | `numTicksRows={3}` + `hideHorizontalEdgeLines` |
| "vertical grid", "columns" | `vertical` (`numTicksColumns` to tune) |
| "highlight the zero line", "baseline" | `highlightRowValues={[0]}` (solid, `--chart-foreground-muted`) |
| "no grid", "clean" | omit `<Grid>`; use `<Background>` for texture instead |
| "shimmering grid while loading" | `shimmer` — only animates while the chart is in loading status |

## Legends

| People say | JSX | Notes |
|---|---|---|
| "legend with values and progress bars" | `<Legend items={[{ label, value, maxValue, color }]} hoveredIndex onHoverChange><LegendItem><LegendMarker /><LegendLabel /><LegendValue showPercentage /><LegendProgress /></LegendItem></Legend>` | Share `hoveredIndex` with `RingChart`/`PieChart` for linked hover. Themed by `--legend*` vars. |
| "square legend swatches" | `<LegendMarker className="h-2.5 w-2.5 rounded-sm" />` | Default is `rounded-full`. |
| "heatmap scale legend" | `<HeatmapLegend align="center" gap={3} levelStyles={…} />` | |

## Loading states

| People say | JSX | Notes |
|---|---|---|
| "skeleton", "loading placeholder", "shimmer while fetching" | `<LineChart data={data} status={isLoading ? "loading" : "ready"} loadingLabel="Loading">` | Same on `AreaChart`, `BarChart`, `HeatmapChart`. The chart animates loading → ready. |
| "diagonal shimmer sweep" | `<Line loadingStyle="sweep" />` / `<Area loadingStyle="sweep" />` | Default `"pulse"` (traveling pulse). |
| "standalone skeleton component" | `<LineChartLoading />`, `<AreaChartLoading loadingStyle="sweep" />`, `<BarChartLoading />`, `<HeatmapChartLoading data gap label />` | `LineChartLoading`/`AreaChartLoading`: `gridShimmer` (true), `gridShimmerSync`, `label` ("Loading"), `stroke`, `strokeOpacity`. |
| "shimmering grid" | `<Grid shimmer shimmerSync />` | `shimmerLength` 140, `shimmerSpeed` 1. |

## Motion

| People say | JSX |
|---|---|
| "no animation", "static" | `animate={false}` on `Line` / `Area` / `Bar` / `BarSquares` / `PieSlice` / `Ring` |
| "faster / slower reveal" | `animationDuration={600}` on the chart root (default 1100 ms) |
| "springy entrance" | `enterTransition={{ type: "spring", stiffness: 140, damping: 20 }}` on the chart root |
| "bars fade in instead of growing" | `<Bar animationType="fade" />` (default `"grow"`) |
| "stagger bars" | `<Bar staggerDelay={0.05} />` (seconds; auto by default) |
| "dim others on hover more/less" | `<Bar fadedOpacity={0.15} />` (default 0.3) |
| "no hover highlight on line" | `<Line showHighlight={false} />` |

## Reference & annotation

| People say | JSX | Notes |
|---|---|---|
| "target range", "goal band", "normal range" | `<ReferenceArea y1={160} y2={220} strokeStyle="dashed" showMarkers />` | Defaults: `strokeStyle="dashed"`, `fadeEdges` true, `pattern="none"`. |
| "hatched target band" | `<ReferenceArea y1 y2 pattern="diagonal-up" patternColor="var(--chart-foreground-muted)" axisLabelColor="var(--chart-1)" fillOpacity={0.85} />` | Gallery "Pattern Reference Band". |
| "highlight a time window" | `<ReferenceArea x1={startDate} x2={endDate} />` | |
| "min/max range", "confidence band", "range around the line", "range area" | `<Band upperKey="valueUpper" lowerKey="valueLower" label="Range" />` before the `<Line>` (or alone for a range area chart) | Per-row edges (not fixed Y). Defaults: `fillOpacity` 0.15, solid edges at the band color. `fillType="gradient"` / `"pattern"`. |
| "fill between two lines", "gap fill", "actual vs projected", "this year vs last year", "ahead / behind" | `<Band upperKey="actual" lowerKey="projected" strokeWidth={0} />` before both `<Line>`s; add `negativeFill="var(--chart-negative, var(--color-red-500))"` for a two-tone fill | `negativeFill` colours where `upperKey` < `lowerKey`, switching exactly at crossings; works with every `fillType`. Comparison line dashed (`dashFromIndex={0} dashArray="4,4"`) or dotted (`dashArray="0,5"`). Recipes: Gap fill, Year over year. |
| "Bollinger bands" | `withBollingerBands(data, { dataKey: "price" })` → `<Band upperKey="priceUpper" lowerKey="priceLower" />` | Defaults: `period` 20, `multiplier` 2. Dashed SMA = zero-height `Band` on `priceSma` with `lowerStroke={false}`. |

## Value labels

| People say | JSX | Notes |
|---|---|---|
| "numbers on the bars", "data labels", "show values inside bars" | `<Bar dataKey="v" showValue />` | Drawn inside the bar when it fits. `valueLabelFormatter={(v) => …}`, `valueLabelPosition="top" \| "center" \| "bottom"` (default `"center"`), `valueLabelOrientation="auto" \| "horizontal" \| "vertical"`, `valueLabelColor` (default `"white"`). |
| "label the points on the area", "values along the line" | `<Area dataKey="v" showValue />` | Thinned to fit: `valueLabelMinCount` (2), `valueLabelMaxCount`; `valueLabelFormatter`, `valueLabelColor` (defaults to the stroke), `fadeValueLabels`. |

## Date annotations

| People say | JSX | Notes |
|---|---|---|
| "shade weekends", "grey out Saturdays and Sundays" | `<Weekends />` after `<Grid>` | Default diagonal pattern (`fillType="pattern"`; also `"solid"`). `weekendDays={[5, 6]}` for Fri–Sat locales. Line, area, composed, candlestick, and bar charts with date rows. |
| "due date", "deadline", "launch day line", "everything after X is overdue" | `<Deadline date={due} label="Due Oct 15" />` | Shades from `date` to the right edge (or `endDate`); `fillType="pattern" \| "gradient" \| "solid" \| "none"` (`"none"` = just the line). Colour defaults to `--chart-negative`. |

## Maps & globes

`GlobeChart` (`@bklit/globe-chart`). Not in Studio yet; for the user, the docs page
(`/docs/components/globe-chart`) is the playground. Layer order:
`GlobeSphere` → `GlobeGraticule` → `GlobeFeature` → `GlobeMarker` →
`GlobeTooltip` → `GlobeViewToggle` / `GlobeZoomControls`.

| People say | JSX | Notes |
|---|---|---|
| "3D world map", "spinning earth", "interactive globe" | `<GlobeChart data={countries} autoRotate={4}>` | `autoRotate` is degrees/second (4 reads calm; pauses on hover, drag, keyboard focus and offscreen; off under reduced motion). `rotate={[lon, lat]}` sets the starting angle (default `[-10, -25]`). |
| "flatten the globe", "unwrap / unroll the map", "globe to map toggle" | `<GlobeViewToggle />` or `<GlobeChart view={view} onViewChange={setView}>` | `labels={{ globe: "Globe", flat: "Map" }}`, `position="top-left"`. |
| "peel it flat" vs "fade into the map" | `morph="unroll"` vs `morph="blend"` (default) | `transition={{ duration: 1400 }}`. `straightenFirst` + `recentre` (both default on) land the map upright at 0°. |
| "Robinson-ish", "less stretched poles", "Mercator" | `flatProjection="naturalEarth"` / `"equalEarth"` / `"mercator"` | Default `"equirectangular"`. |
| "bigger / smaller globe", "wide banner" | `globeSize={0.8}` · `aspectRatio="21 / 9"` | `globeSize` = radius as a fraction of the frame's short side (0.9). Default ratio `"16 / 9"`. |
| "globe off to one side", "make room for the panel" | `globeOffset={[-0.16, 0.08]}` | Resting globe offset as a fraction of the frame; it slides back to the centre once zoomed in (1.5×) or flattened. |
| "ocean colour", "outline the globe" | `<GlobeSphere fill="var(--muted)" fillOpacity={0.5} stroke="var(--border)" />` | No outline by default. |
| "lat/long lines", "grid on the globe" | `<GlobeGraticule step={[15, 15]} />` | `stroke="var(--chart-grid)"`, hides while zoomed (`hideOnFocus`). Omit for a cleaner look. |
| "shade countries by value" | `<GlobeFeature getFeatureColor={(f) => CHART_SCALE_VARS[bucket(f)]} />` | 3–5 `--chart-scale-*` buckets; `stroke="var(--background)"` `strokeWidth={0.5}` borders. |
| "hatch countries with no data", "striped no-data" | `<GlobeFeature getFeaturePattern={(f) => value(f) == null} pattern="diagonal" patternSpacing={1} />` | Drawn on the sphere, so it rotates and unrolls with the map. `pattern`: `diagonal`, `diagonalDown`, `parallels`, `meridians`, `grid`, `dots`; `patternColor` (`var(--muted-foreground)`), `patternOpacity` (0.45). |
| "city dots", "live visitors", "ping when it changes" | `<GlobeMarker coordinates={[lon, lat]} label="Berlin" value={users} pulse="onChange" />` | `size` 6px (stays constant when zoomed), `color="var(--foreground)"`, `showLabel` for an always-on label. |
| "click a country to zoom", "fly to" | `<GlobeChart clickToZoom>` | `flyArc` (0.35) pulls out between far targets; `focusMaxZoom` 6, `markerZoom` 4. |
| "zoom buttons", "zoom on the flat map" | `<GlobeZoomControls />` | Both views. Own buttons: `useGlobe().zoomIn()` inside `GlobeChart`. Wheel / pinch: `zoomEnabled` (cooperative: Ctrl/⌘ + wheel, two-finger pinch; the page still scrolls). |

## Pie, donut, ring

| People say | JSX | Notes |
|---|---|---|
| "donut" | `<PieChart innerRadius={55}>` | Default 0 (solid pie). |
| "gaps between slices" | `padAngle={0.02}` | Radians. |
| "rounded slices" | `cornerRadius={4}` | |
| "slices grow on hover" | `<PieSlice hoverEffect="grow" />` | Default `"translate"`; `"none"` disables. |
| "no glow" | `<Ring showGlow={false} />` | Ring defaults to true; `PieSlice` and `RadarArea` default to false (`showGlow` opts in). |
| "total in the middle" | `<PieCenter defaultLabel="Total" prefix="$" />` / `<RingCenter defaultLabel="Sessions" />` | |
| "half ring", "semicircle", "speedometer arc" | `<RingChart startAngle={-Math.PI} endAngle={0}>` | Gallery "Ring Chart - Half Circle". |
| "three-quarter ring" | `startAngle={-Math.PI} endAngle={Math.PI / 2}` | |
| "flat ring ends" | `<Ring lineCap="butt" />` | Default `"round"`. |
| "thicker rings" | `<RingChart strokeWidth={18} ringGap={8}>` | Defaults 12 / 6. |

Ring tracks use `--border`.

## Not supported (say so — do not invent props)

- Hexagon / honeycomb / wave **`Background` presets** — only the 29 presets above (plus `none`). Compose manually.
- Glow / neon on `Area` or `Bar` — glow exists on `Line` (`glow`), `PieSlice`, `Ring`, `RadarArea` (`showGlow`), `Gauge` and `ChoroplethMarker` (`glow`). `GlobeMarker` has no glow; use `pulse`.
- Dotted / halftone world map (continents drawn as a dot grid), satellite or street basemaps, atmosphere glow on `GlobeChart` — no props. Nearest: `GlobeFeature getFeaturePattern={() => true} pattern="dots"` over a muted `fill`.
- `stroke="url(#gradient)"` on `Line` while `fadeEdges` is on — set `fadeEdges={false}`, or use `strokeGradient`, which composes with the fade.
- Several area stack groups, or stacking areas inside `ComposedChart` — `AreaChart stacked` stacks every `Area` on an axis (child order); `stackOffset="expand"` is the only offset besides the default.
- Range bars, whiskers or ticks on a `stacked` chart — `baseKey` is ignored and `BarWhisker` / `BarTick` draw nothing. Error bars on `Line` / `Scatter` — use a `Band` instead.
- `BarSquares` / `BarColumnTrack` / `BarLollipop` in horizontal or stacked bar charts — they render nothing.
- Value labels on `Line`, `Scatter` or `SeriesBar` — no prop; use the tooltip or a custom SVG layer reading `useChart()`. (`Bar` and `Area` have `showValue`; see "Value labels".)
- Segment selection (`SegmentBackground`) — not shipped in the public registry items. (Brush zoom ships as `@bklit/brush`.)
