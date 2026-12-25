# Prop map: Recharts → bklit

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Defaults quoted are bklit source defaults. "—" means no equivalent: see `rules/gaps.md` before inventing anything.

## Chart roots (`LineChart`, `AreaChart`, `BarChart`, `ComposedChart`, `ScatterChart`)

| Recharts | bklit | Notes |
|---|---|---|
| `data` | `data` | Same row objects. Bar/Line/Area/Scatter series read `row[dataKey]` as a number. Missing values (`null`, `undefined`, `NaN`) are joined across by default; `connectNulls={false}` on `Line` / `Area` leaves a gap (see `connectNulls` below). |
| `XAxis dataKey` | root `xDataKey` | Line/Area/Composed/Scatter default `"date"`; Bar default `"name"`. |
| x values (time charts) | `Date`, ISO string or epoch ms | The shell does `value instanceof Date ? value : new Date(value)`. `"2024-04-01"` parses as **UTC midnight** → shows as Mar 31 west of UTC. Use `new Date(\`${d}T00:00:00\`)` for local days. Rows must be sorted by x (hover uses a bisector). |
| `width` / `height` | — | Roots fill their parent's width. Height comes from `aspectRatio` (default `"2 / 1"`) or from `className="h-[250px]"` (explicit width + height override aspect-ratio). `PieChart`, `RadarChart`, `RingChart` take `size` (px) or are `aspect-square w-full`. |
| `ResponsiveContainer` | — | Delete it; keep a sized wrapper if the old one set `height`. |
| `margin` | `margin` (`Partial<{top,right,bottom,left}>`) | Default **40** on every side (axis labels render in the margin). Copying a Recharts `margin={{ left: 0 }}` can clip `YAxis` labels. `RadarChart margin` is a single number (60). |
| `layout="vertical"` (BarChart) | `orientation="horizontal"` | Inverted naming. Categories go on `BarYAxis`; widen `margin.left` (~80) for labels. The Recharts value axis (`XAxis type="number"`) maps to `BarXAxis` (`numTicks`, `formatValue`, `formatLargeNumbers`); `YAxis` renders nothing on horizontal bars. Overlay props keep their roles: `x1`/`x2` = categories, `y1`/`y2`/`highlightRowValues` = values (see `rules/gaps.md`). |
| `layout="vertical"` (other charts) | — | Keep Recharts. |
| `stackOffset="expand"` (AreaChart) | `AreaChart stacked stackOffset="expand"` | Each row is normalised to 0–1; the y-domain is fixed at `[0, 1]`. Format the axis with `YAxis formatValue={(v) => `${Math.round(v * 100)}%`}`. Tooltip rows keep the raw values. |
| `stackOffset="wiggle"` / `"silhouette"` / `"sign"` | — | Gap (streamgraph). Bars already stack negatives below zero. |
| `syncId` | — | No cross-chart hover sync. |
| `barSize` (BarChart) | `barWidth` (px) | Replaces the band width: bars (and `BarYAxis` labels) start at the band's leading edge instead of centring. Prefer tuning `barGap`. |
| `barSize` / `maxBarSize` (ComposedChart) | `barSize` / `maxBarSize` | ComposedChart only. |
| `barCategoryGap` | `barGap` (0–1 fraction of band, default 0.2) | `"20%"` → `0.2`. |
| `barGap` (px between grouped bars) | `Bar groupGap` (px, default 4) | On each `Bar`. ComposedChart: root `barGap` (px, default 4). |
| `stackId` on every `Bar` | root `stacked` (+ `stackGap` px) | One stack per chart, in child order. Multiple stack groups: gap. |
| `stackId` on every `Area` | `AreaChart stacked` | Stacks in child order (first child = bottom), positives up and negatives down from zero. Areas on different `yAxisId`s stack separately. Tooltip rows, value labels and `showValue` keep each series' own value; dots and markers sit on the layer's top edge. Multiple stack groups on one axis, or stacking in `ComposedChart`: gap (`rules/gaps.md`). |
| `onClick`, `onMouseMove` | — | No per-datum click props on cartesian series. `PieChart`, `RingChart`, `RadarChart`, `FunnelChart`, `RadialChart`, `SunburstChart` expose `hoveredIndex` / `onHoverChange`. |
| (animation) | `animationDuration` (ms, default 1100), `animationEasing` | `animationDuration={0}` disables the reveal. |

## Series

| Recharts | bklit | Notes |
|---|---|---|
| `type="linear"` (Recharts default) | `curve={curveLinear}` | Recharts' default is **linear**; bklit `Line` defaults to `curveNatural`, `Area` to `curveMonotoneX`. Set `curve` explicitly for parity. |
| `type="monotone"` | `curve={curveMonotoneX}` | `import { curveMonotoneX } from "d3-shape"` (installed with line/area-chart). |
| `type="natural"` | `curve={curveNatural}` | |
| `type="step"` / `"stepBefore"` / `"stepAfter"` | `curveStep` / `curveStepBefore` / `curveStepAfter` | `d3-shape`. |
| `type="basis"` / `"cardinal"` / `"monotoneY"` | `curveBasis` / `curveCardinal` / `curveMonotoneY` | `d3-shape`. |
| `type="bump"` / `"bumpX"` | `curveBumpX` | `import { curveBumpX } from "d3-shape"` (installed with line/area-chart). |
| `stroke`, `strokeWidth` | `stroke`, `strokeWidth` | Line default stroke `var(--chart-line-primary)`, width 2.5; Area width 2. |
| (hard line ends) | `Line fadeEdges={false}` | bklit `Line` fades its stroke at both chart edges by default (`fadeEdges` true; `Area` default false). |
| `fill` (Area) | `fill` | Colour for the built-in vertical gradient (or a `url(#id)`; then also set `stroke`). |
| `fillOpacity` (Area) | `fillOpacity` (top stop, default 0.4) + `gradientToOpacity` (bottom stop, default 0) | Flat Recharts fill → set both to the same value. |
| `fill` (Bar) | `fill` | Colour, `url(#gradient)` or pattern url; set `stroke` for the tooltip dot when `fill` is a url. |
| `radius={4}` (Bar) | `lineCap={4}` | `lineCap`: `"round"` (default, radius `min(width/2, 8)`), `"butt"` (square), or a px number. Rounds **all four** corners; `[4,4,0,0]` has no exact match. Stacked without `stackGap`: only the last series is rounded. |
| no `radius` (square Recharts bars) | `lineCap="butt"` | bklit bars are rounded by default. |
| `radius` (Bar in ComposedChart) | `SeriesBar radius` (default 0) | |
| `minPointSize` (Bar) | `minBarHeight` | Non-stacked vertical bars. |
| `dataKey={["low", "high"]}` / `dataKey` returning `[lo, hi]` (Bar) | `baseKey="low" dataKey="high"` | Floating range bar. Split array values into two row keys. Rows without a numeric base start at 0; the value domain widens to the bases. Ignored when `stacked`. Tooltip shows `dataKey`'s value: use `ChartTooltip rows` for the range. `BarChart` only (not `SeriesBar`). |
| `<Cell fill>` inside `<Bar>` | `colorKey` on `Bar` | Put the colour on each row (`{ …, color: "#22c55e" }`) and pass `colorKey="color"`. Rows without a string there use `fill`. Pair with `ChartTooltip dotColor={(p) => String(p.color)}`. `BarChart` only. |
| Waterfall (invisible stacked base bar, or `[low, high]` + `Cell`) | `waterfallData(rows)` + `<Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" />` | From `@/components/charts/waterfall` (installed with bar-chart). Options `valueKey` (`"value"`), `totalKey` (`"total"`), `colors`. Drop the transparent bar and `stackId`. Docs: `/docs/components/waterfall-chart`. |
| `<ErrorBar dataKey="error">` inside `<Bar>` | `<BarWhisker lowKey="low" highKey="high" />` after the `Bar` | Recharts reads an offset; bklit reads absolute ends. Symmetric `error` → precompute `low: value - error`, `high: value + error`. A `[down, up]` array → `low: value - down`, `high: value + up`. The value domain widens to both keys. `BarChart` only, not when `stacked`. Docs: `/docs/components/bar-chart#whiskers-and-ticks`. |
| `ErrorBar width` (px) | `BarWhisker capWidth` (fraction of the bar width, default 0.5; 0 hides caps) | |
| `ErrorBar stroke` / `strokeWidth` | `BarWhisker stroke` / `strokeWidth` (default `var(--chart-foreground)`, 1.5) | `colorKey` for a per-row colour. |
| `ErrorBar direction="x"` (horizontal bars) | `BarChart orientation="horizontal"` + `BarWhisker` | Whiskers follow the bar direction. |
| Box plot (transparent stacked base + whisker / box / median bars, `shape` lines) | `boxPlotData(rows)` + `<BarWhisker lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" />` + `<Bar baseKey="boxQ1" dataKey="boxQ3" />` + `<BarTick valueKey="boxMedian" />` | Rows hold raw samples in `values` (`valuesKey` to change). `whisker` = 1.5 IQR (Tukey) or `"minmax"`. Precomputed five numbers: point the same props at your keys and skip `boxPlotData`. A mean dot → `BarTick valueKey="boxMean" strokeDasharray="3 2"`. Docs: `/docs/components/box-plot-chart`. |
| Hatched bar (`fill="url(#pattern)"`) | `Bar pattern="url(#id)"` over a solid `fill` | `pattern` draws over the fill, so it never looks see-through. `insideStrokeWidth` / `insideStroke` add an edge inside the bar. `fill="url(#id)"` still works for a see-through pattern. |
| `dot` (Line default **true**) | `showMarkers` (default false) + `markers={{ radius, fill, stroke, strokeWidth }}` | `dot={false}` → omit. |
| `activeDot={false}` | `ChartTooltip showDots={false}` | |
| `activeDot={{ r: 6 }}` | `ChartTooltip dotSize={6}` | `dotVariant="ring"` for hollow. |
| `strokeDasharray` (Line) | `strokeDasharray` | Same prop; dashes the whole line (`"5 5"`, `"3,3"`). For a dashed tail only (projections), use `dashFromIndex={n}` + `dashArray` instead. |
| `isAnimationActive={false}` | `animate={false}` on the series | Also consider root `animationDuration={0}`. |
| `animationDuration` (series) | root `animationDuration` | |
| `name` | `ChartTooltip rows` labels / `Legend items` | Default tooltip label is the `dataKey`. |
| `unit` | format inside `rows` / `YAxis formatValue` | |
| `yAxisId` | `yAxisId` (Line, Area, Bar, Scatter) | Default `"left"`; pair with `YAxis yAxisId`. |
| `hide` | render conditionally | |
| `connectNulls` (Line, Area) | `connectNulls` | **Defaults differ**: Recharts `false` (gaps), bklit `true` (join). A Recharts chart without the prop → `connectNulls={false}`; with `connectNulls` → drop it. The tooltip omits the row and dot of a series with no value at the hovered point. |
| `label`, `LabelList` | `Bar showValue` / `Area showValue` | Bars: inside the bar (`valueLabelPosition`, `valueLabelFormatter`, `valueLabelOrientation`). Areas: thinned point labels. Line / scatter: gap. |
| `shape` (custom renderer) | — | Gap → keep Recharts. |
| `data` on `<Scatter>` / `<Line>` | merge into root `data` | bklit series only take `dataKey`. |

## Axes and grid

| Recharts | bklit | Notes |
|---|---|---|
| `CartesianGrid` (both directions) | `<Grid horizontal vertical />` | `vertical` default false. |
| `CartesianGrid vertical={false}` | `<Grid horizontal />` | |
| `CartesianGrid` solid lines | `strokeDasharray="0"` | bklit default `"4,4"`. `"3 3"` → `"3,3"`. |
| `CartesianGrid stroke` | `stroke` (default `var(--chart-grid)`) | Grid rows fade at the edges (`fadeHorizontal`, default true); set `false` for parity. |
| `XAxis tickCount` / `interval` | `XAxis numTicks` (5) / `BarXAxis maxLabels` (12) | |
| `XAxis tickFormatter` | `XAxis labels={rows.map(fmt)}` (time charts) / `ScatterChart formatXLabel` | Strings aligned with the data rows. `BarXAxis` prints the category string — reshape the data (e.g. `"January"` → `"Jan"`). |
| `XAxis hide` / `YAxis hide` | omit the axis | bklit renders no axis unless you add one. |
| `XAxis angle` | — | |
| `XAxis type="number"` | — (time charts) | Workaround in `rules/gaps.md`. |
| `YAxis tickFormatter` | `YAxis formatValue` | Default `formatLargeNumbers` (`1000` → `1k`). |
| `YAxis tickCount` | `YAxis numTicks` (5, hint) | |
| `YAxis orientation="right"` | `YAxis orientation="right"` | Add `margin={{ right: 56 }}`-ish. |
| `YAxis width` | root `margin.left` / `margin.right` | |
| `YAxis domain` | `BarChart valueDomain={[min, max]}` or `ComposedChart yDomains={{ [yAxisId]: [min, max] }}` | Bar: a number or `"auto"` for each end. Composed: a fixed tuple or `(auto) => domain`. Elsewhere auto: `[0, max × 1.1]` niced for non-negative data, `[min − 5 %, max + 5 %]` otherwise (Line/Area/Composed). `LineChart yScaleDomainMax` fixes the top. Bar without `valueDomain` includes 0 and extends below it for negatives; Scatter always starts at 0. |
| `YAxis` category axis (`layout="vertical"`) | `BarYAxis` | `maxLabels` (20), `showAllLabels` (true). |

## Tooltip (`ChartTooltip` from `@/components/charts/tooltip`)

| Recharts | bklit | Notes |
|---|---|---|
| `<Tooltip />` | `<ChartTooltip />` | Crosshair, per-series hover dots, x-axis pill, panel. |
| `cursor={false}` | `showCrosshair={false}` | |
| `cursor={{ stroke }}` | `indicatorColor` (string or `(point) => string`) | `indicatorDasharray` for dashes. |
| `formatter`, series `name` | `rows={(point) => [{ color, label, value }]}` | `value: string \| number`. **Order rows like the series children** — row *i* also colours series *i*'s hover dot. |
| `labelFormatter` | — / `content` | Title is fixed (`"EEE, MMM d"` for time, category for bars). Use `content` for a custom title. |
| `content={<Custom />}` | `content={({ point, index }) => …}` | Render function, not an element. |
| `contentStyle` / `wrapperStyle` | `className`, `panelStyle`, `backgroundColor` | |
| (x label pill) | `showDatePill` (default true) | Set `false` when x is not a real date. |

Passing `rows`/`content` functions requires the file to be a client component (`"use client"`).

## Pie / donut

| Recharts | bklit | Notes |
|---|---|---|
| `<Pie data dataKey nameKey>` | `PieChart data={rows.map(r => ({ label: r[nameKey], value: r[dataKey], color }))}` | |
| `<Cell fill>` | `color` on the data row, or `<PieSlice index={i} color=… />` | Without colours the palette is `var(--chart-1…5)`. |
| `innerRadius` (px) | `innerRadius` (px) | `"60%"` → compute from `size`. |
| `outerRadius`, `cx`, `cy` | — | Radius comes from `size`/container minus `hoverOffset` (10). |
| `paddingAngle` (degrees) | `padAngle` (radians) | `deg * Math.PI / 180`. |
| `cornerRadius` | `cornerRadius` | |
| `startAngle` / `endAngle` (degrees, 0 = 3 o'clock, counter-clockwise) | `startAngle` / `endAngle` (radians, 0 = 12 o'clock, clockwise) | `rad = (90 - deg) * Math.PI / 180`. Half donut `180 → 0` becomes `-Math.PI / 2 → Math.PI / 2`. Prefer `Gauge` for a half-ring KPI. |
| `activeShape` / `activeIndex` | `PieSlice hoverEffect` (`"translate"` default, `"grow"`, `"none"`), `PieChart hoveredIndex` | |
| centre `<Label>` | `<PieCenter defaultLabel prefix suffix formatOptions>` or `children={({ value, label, isHovered }) => …}` | Shows total, then hovered slice. |
| `<Tooltip>` | `PieCenter` | No floating tooltip on pies. |
| `label` / `labelLine` | — | Use `PieCenter` + `Legend`. |

## Radar

| Recharts | bklit |
|---|---|
| rows `{ subject, a, b }` | `metrics = rows.map(r => ({ key: slug(r.subject), label: r.subject }))` |
| `<Radar dataKey="a" name="A" fill>` | `data[i] = { label: "A", color, values: { [metric.key]: (r.a / max) * 100 } }` + `<RadarArea index={i} />` |
| `PolarRadiusAxis domain={[0, max]}` | normalise by that `max`; `RadarGrid` labels read 20…100 |
| `PolarGrid` | `<RadarGrid />` (`levels` on root, default 5) |
| `PolarAngleAxis` | `<RadarAxis />` (spokes) + `<RadarLabels />` |
| `fillOpacity` on `Radar` | — (not configurable on `RadarArea`) |

## Radial bar → Ring / Gauge

| Recharts | bklit |
|---|---|
| `RadialBar` rows `{ name, value, fill }` + `PolarAngleAxis domain={[0, max]}` | `RingChart data={rows.map(r => ({ label: r.name, value: r.value, maxValue: max, color: r.fill }))}` + `<Ring index={i} />` per row |
| `innerRadius`/`barSize` | `baseInnerRadius` (60) / `strokeWidth` (12) / `ringGap` (6) |
| centre label | `<RingCenter defaultLabel />` |
| single 0–100 KPI | `<Gauge value={pct} centerValue={pct} defaultLabel="…" />` |

## Funnel / Sankey

| Recharts | bklit |
|---|---|
| `<Funnel data dataKey nameKey>` + `Cell fill` | `FunnelChart data={rows.map(r => ({ label, value, color }))}`; `orientation` (`"horizontal"` default), `showPercentage`, `showValues`, `showLabels`, `formatValue` |
| `LabelList` on funnel | built-in labels (`showLabels`, `labelLayout`) |
| `<Sankey data nodePadding nodeWidth>` | `<SankeyChart data nodePadding nodeWidth>` + `<SankeyLink /> <SankeyNode /> <SankeyTooltip />` (defaults 24 / 16) |
| `node` / `link` custom renderers | — keep Recharts |

## Treemap → TreemapChart

Everything comes from `@/components/charts/treemap` (`@bklit/treemap-chart`).

| Recharts | bklit |
|---|---|
| `data={rows}` (an array) | `data={{ name: "Storage", children: rows }}`: one root node. Its name is the first step of `TreemapBreadcrumb` |
| `dataKey="size"` (default `"value"`), `nameKey` (default `"name"`) | rename the fields in the data: every leaf is `{ name, value }`, every parent `{ name, children }` |
| `type="flat"` (default) | the default; all levels are drawn. `levels={1}` draws one level at a time |
| `type="nest"`, `nestIndexContent` | built in: click a group to open it, plus `<TreemapBreadcrumb />` to go back. Controlled with `focusId` / `onFocusChange` |
| `aspectRatio={4 / 3}` | drop it. In Recharts it is the shape of a **cell**; `aspectRatio` on `TreemapChart` is the shape of the **chart** (`"16 / 9"`) |
| `width`, `height`, `<ResponsiveContainer height={320}>` | `className="h-80"`, or `aspectRatio` for a chart that scales with its width |
| `fill="#8884d8"` | `colors={["#8884d8"]}`, with `fade={0}` to keep every cell the same colour. Without `colors`, each group takes one of `--chart-1…5` |
| `colorPanel={[…]}` | `colors={[…]}` |
| `fill` on a row | `color` on that node (a parent passes it down) |
| `stroke="#fff"` | drop it: cells are separated by `gap` (3) and groups by `groupGap` (10). `<TreemapCells fill="outline" />` draws outlines |
| `content={…}` that prints name and value | `<TreemapGroups />` (group names) + `<TreemapLabels />` (cell names and values) |
| `content={…}` that draws anything else | needs a redesign: there is no custom cell renderer |
| `<Tooltip />` | `<TreemapTooltip />`; `formatter` → `formatOptions` / `prefix` / `suffix` on the root, or `content` |
| `onClick` | `onFocusChange` for opening a group. There is no click on a single cell |
| `onMouseEnter` / `onMouseLeave` | `onHoverChange` |
| `isAnimationActive={false}` | `enter="none"` and `animationDuration={0}` |

## Tiny charts → sparklines (`LineSparkline`, `AreaSparkline`, `BarSparkline` from `@/components/charts/sparkline`)

Sparklines are single elements: no children, no `Grid`/axes/`ChartTooltip`. Props go on the one component. TanStack Charts equivalents: `tanstack-charts.md`.

| Recharts | bklit sparkline | Notes |
|---|---|---|
| root `data` | `data` | Same rows. Any row shape; x is the row order (no x key, no dates needed). |
| series `dataKey` | `dataKey` | A key or an accessor `(d, i) => number`. One series only. |
| `ResponsiveContainer` / v3 `responsive` / `style={{ width: "100%" }}` | omit `width` | Fills the parent width (one shared `ResizeObserver` for every sparkline). |
| `width` / `height` / `ResponsiveContainer height` / `style.maxHeight` | `width` / `height` (px) | `height` defaults to **32**. Fixed `width` skips measuring. |
| `margin` | `padding` | Number or `{ top, right, bottom, left }`. Defaults 4 (line/area), 2 (bar) so strokes and the hover dot are not clipped. |
| `stroke` (Line/Area) / `fill` (Bar) | `color` | Default `var(--chart-line-primary)`. Use `var(--chart-1)` … tokens. |
| `strokeWidth` | `strokeWidth` (line/area) | Default 1.5. |
| `type="monotone"` / `"natural"` / `"linear"` / `"step"` | `curve="monotone" \| "natural" \| "linear" \| "step"` | A **string** (not a `d3-shape` curve). Default `"monotone"`; Recharts defaults to linear — set `curve="linear"` for parity. Other types → closest of the four. |
| `Area fill` + `fillOpacity` | `fill="gradient" \| "solid"` + `fillOpacity` | Default `"gradient"` at 0.3 fading to 0. A flat Recharts fill → `fill="solid"` with the same `fillOpacity`. Colour follows `color`. |
| `<defs><linearGradient>` + `fill="url(#…)"` | `fill="gradient"` | Built in; drop the defs. |
| `Bar radius={n}` / `[n, n, 0, 0]` | `barRadius={n}` | Rounds the end away from the baseline. Default 1. |
| `barCategoryGap` / `barGap` | `barGap` (px) | Default 2. |
| `dot={false}` (Line) | (default) | Sparklines never draw per-point dots. `endDot` keeps a dot on the last point. |
| `activeDot={false}` | `dot={false}` | `dot` = the hovered-point dot (default true). |
| `Tooltip cursor={false}` | `crosshair={false}` | `crosshair`: `"dashed"` (default), `"solid"`, `"gradient"`, `false`. |
| `<Tooltip />` | — | No tooltip by design. `const hover = useSparklineHover<Row>()`, spread `hover.sparklineProps`, render `hover.datum` yourself. See `rules/gaps.md`. |
| `syncId` | shared `useSparklineHover()` | Spread the same `sparklineProps` onto several sparklines to sync crosshairs. |
| `Tooltip` `animationDuration` / cursor animation | `hoverTransition`, `springConfig` | Crosshair + dot spring by default (300/30); `hoverTransition={false}` snaps. |
| `animationDuration` (data updates) | `dataTransitionDuration` | Data-change morph, default 500ms; enter animation is separate (`animationDuration`, 900ms). |
| `onMouseMove` / `onMouseLeave` | `onHoverChange(index, datum)` / `hoverIndex` | Controlled hover. `interactive={false}` removes pointer listeners entirely. |
| `isAnimationActive={false}` | `animate={false}` | Enter animation on by default (line draws, area wipes, bars grow); reduced motion becomes a short fade. |
| `animationDuration` / `animationEasing` | `animationDuration` (ms, default 900) / `animationEasing` (CSS easing) | |
| `YAxis domain` (hidden axis) | `yDomain={[min, max]}` | Either end may be `undefined` to use the data. Bars always include 0. |
| `accessibilityLayer` / `aria-label` | `aria-label`, or `accessibility={{ label }}` | Generated from the data when omitted. Keyboard steps and a data table are on by default. |
| `className` / `style` | `className` / `style` | On the wrapper `div`. |
