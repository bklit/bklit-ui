# Component map: Recharts → bklit

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Every bklit name below is an export of the file the `@bklit/<slug>` registry item copies into the user's project (`target` in the registry JSON). Paths assume the default shadcn alias `@/components` — check `aliases.components` in `components.json` and adjust. **Never import from `@bklitui/ui/charts`** (that is the private monorepo package).

Docs: `bklit.com/docs/components/<slug>`.

**Tiny charts are sparklines.** A Recharts `LineChart` / `AreaChart` / `BarChart` with a single series and no `XAxis` / `YAxis` / `CartesianGrid` / `Legend`, rendered small (a `ResponsiveContainer` or root `height` around 120px or less, or `maxWidth` / `width` around 200px or less), maps to `LineSparkline` / `AreaSparkline` / `BarSparkline` from `@bklit/sparkline` — not the full chart. The Step 1 inventory in SKILL.md flags these. Sparklines have no tooltip, axes, grid, legend or multiple series; see `rules/gaps.md`. TanStack Charts sources: `tanstack-charts.md`.

## Chart roots

| Recharts | bklit export | Install | Import from | Notes |
|---|---|---|---|---|
| `LineChart` | `LineChart` | `@bklit/line-chart` | `@/components/charts/line-chart` | Time x only. `xDataKey` default `"date"`; values may be `Date`, ISO string or epoch ms (`new Date(value)`). |
| `AreaChart` | `AreaChart` | `@bklit/area-chart` | `@/components/charts/area-chart` | Time x only. `stacked` (all `Area`s, child order) + `stackOffset="expand"` for percent stacks. |
| `BarChart` | `BarChart` | `@bklit/bar-chart` | `@/components/charts/bar-chart` | Categorical x. `xDataKey` default `"name"`. `stacked`, `orientation`. Value domain includes 0 (extends below for negatives) unless you set `valueDomain`. `showValue` for in-bar labels. |
| `ComposedChart` | `ComposedChart` | `@bklit/composed-chart` | `@/components/charts/composed-chart` | Time x only. Children: `Line`, `Area`, `SeriesBar`, `Scatter`, `Candlestick`, `ProfitLossLine`, `Band`. Installs line-chart, area-chart, scatter-chart, candlestick-chart, profit-loss-line, y-axis too. |
| `ScatterChart` | `ScatterChart` | `@bklit/scatter-chart` | `@/components/charts/scatter-chart` | Time x only (`xDataKey` default `"date"`); y domain `[0, max*1.1]`. |
| `PieChart` + `Pie` | `PieChart` (data on root) | `@bklit/pie-chart` | `@/components/charts/pie-chart` | `data: PieData[]` = `{ label, value, color?, fill? }[]`. |
| `RadarChart` | `RadarChart` | `@bklit/radar-chart` | `@/components/charts/radar-chart` | `metrics: {key,label}[]`, `data: {label, color?, values: Record<key, 0-100>}[]`. |
| `RadialBarChart` (bars around a cycle, e.g. hours or months) | `RadialChart` + `RadialBar` / `RadialRingBar` / `RadialDotBar` | `@bklit/radial-chart` | `@/components/charts/radial-chart` (+ `radial-bar`, `radial-axis`, `radial-center`, …) | `data` rows keyed by `xDataKey` (default `"time"`) + `series={[{ dataKey, label, color }]}`. |
| `RadialBarChart` (progress rings) | `RingChart` | `@bklit/ring-chart` | `@/components/charts/ring-chart` | `data: { label, value, maxValue, color? }[]` — progress rings. |
| `RadialBarChart` (one value) | `Gauge` | `@bklit/gauge-chart` | `@/components/charts/gauge` | `value` 0–100, notched arc or linear. |
| `FunnelChart` + `Funnel` | `FunnelChart` | `@bklit/funnel-chart` | `@/components/charts/funnel-chart` | `data: { label, value, displayValue?, color? }[]`. |
| `Sankey` | `SankeyChart` | `@bklit/sankey-chart` | `@/components/charts/sankey` | Same `{ nodes: [{name}], links: [{source, target, value}] }` shape. |
| `SunburstChart` (Recharts 3) | `SunburstChart` | `@bklit/sunburst-chart` | `@/components/charts/sunburst-chart` | Hierarchical `SunburstNode` data. |
| Tiny `LineChart` (one `Line`, no axes/grid, small) | `LineSparkline` | `@bklit/sparkline` | `@/components/charts/sparkline` | Single element: `data` + `dataKey`. Height 32 by default; omit `width` to fill the parent. Recharts "Tiny Line Chart". |
| Tiny `AreaChart` (one `Area`, no axes/grid, small) | `AreaSparkline` | `@bklit/sparkline` | `@/components/charts/sparkline` | Line over a `fill="gradient"` (default) or `"solid"` fill. |
| Tiny `BarChart` (one `Bar`, no axes/grid, small) | `BarSparkline` | `@bklit/sparkline` | `@/components/charts/sparkline` | All bars in one path; includes zero, negatives render below the baseline. |
| `Treemap` | `TreemapChart` | `@bklit/treemap-chart` | `@/components/charts/treemap` | One root node: `{ name, children: data }`, leaves with `value`. Children: `TreemapBreadcrumb`, `TreemapGroups`, `TreemapCells`, `TreemapLabels`, `TreemapTooltip`. See `prop-map.md`. |
| `ResponsiveContainer` | — (remove) | — | — | Every bklit root measures its parent (`ParentSize`). Use `aspectRatio` or a sized wrapper. |

## Series

| Recharts | bklit | Import from | Notes |
|---|---|---|---|
| `Line` | `Line` | `@/components/charts/line-chart` (re-export) or `@/components/charts/line` | `dataKey`, `stroke`, `strokeWidth` (2.5), `curve` (`curveNatural`), `yAxisId`. |
| `Area` | `Area` | `@/components/charts/area-chart` (re-export) or `@/components/charts/area` | `fill`, `fillOpacity` (0.4), `gradientToOpacity` (0), `stroke`, `curve` (`curveMonotoneX`). |
| `Bar` in `BarChart` | `Bar` | `@/components/charts/bar` | `fill`, `lineCap` (`"round"`), `groupGap` (4), `yAxisId`. `baseKey` for range bars (Recharts `dataKey={[low, high]}`), `colorKey` for per-bar colours. |
| `Bar` + running totals (waterfall) | `Bar` + `waterfallData` | `@/components/charts/bar`, `@/components/charts/waterfall` | `waterfallData(rows)` adds `waterfallStart` / `waterfallEnd` / `waterfallKind` / `waterfallColor`; render `<Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" />`. |
| `ErrorBar` (in `Bar` in `BarChart`) | `BarWhisker` | `@/components/charts/bar-whisker` (installed with bar-chart) | `lowKey`, `highKey` (absolute ends, not offsets), `stroke` (`var(--chart-foreground)`), `strokeWidth` (1.5), `capWidth` (0.5 of the bar), `strokeDasharray`, `colorKey`. A sibling after the `Bar`, not a child. `barKey` picks the bar in grouped charts. Not drawn when `stacked`. |
| Box plot (stacked transparent `Bar`s + `shape`s) | `boxPlotData` + `BarWhisker` + `Bar baseKey` + `BarTick` | `@/components/charts/box-plot`, `@/components/charts/bar-whisker`, `@/components/charts/bar` | `boxPlotData(rows, { valuesKey, whisker })` adds `boxMin` / `boxQ1` / `boxMedian` / `boxQ3` / `boxMax` / `boxMean` / `boxCount` / `boxOutliers`. `BarWhisker outliersKey` draws outlier dots. `BarTick valueKey` draws the median (or a mean / target) line. Docs: `/docs/components/box-plot-chart`. |
| `Bar` in `ComposedChart` | `SeriesBar` | `@/components/charts/series-bar` | `fill`, `radius` (0), `fadedOpacity` (0.3). |
| `Scatter` | `Scatter` | `@/components/charts/scatter-chart` (re-export) or `@/components/charts/scatter` | `dataKey` is the **y** key; `fill`, `radius` (5). Solid dots by default — rings opt-in via `strokeWidth` (0). Hover dims others to `inactiveOpacity` (0.3); `inactiveMode="blur"` adds blur. Overlapping points: root `jitter` (e.g. `jitter={{ x: 0.5 }}`). |
| `Pie` | — (props move to `PieChart`) | — | `innerRadius`, `padAngle`, `cornerRadius`, `startAngle`, `endAngle` on `PieChart`. |
| `Cell` (in `Pie`) | `PieSlice` | `@/components/charts/pie-slice` | One `<PieSlice index={i} />` per row; colour from `data[i].color` or `PieSlice color`. |
| `Cell` (in `Bar`) | — (`Bar colorKey`) | — | Move each `fill` onto its row and pass `colorKey`. `BarChart` only; sparklines have no per-bar colour. |
| `Radar` | `RadarArea` | `@/components/charts/radar-area` | `index` into `data`; `color`, `showPoints`, `showStroke`, `showGlow`. |
| `RadialBar` | `Ring` | `@/components/charts/ring` | One `<Ring index={i} />` per row; `lineCap`. |
| `Funnel` | — (data on `FunnelChart`) | — | |

## Axes, grid, chrome

| Recharts | bklit | Install | Import from | Notes |
|---|---|---|---|---|
| `CartesianGrid` | `Grid` | included with line/area/bar/composed/scatter | `@/components/charts/grid` | `horizontal` (true), `vertical` (false), dashed `"4,4"` by default. |
| `XAxis` (time charts) | `XAxis` | included (`@bklit/x-axis`) | `@/components/charts/x-axis` | `numTicks` (5), `tickMode` (`"data"`). Labels fixed `"MMM d"`. |
| `XAxis` (`BarChart`) | `BarXAxis` | included in bar-chart | `@/components/charts/bar-x-axis` | Category labels; `maxLabels` (12), `showAllLabels`. |
| `YAxis` (value) | `YAxis` | `@bklit/y-axis` (not bundled with line/area/bar) | `@/components/charts/y-axis` | `formatValue`, `numTicks`, `yAxisId`, `orientation`. |
| `YAxis` category (`layout="vertical"`) | `BarYAxis` | included in bar-chart | `@/components/charts/bar-y-axis` | Use with `BarChart orientation="horizontal"`. |
| `PolarGrid` + `PolarRadiusAxis` | `RadarGrid` | included | `@/components/charts/radar-grid` | `showLabels` prints 20/40/…/100. |
| `PolarAngleAxis` | `RadarLabels` (+ `RadarAxis` spokes) | included | `@/components/charts/radar-labels`, `@/components/charts/radar-axis` | |
| `Tooltip` (cartesian) | `ChartTooltip` | included (`@bklit/chart-tooltip`) | `@/components/charts/tooltip` | `rows`, `content`, `showCrosshair`, `showDots`, `showDatePill`. |
| `Tooltip` (pie / ring) | `PieCenter` / `RingCenter` | included | `@/components/charts/pie-center`, `@/components/charts/ring-center` | Hovered slice shows in the centre. |
| `Tooltip` (sankey) | `SankeyTooltip` | included | `@/components/charts/sankey` | |
| `Legend` | `Legend` + `LegendItem` + `LegendMarker` + `LegendLabel` (+ `LegendValue`) | `@bklit/legend` | `@/components/charts/legend` | HTML, rendered **outside** the chart root. Exported as `LegendItem` here (the monorepo alias `LegendItemComponent` does not exist in the registry file). |
| `ReferenceArea` | `ReferenceArea` | `@bklit/reference-area` | `@/components/charts/reference-area` | `x1`, `x2` (`Date \| number`; on `BarChart` also a category label like `"Feb"` — covers whole bars), `y1`, `y2` (values), `fill`, `fillOpacity`, `stroke`, `strokeStyle`. On horizontal bars swap Recharts' axes: its `x1/x2` values → `y1/y2`. |
| `Area dataKey={[lo, hi]}` (range / BandedChart) | `Band` | `@bklit/line-chart` | `@/components/charts/band` | Split the range into two keys: `upperKey`, `lowerKey`. Inside `LineChart`, before the `Line` (no `Line` needed for a standalone range area). Tooltip shows `low – high` under `label`; `showInTooltip={false}` to hide. |
| `ReferenceLine x={date}` (event, with `label`) | `ChartMarkers` | `@bklit/markers` | `@/components/charts/markers` | `{ date, icon, title: label }`; see bklit.com/docs/utility/markers and `rules/gaps.md`. Also on `BarChart` with date categories (centred on the bar). |
| `ReferenceLine x="Mar"` (category, `BarChart`) | `ReferenceArea x1="Mar" x2="Mar"` | `@bklit/reference-area` | `@/components/charts/reference-area` | Shades that bar's slot; a thin line needs a custom layer. |
| `ReferenceLine x={date}` (plain line / boundary) | `Deadline fillType="none"` | `@bklit/deadline` | `@/components/charts/deadline` | `label`, `color`, `stroke`, `strokeDasharray`, `strokeWidth` carry over. |
| `ReferenceLine y={v}` | `Grid highlightRowValues={[v]}` | — | grid | No label. With a label → custom `useChartStable` layer (`rules/gaps.md`); goal line → `ProjectionLine target`. |
| `ReferenceDot` (+ `Label`) | `ChartCallout` | `@bklit/chart-callout` | `@/components/charts/chart-callout` | `x` (date, or category on `BarChart`), `y` or `dataKey`, `label` (required), `direction`, `marker` (`"square" \| "circle" \| "diamond" \| "none"`), `filled`. Recharts `r` → `markerSize` (diameter). See bklit.com/docs/utility/callout. |
| `Brush` | `ChartBrush` + `ChartBrushLayout` | `@bklit/brush` | `@/components/charts/chart-brush`, `@/components/charts/chart-brush-layout` | Time-series area / line only. Wraps the chart instead of nesting inside it; see `rules/gaps.md`. |
| `defs > linearGradient` | `Area` built-in gradient, or a gradient child + `fill="url(#id)"` | — | — | See `prop-map.md`. |
| `LabelList` on `Bar` / `Area` | `showValue` on `Bar` / `Area` | — | — | Built-in value labels; see `rules/gaps.md`. |
| `LabelList` (other series), `Label` (cartesian), `ErrorBar` (on `Line` / `Scatter`), `Customized`, `ZAxis` | — | — | — | See `rules/gaps.md`. |

## shadcn wrapper (`components/ui/chart.tsx`)

| shadcn | bklit |
|---|---|
| `ChartContainer config className` | Remove. `className` → wrapper `div` or chart root `className`/`aspectRatio`. |
| `ChartConfig` | Keep as a plain object if you like; read `label`/`color` into series props, `rows`, `Legend items`. |
| `ChartTooltip content={<ChartTooltipContent />}` | `ChartTooltip rows={…}` from `@/components/charts/tooltip`. |
| `ChartLegend content={<ChartLegendContent />}` | `Legend items={…}` from `@/components/charts/legend`. |
| `var(--color-<key>)` | The config colour itself, e.g. `var(--chart-1)` (`--color-*` only exists inside `ChartContainer`). |

Full walkthrough: `shadcn-chart.md`.

## Registry slugs this skill installs

`line-chart`, `area-chart`, `bar-chart`, `sparkline`, `composed-chart`, `scatter-chart`, `pie-chart`, `radar-chart`, `ring-chart`, `gauge-chart`, `funnel-chart`, `sankey-chart`, `sunburst-chart`, `y-axis`, `legend`, `reference-area`, `markers`, `deadline`.

`sparkline` is self-contained: it installs `sparkline.tsx` + `sparkline-geometry.ts` (exports `LineSparkline`, `AreaSparkline`, `BarSparkline`, `useSparklineHover`) and only pulls internal plumbing (`chart-context`, `chart-animation`, `utils`) plus `d3-shape` — no grid, axes or tooltip.

Auto-included dependencies: line/area/scatter pull `grid`, `x-axis`, `chart-tooltip`; bar-chart pulls `grid`, `chart-tooltip` and ships `bar-x-axis`/`bar-y-axis`; composed-chart pulls line-chart, area-chart, `y-axis`.
