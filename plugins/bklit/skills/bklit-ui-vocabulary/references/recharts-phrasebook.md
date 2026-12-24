# Recharts phrasebook: say it in Recharts, get it in Bklit

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Use this when the request is phrased in **Recharts** words: a component
(`<ReferenceLine>`), a prop (`connectNulls`, `barSize`, `syncId`), a Recharts
example name ("the Waterfall example"), or a sentence that mixes them ("a
reference line on my horizontal bar chart"). Find the Recharts name, then answer
with the glossary term and the **Bklit** column. Use the **Status** column to
decide what to tell the user:

- **Direct**: the same thing exists. Say it and name the prop.
- **Workaround**: Bklit gets there differently. Give the Bklit way in one line.
- **None**: Bklit has nothing for it. Say so plainly and give the nearest option. Never invent a prop.

This file covers Recharts 3. Its statuses were checked by rendering each case
in a browser against the Bklit registry (December 2026). For whole-file
migrations, hand off to **bklit-ui-migrate**. For the terms from other
libraries, use [library-crosswalk.md](./library-crosswalk.md).

## The one rule people trip on: axes by role, not by screen

Recharts names props by **screen axis**. Bklit names them by **role**:

- `x1` / `x2` on overlays are always the **category or time** axis.
- `y1` / `y2` and `highlightRowValues` are always **values**.

On ordinary charts the two agree. On horizontal bars they don't. Recharts
`<BarChart layout="vertical">` puts values on `x`, so a value line there is
`<ReferenceLine x={100} />`. In Bklit it is still a *value*, so you write
`<Grid highlightRowValues={[100]} />`, and Bklit draws it vertically for you.

| User says (horizontal bars) | Bklit |
|---|---|
| `<ReferenceLine x={100} />` | `Grid highlightRowValues={[100]}` (vertical line, works with `horizontal={false} vertical`) |
| `<ReferenceArea x1={90} x2={110} />` | `ReferenceArea y1={90} y2={110}` (vertical strip) |
| `<ReferenceArea y1="Feb" y2="Apr" />` | `ReferenceArea x1="Feb" x2="Apr"` (band of rows) |
| `<XAxis type="number" />` | `BarXAxis` (value axis on horizontal bars: `numTicks`, `formatValue`) |
| `<YAxis type="category" dataKey="name" />` | `BarYAxis` |

## Charts

| Recharts | Term | Bklit | Status |
|---|---|---|---|
| `<LineChart>` | Line chart | `LineChart` + `Line` (date x axis) | Direct |
| `<AreaChart>` | Area chart | `AreaChart` + `Area` (date x axis) | Direct |
| `<BarChart>` | Bar chart | `BarChart` + `Bar` + `BarXAxis` | Direct |
| `<BarChart layout="vertical">` | Horizontal bar chart | `BarChart orientation="horizontal"` + `BarYAxis` (categories) + `BarXAxis` (values) | Direct (the naming is inverted) |
| `<ComposedChart>` | Composed chart | `ComposedChart`; bars inside it are `SeriesBar` | Direct |
| `<ScatterChart>` | Scatter plot | `ScatterChart` + `Scatter` (x is a date scale; numeric x → `formatXLabel`) | Workaround for numeric x |
| `<PieChart>` + `<Pie>` + `<Cell>` | Pie / donut | `PieChart data` + one `PieSlice` per row; `innerRadius` makes a donut | Direct |
| `<RadarChart>` | Radar chart | `RadarChart` (values normalised to 0–100) | Direct |
| `<RadialBarChart>` | Radial bar / progress rings | `RingChart` (progress), `RadialChart` (bars around a cycle), `Gauge` (one value) | Direct |
| `<FunnelChart>` | Funnel | `FunnelChart data` | Direct |
| `<Sankey>` | Sankey | `SankeyChart` (same nodes/links shape) | Direct |
| `<SunburstChart>` | Sunburst | `SunburstChart` | Direct |
| `<Treemap>` | Treemap | `TreemapChart` (one root node; leaves use `value`) | Direct |
| "Tiny" line / area / bar chart | Sparkline | `LineSparkline`, `AreaSparkline`, `BarSparkline` | Direct |
| `<ResponsiveContainer>` | Responsive container | Built in: size the parent or set `aspectRatio` | Direct |

## Series props

| Recharts | Term | Bklit | Status |
|---|---|---|---|
| `Line dot` / `dot={false}` | Point marker | `showMarkers` (off by default) + `markers` style | Direct |
| `Line strokeDasharray` | Dashed line | `Line strokeDasharray` (whole line). Dashed tail only: `dashFromIndex={n}` (+ `dashArray`) | Direct |
| `Line connectNulls` / `Area connectNulls` | Gap handling | `connectNulls` on `Line` / `Area`. Defaults differ: Recharts `false` (gaps), Bklit `true` (join), so a Recharts chart without the prop needs `connectNulls={false}` | Direct (mind the default) |
| `Line type="monotone"` etc. | Curve / interpolation | `curve={curveMonotoneX}` from `d3-shape` | Direct |
| `Area dataKey={[low, high]}` | Range band | `Band lowerKey upperKey` | Direct |
| `Area stackId` | Stacked area | `AreaChart stacked` (one stack per y-axis, child order, negatives stack down). Several stack groups on one axis or stacking in `ComposedChart`: none | Direct |
| `stackOffset="expand"` | Percent stacking | `AreaChart stacked stackOffset="expand"` (0–1; `YAxis formatValue` for %). Bars: convert rows to percentages | Direct (areas) / Workaround (bars) |
| `stackOffset="wiggle"` / `"silhouette"` | Streamgraph | — | None |
| `Bar stackId` | Stacked bar | `BarChart stacked` (one stack group; negatives stack below zero) | Direct |
| `Bar minPointSize` | Minimum bar height | `Bar minBarHeight` | Direct |
| `Bar radius` | Rounded bars | `Bar lineCap` (`"round"`, `"butt"` or px) | Direct |
| `barSize` | Bar width | `BarChart barWidth` (px); prefer `barGap` | Direct |
| `barCategoryGap` / `barGap` | Band padding | `BarChart barGap` (fraction of the slot) / `Bar groupGap` (px) | Direct (different units) |
| `Bar background` | Bar track | — for classic bars. `BarColumnTrack` only fills the empty space above `BarSquares` columns | None (classic bars) |
| `Bar dataKey={[low, high]}` | Range / floating bar | `Bar baseKey="low" dataKey="high"` (split array values into two keys). Tooltip shows `dataKey`; use `ChartTooltip rows` for the range. Ranged stacked bars: none (`baseKey` is ignored when `stacked`) | Direct |
| `Bar shape` / `activeBar` / custom `shape` | Custom mark | — | None. Keep Recharts |
| `Bar fill="url(#pattern)"` | Pattern fill | `Bar fill="url(#id)"` (see-through), or `Bar pattern="url(#id)"` over a solid `fill` | Direct |
| `Bar stroke` (outline) | Inside stroke | `Bar insideStrokeWidth` (+ `insideStroke`) draws inside the edge | Direct |
| `Cell fill` (bars) | Per-bar color | `Bar colorKey`: put the color on each row. Rows without one use `fill` | Direct |
| `Scatter` with `<ZAxis>` | Bubble size | — | None. `Scatter radius` is fixed per series |
| `yAxisId` (any series) | Dual axis | `yAxisId` + `YAxis orientation="right" yAxisId` | Direct |
| `label` / `<LabelList>` on Bar or Area | Data label | `Bar showValue` / `Area showValue` | Direct |
| `<LabelList>` on Line or Scatter | Data label | — | None. Use the tooltip or `Legend` values |
| `isAnimationActive={false}` | Enter animation | `animate={false}` | Direct |

## Axes, grid and tooltip

| Recharts | Term | Bklit | Status |
|---|---|---|---|
| `<CartesianGrid>` | Grid | `Grid` (`horizontal`, `vertical`; solid = `strokeDasharray="0"`) | Direct |
| `<XAxis>` (time) | Axis | `XAxis` (`numTicks`) | Direct |
| `<XAxis>` (bar categories) | Category axis | `BarXAxis` | Direct |
| `XAxis tickFormatter` | Tick label format | `XAxis labels={rows.map(fmt)}`; `ScatterChart formatXLabel` | Workaround |
| `XAxis angle` / `interval` | Rotated / thinned ticks | `BarXAxis maxLabels`, `XAxis numTicks` | Workaround (no rotation) |
| `<YAxis tickFormatter>` | Tick label format | `YAxis formatValue` | Direct |
| `<YAxis domain>` | Fixed domain | `valueDomain` on `BarChart`; `yDomains` on `ComposedChart`; `yScaleDomainMax` on line | Clean on bar and composed; max only on line |
| Axis `label` (axis title) | Axis title | — | None. Put the title outside the chart |
| Several `<XAxis>` | Multiple x axes | — | None |
| `<Tooltip>` / `content` | Tooltip | `ChartTooltip` (`rows`, `content`) | Direct |
| `Tooltip cursor` | Crosshair | `ChartTooltip showCrosshair` | Direct |
| `useActiveTooltipDataPoints`, `useActiveTooltipLabel`, `useIsTooltipActive` | Hover state | `useChart().tooltipData` | Direct |
| `<Legend>` | Legend | `Legend` + `LegendItem` / `LegendMarker` / `LegendLabel` (HTML, outside the chart) | Direct |
| `Legend onClick` to hide a series | Interactive legend | `Legend hoveredIndex` / `onHoverChange` for highlight; hiding is your own state | Workaround |
| `<Brush>` | Brush | `ChartBrushLayout` + `ChartBrush` (line / area with dates) | Workaround (not on bars) |
| `syncId` | Synchronized charts | — | None |

## Reference lines, areas and dots

| Recharts | Term | Bklit | Status |
|---|---|---|---|
| `<ReferenceLine y={v} />` | Reference line | `Grid highlightRowValues={[v]}` | Direct |
| `<ReferenceLine y={v} label="Target" />` | Labelled reference line | Custom `useChart` layer (see the Markers docs, "Simple custom marker") | Workaround |
| `<ReferenceLine x={date} label="Launch" />` | Event marker | `ChartMarkers items={[{ date, icon, title }]}` | Direct |
| `<ReferenceLine x={date} />` | Date line | `Deadline date fillType="none"` | Direct |
| `<ReferenceLine x="Mar" />` (bar chart) | Category highlight | `ReferenceArea x1="Mar" x2="Mar"` shades that bar | Workaround (a band, not a thin line) |
| `<ReferenceLine x={date} />` on a bar chart with date categories | Event marker / date line | `ChartMarkers` (centred on the bar) or `Deadline` | Direct |
| `ReferenceLine segment` | Line segment | Custom `useChart` layer | Workaround |
| Goal line a forecast should hit | Projection target | `ProjectionLine target={v}` | Direct |
| `<ReferenceArea y1 y2 />` | Reference area | `ReferenceArea y1 y2` | Direct |
| `<ReferenceArea x1 x2 />` (time) | Reference area | `ReferenceArea x1 x2` (dates) | Direct |
| `<ReferenceArea x1="Feb" x2="Apr" />` (bar chart) | Reference area | `ReferenceArea x1="Feb" x2="Apr"` (covers whole bars) | Direct |
| `<ReferenceDot x y />` | Reference dot | `ChartMarkers` at that date (an icon pin, not an x/y dot) | Workaround |
| `<ErrorBar dataKey="error">` inside `<Bar>` | Error bars | `<BarWhisker lowKey="low" highKey="high" />` after the `Bar`. Precompute `low = value − error`, `high = value + error` (a `[down, up]` error: `value − down`, `value + up`). `width` (px) → `capWidth` (fraction of the bar) | Workaround (offsets become two keys) |
| `<ErrorBar>` on stacked bars, `Line` or `Scatter` | Error bars | — (`BarWhisker` is `BarChart` only, not when `stacked`) | None. Nearest on a line: `Band` |

## Composition and internals

| Recharts | Term | Bklit | Status |
|---|---|---|---|
| `<Customized>`, `<Layer>` | Custom layer | Any child component that reads `useChart()` | Direct |
| `useXAxisScale`, `useYAxisScale`, `usePlotArea`, `useChartWidth` | Chart context | `useChart()` → `xScale`, `yScale`, `innerWidth`, `innerHeight`, `width`, `margin` | Direct |
| `ZIndexLayer` | Layer order | Fixed slots: grid → underlays → series → overlays | Workaround |
| Shapes (`Rectangle`, `Sector`, `Curve`, `Dot`, `Symbols`, …) | Primitives | Plain SVG and `d3-shape` inside a custom layer | None |
| `RechartsThemeProvider`, palettes | Theme | CSS variables `--chart-*` | Direct |
| `patterns` / `<pattern>` | Pattern fill | `PatternPreset` + `fill="url(#id)"`, `Background` | Direct |
| `<linearGradient>` fills | Gradient fill | `Area` gradient (default), or `fill="url(#id)"` | Direct |

## Recharts example names

People often point at a gallery example. Map the name:

| Example | Bklit |
|---|---|
| Simple / Tiny / Multi-series Line | `LineChart`; Tiny → `LineSparkline` |
| Dashed Line Chart | `Line strokeDasharray` |
| Biaxial Line / Bar Chart | `yAxisId` + right `YAxis` |
| Line Chart With Reference Lines | `Grid highlightRowValues`, `ChartMarkers`, `Deadline` |
| Line Chart Connect Nulls | `connectNulls` (default) vs `connectNulls={false}` for gaps |
| Synchronized charts | None (`syncId`) |
| Highlight And Zoom | `ChartBrush` |
| Stacked / Percent Area | `AreaChart stacked` / `stackOffset="expand"` |
| Area Chart Connect Nulls | `Area connectNulls={false}` for gaps |
| Ranged Area / Banded Chart | `Band` |
| Area Chart Fill By Value | `ProfitLossLine` |
| Stacked Bar / Stacked By Sign | `BarChart stacked` |
| Positive and Negative Bar | negative values work as-is; `highlightRowValues={[0]}` |
| Bar Chart With Min Height | `minBarHeight` |
| Bar with pattern fill | `PatternPreset` + `Bar fill="url(#id)"` or `Bar pattern="url(#id)"` |
| Stacked Bar Chart with Horizontal Line | `BarChart stacked` + `highlightRowValues` |
| Population Pyramid | Horizontal bars with negative values |
| Waterfall | `waterfallData` + `Bar baseKey` / `colorKey` (docs: bklit.com/docs/components/waterfall-chart) |
| Ranged Bar | `Bar baseKey` |
| Box Plot | `boxPlotData` + `BarWhisker` + `Bar baseKey` + `BarTick` (docs: bklit.com/docs/components/box-plot-chart). Its mean `Scatter` → `BarTick valueKey="boxMean"` |
| Timeline | `GanttChart` |
| Candlestick | `CandlestickChart` |
| Brush Bar Chart | None (brush is line / area only) |
| Line Bar Area Composed | `ComposedChart` |
| Scatter And Line Of Best Fit | `TrendLine` |
| Bubble / Three Dim Scatter | None (no `ZAxis`) |
| Two Level Pie | `SunburstChart` |
| Straight Angle Pie | `startAngle` / `endAngle` |
| Pie With Needle | `Gauge needle` |
| Pie with padding / rounded corners | `padAngle`, `cornerRadius` |
| Treemap (any) | `TreemapChart` + `TreemapBreadcrumb` for the nested one |
