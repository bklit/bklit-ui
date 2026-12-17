# Overlays and add-ons

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Ask the user to install each with `npx shadcn@latest add @bklit/<item>` unless noted, then read the installed file for the full prop list. All cartesian overlays are **children of the root chart**.

## Legend — `@bklit/legend`

Standalone (outside the chart). Composable: define one item layout; it maps over `items` (`{ label, value, maxValue?, color }[]`).

```tsx
import { Legend, LegendItem, LegendLabel, LegendMarker, LegendValue } from "@/components/charts/legend";

const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

<RingChart data={data} hoveredIndex={hoveredIndex} onHoverChange={setHoveredIndex}>…</RingChart>
<Legend items={data} hoveredIndex={hoveredIndex} onHoverChange={setHoveredIndex}>
  <LegendItem className="flex items-center gap-3">
    <LegendMarker />
    <LegendLabel className="flex-1" />
    <LegendValue />
  </LegendItem>
</Legend>
```

`LegendProgress` adds a bar against `maxValue`. Docs show `LegendItemComponent` — that alias only exists in the monorepo barrel; in an installed project the export is `LegendItem`.

## Markers — `@bklit/markers`

Event callouts on a time axis — or on a vertical `BarChart` whose categories are dates (each badge centres on the bar for that day; plain categories and horizontal bars show no markers). `ChartMarkers` is a **sibling** of `ChartTooltip`, not a child of it; the hover content for markers goes **inside** `ChartTooltip`.

### Incorrect

```tsx
<ChartTooltip>
  <ChartMarkers items={markers} />
</ChartTooltip>
```

### Correct

```tsx
import {
  ChartMarkers,
  MarkerTooltipContent,
  useActiveMarkers,
  type ChartMarker,
} from "@/components/charts/markers";

const markers: ChartMarker[] = [
  { date: new Date("2025-01-05"), icon: "🚀", title: "v1.2.0", description: "New animations" },
];

<LineChart data={data}>
  <Grid horizontal />
  <Line dataKey="users" />
  <ChartMarkers items={markers} />
  <XAxis />
  <ChartTooltip>
    <ActiveMarkers markers={markers} />
  </ChartTooltip>
</LineChart>

// MarkerTooltipContent renders whatever it is given — filter to the hovered date first
function ActiveMarkers({ markers }: { markers: ChartMarker[] }) {
  const active = useActiveMarkers(markers);
  return active.length ? <MarkerTooltipContent markers={active} /> : null;
}
```

## Reference area — `@bklit/reference-area`

Horizontal band between two Y values (target range, threshold). Renders behind series.

```tsx
<ReferenceArea y1={160} y2={220} strokeStyle="dashed" showMarkers />
```

Omit `y1`/`y2` to extend to the plot edge. Also: `x1`/`x2`, `fill`, `fillOpacity`, `pattern`, `axisLabelColor` (tints Y ticks inside the band), `yAxisId`. Works in line, area, bar, scatter, candlestick, composed, and live charts.

On `BarChart`, `x1`/`x2` take a category label (`x1="Feb" x2="Apr"`) or a date on date categories and cover whole bars; `y1`/`y2` stay values. The roles hold on `orientation="horizontal"` too — `y1`/`y2` become a vertical strip and `x1`/`x2` a band of rows.

## Projection line — `@bklit/projection-line`

Dashed forecast from the last data row into the future (line charts). Build the path with `buildProjectionPath` (`mode: "auto" | "target" | "manual"`) from `@/components/charts/projection-utils`.

```tsx
const path = buildProjectionPath({ sourceData: data, seriesKey: "value", mode: "target", horizonPoints: 6, endValue: 301 });

<LineChart data={data}>
  <Line dataKey="value" />
  <LineSeriesTerminalMarker dataKey="value" />
  <ProjectionLine data={path} strokeDasharray="1,4" showEndMarker />
  <XAxis />
</LineChart>
```

Shade the forecast with `areaFill="solid" | "gradient" | "pattern"` (default `"none"`; tune with `areaColor`, `areaOpacity`, `areaFadeBottom`, `areaPattern`, `areaPatternTint`). `target={v}` draws a dashed goal line and rings the point where the forecast crosses it (`showTargetMarker` default true, `targetStroke`, `targetDasharray`). `showGuides` drops dashed verticals from the hand-off and the crossing, and `showEndLabel` (+ `formatEndLabel`) prints the end value:

```tsx
<ProjectionLine data={path} areaFill="gradient" target={230} showGuides />
```

For a dashed tail on **existing** data (incomplete period) use `Line` `dashFromIndex` instead (`Line strokeDasharray` dashes the whole line). Projection and brush zoom are not supported together.

## Band — `@bklit/band` (ships with `@bklit/line-chart`)

Shaded range between two per-row keys (min/max, confidence interval, Bollinger) inside `LineChart` (also `AreaChart` / `ComposedChart`). Place it **before** the `Line`s. It reveals and morphs with the lines and extends the y-domain; `ChartTooltip` adds a `low – high` row (`label`) plus edge dots unless `showInTooltip={false}`. `null` edge values become gaps.

- **Range area chart:** a `Band` with no `Line` — the y-axis fits the band.
- **Range area + line combo:** one `Band` per series with the same `fill` as its `Line` (`strokeWidth={0}` to drop the edges); add matching `Legend` items yourself.
- **Gap fill (actual vs projected, this year vs last year):** `upperKey` = headline series, `lowerKey` = comparison series, `strokeWidth={0}` (the two `Line`s are the edges). Add `negativeFill="var(--chart-negative, var(--color-red-500))"` to colour the stretches where the headline drops below the comparison — the colour flips exactly where the lines cross and reuses `fillType` / `pattern` / opacities. Match the band `curve` to the lines.

```tsx
<LineChart data={data}> {/* rows: { date, value, valueUpper, valueLower } */}
  <Grid horizontal />
  <Band upperKey="valueUpper" lowerKey="valueLower" />
  <Line dataKey="value" />
  <XAxis />
</LineChart>
```

Props: `fill` (default `var(--chart-line-primary)`), `negativeFill` (fill where `upperKey` < `lowerKey`; default one fill), `fillType` (`"solid" | "gradient" | "pattern"`), `fillOpacity` (0.15), `gradientToOpacity`, `pattern`, `stroke`, `strokeWidth`, `strokeDasharray`, `strokeOpacity`, `upperStroke` / `lowerStroke` (override object or `false` to hide), `fadeEdges` (`true | "left" | "right" | { top, right, bottom, left }`), `fadeSize`, `curve`, `yAxisId`, `label` (tooltip row label, default `"lowerKey – upperKey"`), `showInTooltip` (default `true`).

Bollinger: `withBollingerBands(data, { dataKey: "price", period: 20, multiplier: 2 })` (from `@/components/charts/bollinger`) adds `priceUpper` / `priceLower` / `priceSma` (`null` during warm-up; pass `minPeriods: 1` to start at the first row with a partial window). Draw the SMA as a zero-height `<Band upperKey="priceSma" lowerKey="priceSma" fillOpacity={0} strokeDasharray="4,4" lowerStroke={false} />` — `Line` does not skip `null`s.

## Weekends — `@bklit/weekends`

Diagonal-stripe (or solid) shading over weekend spans on date x axes. Renders behind series. Works in line, area, composed, candlestick (time scales — only visible spans draw, so brush zoom is cheap) and `BarChart` with `Date` / `"YYYY-MM-DD"` rows (shades whole columns; `dateKey` picks the field).

```tsx
<Weekends />                         {/* Sat + Sun, muted stripes */}
<Weekends weekendDays={[5, 6]} fillType="solid" />
```

Props: `weekendDays` (`Date#getDay()` numbers, default `[6, 0]`), `fillType` (`"pattern" | "solid"`), `fill` (default `var(--chart-foreground-muted)`), `fillOpacity`, `pattern`, `patternScale`, `align` (`"auto" | "calendar" | "centered"`), `utc`, `minDayWidth`, `dateKey`.

## Deadline — `@bklit/deadline`

Due-date marker: vertical line at `date` plus a region to the right (to `endDate` or the plot edge) that fades out. Default colour `var(--chart-negative)`.

```tsx
<Deadline date={new Date(2026, 9, 15)} label="Due Oct 15" />
<Deadline date={due} fillType="gradient" fadeLength={0.8} />
```

Props: `date`, `endDate`, `color`, `fillType` (`"pattern" | "gradient" | "solid" | "none"`), `fillOpacity`, `gradientToOpacity`, `pattern`, `patternScale`, `fade`, `fadeLength` (0–1), `showLine`, `stroke`, `strokeWidth`, `strokeDasharray`, `label`, `labelPosition`, `labelColor`, `dateKey` (bar charts).

## Trend line — `@bklit/trend-line`

Linear least-squares fit of an existing series, drawn from the first to the last data row. Works inside `LineChart`, `AreaChart`, `BarChart` (vertical and `orientation="horizontal"`), and `ComposedChart`. It is an overlay, not a series — it doesn't add a bar slot or drive the y-domain. Place it **after** the series it fits so it paints on top.

```tsx
import { TrendLine } from "@/components/charts/trend-line";

<BarChart data={data} xDataKey="month">
  <Bar dataKey="revenue" />
  <BarXAxis />
  <TrendLine dataKey="revenue" strokeStyle="gradient" fadeEdges />
</BarChart>
```

Defaults: `strokeStyle="dashed"` (`"solid" | "dashed" | "gradient"`), `strokeDasharray="6,4"`, `stroke` = `var(--chart-line-primary)`, `strokeWidth` 2, `gradientStart` = `stroke`, `gradientEnd` = `var(--chart-5)`, `fadeEdges` false (`true`, `"left"`, `"right"`), `fadeEdgesLength` 15 (% of line length per end), `opacity` 1, `animate` true (fades in, tweens on data change), `yAxisId` for dual scales. The fade is a mask along the line, so it composes with gradient and dashed strokes. Needs at least two numeric points; otherwise renders nothing. `computeLinearRegression` / `computeTrendSegment` from `@/components/charts/trend-line-utils` expose the fit for custom labels (slope, etc.).

## Background — `@bklit/background`

Textured plot fill instead of (or with) `Grid`: `<Background pattern="diagonal-up" />`. Presets (default `diagonal-up`): lines `vertical`, `horizontal`, `diagonal-up`, `diagonal-down` (each with `-dense` or `-sparse` variants), `grid`, dashed `vertical-dashed`, `horizontal-dashed`, `horizontal-dashed-dense`, `grid-dashed`, `grid-dotted`, dots `dots`, `dots-sparse`, `diagonal-dots-up(-sparse)`, `diagonal-dots-down(-sparse)`, circles `circles-dense`, `circles`, `circles-sparse`, tiles `blocks`, `checkerboard-xs`, `checkerboard-sm`, `checkerboard`, `checkerboard-lg`, `checkerboard-inset`, plus `none`. Legacy `diagonal` / `cross` / `accent` still resolve (to `diagonal-up` / `grid` / `diagonal-up`) — don't write them. `radius`, `complement`, `fill`, `dotFill` are deprecated no-ops. The same ids work for `pattern` on `Band`, `ReferenceArea`, `Weekends`, `Deadline`. For pattern fills on series, use `<PatternPreset id preset color />` (`@bklit/patterns`) and `fill="url(#id)"`; `PatternTile` draws custom square tiles. `PatternLines` / `PatternCircles` / `PatternWaves` / `PatternHexagons` are deprecated. Docs: bklit.com/docs/utility/patterns. Edge fades on by default (`fadeHorizontal`, `fadeVertical`). Pattern design choices → **bklit-ui-design**.

## Axes — `@bklit/x-axis`, `@bklit/y-axis`

`XAxis` comes with line/area/scatter/composed/candlestick. `YAxis` must be added separately for line/area/scatter (ask the user to run `npx shadcn@latest add @bklit/y-axis`); `ComposedChart` and `CandlestickChart` already depend on it. Dual scales: give series `yAxisId` and render one `YAxis` per id. Bar charts use `BarXAxis` / `BarYAxis`. On `orientation="horizontal"`, `BarYAxis` lists the categories and `BarXAxis` becomes the value axis (`numTicks`, `formatValue`, `formatLargeNumbers`); `YAxis` renders nothing there.

## Grid — `@bklit/grid`

`<Grid horizontal />` (also `vertical`, `numTicksRows`, `strokeDasharray`). Highlight a baseline with `highlightRowValues={[0]}` (on horizontal bars it draws a vertical line at that value, even with `horizontal={false}`). `shimmer` animates it while loading.

## Brush — `@bklit/brush`

Time-range zoom for `AreaChart` / `LineChart`: a mini chart strip with a draggable selection and handles. Ask the user to run `npx shadcn@latest add @bklit/brush`, then import `ChartBrush` from `@/components/charts/chart-brush` and `ChartBrushLayout` from `@/components/charts/chart-brush-layout`. Docs: bklit.com/docs/utility/brush.

`ChartBrushLayout` wraps the main chart (a render function receiving the layout) and renders `brushStrip` below it. Put `ChartBrush` inside the strip's own simplified chart, and pass the layout's `xDomain` / `xDomainSlotCount` to the main chart:

```tsx
<ChartBrushLayout data={data} enabled height={72}
  brushStrip={(layout) => (
    <AreaChart data={data} animationDuration={0} style={{ aspectRatio: "unset", height: "100%" }}>
      <Area dataKey="value" fillOpacity={0.15} animate={false} showHighlight={false} />
      <ChartBrush initialSelection={layout.brushSelection ?? undefined} onSelectionChange={layout.onBrushSelectionChange} />
    </AreaChart>
  )}>
  {(layout) => (
    <AreaChart data={data} xDomain={layout.xDomain} xDomainSlotCount={layout.xDomainSlotCount} tweenYDomainOnXDomainChange yDomainTween>
      <Grid horizontal />
      <Area dataKey="value" />
      <XAxis />
      <ChartTooltip />
    </AreaChart>
  )}
</ChartBrushLayout>
```

The selection border uses `--chart-brush-border`. Brush zoom and `ProjectionLine` are not supported together.

## Profit / loss, bar depth, stat flow

- `@bklit/profit-loss-line`: `ProfitLossLine` inside `LineChart`, paired with a transparent `Line` for the same `dataKey`; `Grid highlightRowValues={[0]}`.
- `@bklit/bar-depth`: extruded/3D bars on `BarChart` (`BarDepthProvider`, `BarDepthBack`, `BarDepthFront`) — see **bklit-ui-design**.
- `@bklit/chart-stat-flow`: `ChartStatFlow` animated number for stat cards and chart centers.
