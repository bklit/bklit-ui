# Gaps: Recharts features bklit does not have

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

bklit charts are opinionated. When a Recharts feature has no bklit prop, **do not invent one** — TypeScript will reject it at best, and at worst an unknown prop is silently ignored and the chart looks wrong. Pick the documented workaround (after asking the user) or keep that chart on Recharts.

Classification used by the Step 1 inventory in SKILL.md:

- **clean** — direct mapping.
- **needs-workaround** — convertible with a data reshape or visual compromise. Ask first.
- **keep-recharts** — leave the chart on Recharts; the project keeps the `recharts` dependency.

---

## Categorical x on Line / Area / Composed / Scatter — needs-workaround

bklit time-series charts convert `row[xDataKey]` with `new Date(value)`. `"January"`, `"Q1"`, `"Chrome"` become `Invalid Date`.

Incorrect:

```tsx
<LineChart data={data} xDataKey="month" xType="category">  {/* no such prop */}
```

Correct — either map categories to real dates (labels then read `"Jan 1"`, tooltip `"Mon, Jan 1"`):

```tsx
const rows = data.map((d, i) => ({ ...d, date: new Date(2024, i, 1) }));
<LineChart data={rows}>…<XAxis /></LineChart>
```

…or, if the category labels matter, render the series as a `BarChart`, or keep Recharts for that chart.

## Numeric x (`XAxis type="number"`) — needs-workaround

The x scale is a time scale over `new Date(value)`. Numbers are treated as epoch ms, so **positions stay proportional** but `XAxis` labels, the x-axis pill and the panel title render as dates. On `ScatterChart`, `formatXLabel={(d) => String(d.getTime())}` turns the axis labels back into the numbers (checked in the browser); the tooltip still needs the pattern below.

Incorrect:

```tsx
<ScatterChart data={people} xDataKey="height" xScale="linear">
  <XAxis tickFormatter={(v) => `${v} cm`} />
```

Correct — keep the numbers, hide the date chrome, show x yourself:

```tsx
"use client";

import { Grid } from "@/components/charts/grid";
import { Scatter, ScatterChart } from "@/components/charts/scatter-chart";
import { ChartTooltip } from "@/components/charts/tooltip";
import { YAxis } from "@/components/charts/y-axis";

// Sorted by x: hover uses a bisector over the x values.
const people = [
  { height: 158, weight: 54 },
  { height: 165, weight: 61 },
  { height: 171, weight: 68 },
].sort((a, b) => a.height - b.height);

export function HeightWeight() {
  return (
    <div className="w-full">
      <ScatterChart className="h-[320px]" data={people} xDataKey="height">
        <Grid horizontal />
        <Scatter dataKey="weight" fill="#0ea5e9" />
        <YAxis formatValue={(v) => `${v} kg`} />
        <ChartTooltip
          content={({ point }) => (
            <div className="px-3 py-2 text-xs">
              {String(point.height)} cm · {String(point.weight)} kg
            </div>
          )}
          showDatePill={false}
        />
      </ScatterChart>
      <div className="flex justify-between px-12 text-muted-foreground text-xs">
        <span>{people[0]?.height} cm</span>
        <span>{people.at(-1)?.height} cm</span>
      </div>
    </div>
  );
}
```

Recharts `<Scatter data={…}>` per-series arrays must be merged into the root `data` (one row per x with one key per series). Bubble size (`ZAxis`) is not supported → keep Recharts. If the user needs a real numeric axis with ticks, keep Recharts.

## Area stacking beyond one stack per axis — needs-workaround

Plain area stacking maps directly: every `<Area stackId="a">` → `AreaChart stacked`, and `stackOffset="expand"` → `stackOffset="expand"` (see `prop-map.md`). What is still missing:

- **Several stack groups** (`stackId="a"` + `stackId="b"` on the same axis). `stacked` stacks **every** `Area` on an axis in child order. Areas on different `yAxisId`s stack separately, which covers two groups only when they also use two axes.
- **Stacking inside `ComposedChart`**. Only `AreaChart` has `stacked`; `ComposedChart stacked` stacks `SeriesBar`s, not `Area`s.
- **`stackOffset="wiggle"` / `"silhouette"`** (streamgraph). Only `"none"` and `"expand"`.
- **Mixed stacked and unstacked areas** in one chart (an `Area` without `stackId` next to stacked ones).

Incorrect:

```tsx
<AreaChart data={rows} stacked>
  <Area dataKey="a" stackId="1" />
  <Area dataKey="b" stackId="2" />   {/* stackId is not a bklit prop — both stack together */}
</AreaChart>
```

Correct: ask the user. Either stack everything (one group), put each group on its own `yAxisId`, split into two charts, or keep Recharts. For an unstacked overlay line on top of a stack, precompute it and draw it with `ComposedChart` + `Line` in a second chart, or keep Recharts.

## Multiple bar stack groups — needs-workaround

Incorrect: `<Bar stackId="a" />` + `<Bar stackId="b" />` mapped to `stacked` (it stacks **everything**), or inventing `stackGroup`.

Correct: one `BarChart stacked` per group side by side, a grouped (unstacked) chart, or keep Recharts.

## Range bars, waterfalls, per-bar `Cell` colours — clean in `BarChart`

These are **not** gaps any more. `Bar baseKey` draws a floating bar from `row[baseKey]` to `row[dataKey]`; `Bar colorKey` reads a per-bar fill from the row (rows without a string there use `fill`).

Incorrect:

```tsx
<Bar dataKey={["low", "high"]} />          {/* dataKey is one key */}
<Bar dataKey="v">{rows.map((r) => <Cell fill={r.fill} />)}</Bar>  {/* no Cell children */}
```

Correct:

```tsx
<Bar baseKey="low" dataKey="high" />       {/* rows without a numeric base start at 0 */}
<Bar colorKey="fill" dataKey="v" />        {/* colour lives on the row */}
```

- **`dataKey` returning `[lo, hi]`, or rows holding a `[lo, hi]` array** → split it into two keys on each row, then `baseKey` + `dataKey`.
- **Waterfall** (running totals, an invisible stacked "base" bar, or `[low, high]` + `Cell`) → `waterfallData(rows, { valueKey, totalKey, colors })` from `@/components/charts/waterfall` (installed with `@bklit/bar-chart`) + `<Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" />`. Drop the transparent base bar and the `stackId`. Totals are rows with `total: true`: with a value they set the running total, without one they show it.
- **Tooltip**: shows `dataKey`'s value (the high end, or the running total). Use `ChartTooltip rows` for the range or the change, and `dotColor` to match per-bar colours.
- Horizontal (`orientation="horizontal"`) works too.

Still gaps:

- **Ranged stacked bars** — `baseKey` is ignored when the chart is `stacked` (needs-workaround: unstack, or keep Recharts).
- **Range bars or `Cell` in `ComposedChart`** — `SeriesBar` has neither prop. Use `BarChart` if x is categorical, or keep Recharts.
- **Error bars and box plots** — see the next section.

## Box plots and `ErrorBar` — clean in `BarChart`

These are **not** gaps any more. `BarWhisker` draws a line from `row[lowKey]` to `row[highKey]` on each bar, with caps and optional outlier dots. `BarTick` draws a line across each bar at `row[valueKey]`. `boxPlotData(rows)` turns raw samples into the box plot keys. All three come with `@bklit/bar-chart` (`@/components/charts/bar-whisker`, `@/components/charts/box-plot`).

Incorrect:

```tsx
<Bar dataKey="rate"><ErrorBar dataKey="margin" /></Bar>   {/* no ErrorBar child */}
<BarWhisker lowKey="margin" highKey="margin" />          {/* keys are ends, not offsets */}
<Bar dataKey="min" fill="none" stackId="box" />          {/* no stacked box plot trick */}
```

Correct:

```tsx
// rows: { variant, rate, margin } -> add the ends first
const data = rows.map((r) => ({ ...r, low: r.rate - r.margin, high: r.rate + r.margin }));
<Bar dataKey="rate" />
<BarWhisker lowKey="low" highKey="high" />              {/* after the Bar: drawn on top */}

// rows: { endpoint, values: number[] }
const data = boxPlotData(rows);
<BarWhisker lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" />  {/* before the Bar: behind the box */}
<Bar baseKey="boxQ1" dataKey="boxQ3" lineCap={4} />
<BarTick valueKey="boxMedian" />
```

- **Child order is paint order**: `BarWhisker` before the `Bar` tucks the line behind the box; after it draws over the bar.
- **Five numbers already computed** (`min`, `q1`, `median`, `q3`, `max`) → skip `boxPlotData` and pass your keys. Drop the stacked difference bars and every whisker / median `shape`.
- **Mean dot** (Recharts' `Scatter` + `ZAxis` in its box plot example) → `<BarTick valueKey="boxMean" strokeDasharray="3 2" />`. There is no dot mark.
- **Tooltip**: shows `dataKey`'s value (Q3, or the bar value). Use `ChartTooltip rows` for the five numbers or the interval.
- The value domain widens to whisker and tick keys and to outliers.

Still gaps:

- **`ErrorBar` on stacked bars** — `BarWhisker` and `BarTick` are not drawn when `stacked` (needs-workaround: unstack, or keep Recharts).
- **`ErrorBar` or a box plot in `ComposedChart`** — `SeriesBar` has no whiskers. Rebuild as a `BarChart` if x is categorical (box plots always are).
- **`ErrorBar` on `Line` / `Scatter`** — keep-recharts. Nearest: `Band lowerKey upperKey` around a line, which shades the interval instead of drawing whiskers.

## Fixed y domain / negative values — needs-workaround

There is no `yDomain`/`domain` prop on `LineChart` / `AreaChart` / `ScatterChart` (`ComposedChart` has `yDomains`, see below). `BarChart` takes `valueDomain={[min, max]}`, where either end can be `"auto"`, so a fixed domain on a bar chart is clean. `LineChart yScaleDomainMax={v}` fixes the top only (the domain becomes `[0, v × 1.1]`). Line/Area/Composed use `[0, max × 1.1]` (niced) for non-negative data and `[min − 5 %, max + 5 %]` when any value is negative. Without `valueDomain`, `BarChart` includes 0 and stretches below it when any value is negative, so negative bars render downward (grouped bars and `BarLollipop`; check stacked negatives visually). `ScatterChart` always uses `[0, max × 1.1]`, so **negative points do not render correctly**.

Incorrect:

```tsx
<YAxis domain={[0, 100]} />           {/* ignored concept — no domain prop */}
<LineChart yDomain={[0, 100]}>        {/* no such prop */}
```

Correct: accept the auto domain (usually fine), or for a percentage chart accept that the top is `max × 1.1`. When the domain really matters, switch to `ComposedChart` and pass `yDomains={{ left: [0, 100] }}` (keyed by `yAxisId`; a function `([min, max]) => [...]` adjusts the auto domain). Hoist the object. Negative bars (profit/loss) convert cleanly: `BarChart` with `Grid highlightRowValues={[0]}`, or `BarLollipop` for a diverging ranking. Negative scatter points: keep Recharts.

## X tick formatting and angled ticks — needs-workaround

`XAxis` labels are fixed `"MMM d"` (`en-US`). `BarXAxis`/`BarYAxis` print the category string. No `tickFormatter`, `angle`, `interval="preserveStartEnd"`.

Incorrect: `<XAxis tickFormatter={(d) => format(d, "MMM yyyy")} />`

Correct: for bar charts, reformat the category in the data (`month.slice(0, 3)`). For time charts, accept `"MMM d"`, or pass `XAxis labels={rows.map((r) => format(r.date, "MMM yyyy"))}` (strings aligned with the data rows for the displayed ticks; read `x-axis.tsx` to confirm alignment for your tick mode). `ScatterChart formatXLabel` formats scatter x labels. `numTicks` (time) and `maxLabels` (bars) control density. Keep Recharts if angled ticks are a requirement.

## Data labels (`LabelList`, `<Label>` on cartesian series, series `label` prop) — needs-workaround

Incorrect: `<Bar dataKey="value" showLabels />` / `<Bar dataKey="value"><LabelList dataKey="value" position="top" /></Bar>`

Correct: bars and areas have value labels built in.

- `Bar showValue` prints each value inside its bar when it fits. Tune it with `valueLabelFormatter={(v) => …}`, `valueLabelPosition="top" | "center" | "bottom"` (default `"center"`), `valueLabelOrientation="auto" | "horizontal" | "vertical"`, `valueLabelColor` (default `"white"`) and `valueLabelClassName`. Labels sit **inside** the bar; Recharts `position="top"` outside the bar has no exact match.
- `Area showValue` labels points along the area, thinned to fit (`valueLabelMinCount` 2, `valueLabelMaxCount`, `valueLabelFormatter`, `valueLabelColor`, `fadeValueLabels`).
- Line, scatter and composed `SeriesBar` have no value labels: rely on `ChartTooltip`, or put values in a `Legend` with `LegendValue`.

On pies/rings, a centre `<Label>` maps to `PieCenter`/`RingCenter` (clean). `FunnelChart` has built-in labels. Treat `LabelList` on `Bar`/`Area` as clean; on other series it stays needs-workaround.

## `syncId` — needs-workaround

No cross-chart hover sync. Drop `syncId` (each chart hovers independently) or keep Recharts if synced crosshairs are a requirement.

## `Brush` — needs-workaround

Install `@bklit/brush` (`ChartBrush`, `ChartBrushLayout`). It works on time-series `AreaChart` / `LineChart`, so a Recharts brush over a category axis still needs dates first. The structure changes: Recharts nests `<Brush>` inside the chart, while Bklit wraps the main chart in `ChartBrushLayout` and renders a separate mini chart in `brushStrip` with `ChartBrush` inside it:

```tsx
<ChartBrushLayout data={data} enabled height={72}
  brushStrip={(layout) => (
    <AreaChart data={data} animationDuration={0} style={{ aspectRatio: "unset", height: "100%" }}>
      <Area dataKey="value" animate={false} showHighlight={false} />
      <ChartBrush initialSelection={layout.brushSelection ?? undefined} onSelectionChange={layout.onBrushSelectionChange} />
    </AreaChart>
  )}>
  {(layout) => (
    <AreaChart data={data} xDomain={layout.xDomain} xDomainSlotCount={layout.xDomainSlotCount} tweenYDomainOnXDomainChange yDomainTween>
      …
    </AreaChart>
  )}
</ChartBrushLayout>
```

Recharts `startIndex` / `endIndex` have no direct prop; start with the full range (or set `initialSelection` from the installed `chart-brush.tsx` types). Brush and `ProjectionLine` can't be combined.

## `ReferenceLine` / `ReferenceDot` — needs-workaround

Incorrect: `<ReferenceLine y={0} />` imported from bklit (no such export).

Pick the replacement by axis and by what the line means. Docs: Callout (bklit.com/docs/utility/callout), Markers (bklit.com/docs/utility/markers), Deadline (bklit.com/docs/utility/deadline), Grid (bklit.com/docs/utility/grid).

| Recharts | Bklit | Slug |
|---|---|---|
| `ReferenceLine x={date} label="Launch"` (an **event** on the time axis) | `ChartMarkers items={[{ date, icon, title: "Launch" }]}` — icon badge above the plot, dashed guide line, title in the tooltip via `useActiveMarkers` + `MarkerTooltipContent` | `markers` |
| `ReferenceLine x={date}` as a **plain line** (optionally with a text label) | `Deadline date={d} fillType="none" label="…" color="…"` — keeps the label as text beside the line; `strokeDasharray`, `strokeWidth`, `strokeOpacity` (default 0.5) map across. Pass `color` (default is red `--chart-negative`). Also works on `BarChart` with date categories (`dateKey`) | `deadline` |
| `ReferenceLine` / `ReferenceArea` on a `BarChart` | See **On `BarChart`** below — bklit keeps `x` = category and `y` = value in both orientations | `markers`, `reference-area` |
| `ReferenceLine y={v}` (no label) | `Grid horizontal highlightRowValues={[v]}` — style with `highlightRowStroke`, `highlightRowStrokeDasharray`, `highlightRowStrokeWidth`; add `strokeOpacity={0}` if the chart had no grid | `grid` |
| `ReferenceLine y={v}` used as a **goal** a forecast should reach | `ProjectionLine target={v}` (rings the crossing; `showGuides` adds dashed verticals) | `projection-line` |
| `ReferenceLine y={v} label="Target"`, `segment`, or custom `label` content | A small custom layer with `useChart` (below) | — |
| `ReferenceDot x y` (with or without a `Label`) | `ChartCallout x={x} y={y} label="…"` — marker on the point, leader line, label. Use `dataKey` instead of `y` to snap to a series. `label` is required; without one in the original, ask or use the formatted value | `chart-callout` |

Choosing between markers and a line for `x`: if the original has a `label` naming an event (release, incident, campaign) or several lines on different dates, use `ChartMarkers` — that is what the Markers page is for. If it marks a boundary (today, cut-off, due date), use `Deadline fillType="none"`. `ChartMarkers` requires `icon`; ask the user or default to a small glyph/emoji. Markers sit above the plot, so keep `margin.top` ≥ `size / 2 + 8`.

Custom layer (the Markers docs' "Simple custom marker" pattern). `useChartStable()` (or `useChart()` if you need hover state) gives `xScale`, `yScale`, `innerWidth`, `innerHeight`; set `__isPostOverlay = true` so content in the margin isn't clipped, and keep `pointerEvents: "none"`:

```tsx
import { chartCssVars, useChartStable } from "@/components/charts/chart-context";

function ValueLine({ value, label }: { value: number; label?: string }) {
  const { yScale, innerWidth } = useChartStable();
  const y = yScale(value) ?? 0;
  return (
    <g style={{ pointerEvents: "none" }}>
      <line x1={0} x2={innerWidth} y1={y} y2={y} stroke={chartCssVars.foregroundMuted} strokeDasharray="4,4" />
      {label ? (
        <text x={innerWidth} y={y - 4} textAnchor="end" fontSize={11} fill={chartCssVars.foregroundMuted}>
          {label}
        </text>
      ) : null}
    </g>
  );
}
ValueLine.__isPostOverlay = true;
```

**On `BarChart`.** Bklit names the props by role, not by screen axis: `x1`/`x2` are always **categories** (labels like `"Feb"`, or dates on date categories) and `y1`/`y2`/`highlightRowValues` are always **values**. So nothing gets swapped when the bars turn horizontal. Recharts names the screen axis instead, so with `layout="vertical"` (horizontal bars) its `x` props are values and its `y` props are categories, and you swap them when you map:

| Recharts | Vertical bars (`BarChart`) | Horizontal bars (`layout="vertical"` → `orientation="horizontal"`) |
|---|---|---|
| Value line | `ReferenceLine y={v}` → `Grid highlightRowValues={[v]}` | `ReferenceLine x={v}` → `Grid highlightRowValues={[v]}` (drawn vertically; works with `horizontal={false} vertical`) |
| Value band | `ReferenceArea y1 y2` → `ReferenceArea y1 y2` | `ReferenceArea x1 x2` → `ReferenceArea y1 y2` |
| Category range | `ReferenceArea x1="Feb" x2="Apr"` → `ReferenceArea x1="Feb" x2="Apr"` (covers whole bars) | `ReferenceArea y1="Feb" y2="Apr"` → `ReferenceArea x1="Feb" x2="Apr"` |
| One category | `ReferenceLine x="Mar"` → `ReferenceArea x1="Mar" x2="Mar"` (shades that bar's slot), or a custom layer for a thin line at `barScale("Mar") + bandWidth / 2` | `ReferenceLine y="Mar"` → `ReferenceArea x1="Mar" x2="Mar"` |
| Event on a date category | `ReferenceLine x="2024-01-03" label` → `ChartMarkers` (centred on that bar; needs date categories) | — (markers are skipped on horizontal bars) |
| Date boundary | `Deadline date fillType="none"` (date categories; sits on the slot's leading edge) | — |
| Value axis | `YAxis` | `XAxis type="number"` → `BarXAxis` (`numTicks`, `formatValue`); `YAxis` renders nothing here |

`ChartMarkers` and `Deadline` match date categories by calendar day and skip plain categories (`"Jan"`). Markers need `margin.top` room just as on time charts.

`ReferenceArea` itself maps cleanly (`x1`, `x2`, `y1`, `y2`).

## Null values / `connectNulls` — mind the default

`Line` and `Area` take `connectNulls` (the same prop name), but the **defaults differ**: Recharts defaults to `false` (a gap at every `null`), bklit defaults to `true` (the curve joins across it).

Incorrect: dropping the prop on a Recharts chart that never set it. The gaps disappear and the curve joins across missing data.

Correct:

| Recharts | bklit |
|----------|-------|
| no `connectNulls` (gaps) | `connectNulls={false}` on every `Line` / `Area` whose data has `null`s |
| `connectNulls` / `connectNulls={true}` | drop the prop (default) |

Missing values are `null`, `undefined` or `NaN`. The tooltip leaves out the row and dot of a series with no value at the hovered point. On a stacked `AreaChart` a missing value counts as 0 for the series stacked above it. When joining, the default `curveNatural` can overshoot; `curveMonotoneX` keeps the join between the neighbours.

## `layout="vertical"` on Line / Area / Composed — keep-recharts

Only `BarChart` has `orientation`. Remember the inversion: Recharts `layout="vertical"` = bklit `orientation="horizontal"`.

## Custom renderers: `shape`, `Customized`, `ErrorBar` on lines / scatter, `ZAxis`, Sankey `node`/`link`, `activeShape` functions — keep-recharts

Incorrect: passing `shape={<CustomBar />}` or `renderShape` to a bklit series.

Correct: keep that chart on Recharts (or redesign with bklit's built-ins: `Bar lineCap`, `Bar pattern="url(#pattern)"`, `PieSlice hoverEffect`). A `shape` that only draws box plot whiskers or a median line is not custom: see "Box plots and `ErrorBar`".

## Pie: nested rings / slice labels — needs-workaround

One `PieChart` renders one ring. Two `<Pie>`s (inner/outer) → `SunburstChart` (hierarchical data) or keep Recharts. `label`/`labelLine` on `Pie` → `PieCenter` + `Legend`.

## Treemap: data shape and custom `content`

`TreemapChart` takes one root node, not an array, and reads `name` and `value`.

Incorrect:

```tsx
<TreemapChart aspectRatio={4 / 3} data={rows} dataKey="size" />
```

Correct:

```tsx
const data = {
  name: "Storage",
  children: rows.map((group) => ({
    name: group.name,
    children: group.children.map(({ name, size }) => ({ name, value: size })),
  })),
};

<TreemapChart className="h-80" data={data}>
  <TreemapBreadcrumb />
  <TreemapGroups />
  <TreemapCells />
  <TreemapLabels />
  <TreemapTooltip />
</TreemapChart>
```

A custom `content` renderer is needs-workaround. When it only prints the name and value, `TreemapLabels` and `TreemapGroups` replace it. When it draws anything else (icons, buttons, images), ask before you drop it. An `onClick` on single cells has no equivalent either; clicking opens the group the cell belongs to.

## Click handlers — needs-workaround

No `onClick` on `Bar`/`Line`/`Area`/`Scatter`. Use `onHoverChange` + `hoveredIndex` on `PieChart`/`RingChart`/`RadarChart`/`FunnelChart`/`RadialChart`/`SunburstChart` (sunburst and treemap have `focusId` / `onFocusChange` for drill-down), `ChartMarkers` items (`onClick`, `href`), or keep Recharts for drill-down charts.

## Sparklines: tooltip, axes, multiple series — needs-workaround

`LineSparkline` / `AreaSparkline` / `BarSparkline` (`@bklit/sparkline`) are single-element charts with **no tooltip, axes, grid, legend, reference lines, data labels or second series** — by design. They take no children.

Incorrect:

```tsx
<LineSparkline data={rows} dataKey="value">
  <ChartTooltip />                                  {/* no children */}
</LineSparkline>
<AreaSparkline data={rows} dataKey={["a", "b"]} />  {/* one series only */}
<BarSparkline data={rows} dataKey="v" showAxis />   {/* no axes */}
```

Correct — a Recharts / TanStack tooltip becomes a value you render yourself (ask the user first; it changes where the value appears):

```tsx
"use client";

import { LineSparkline, useSparklineHover } from "@/components/charts/sparkline";

const hover = useSparklineHover<Row>();
const shown = hover.datum ?? rows.at(-1);

<span className="tabular-nums">{shown?.value}</span>
<LineSparkline data={rows} dataKey="value" {...hover.sparklineProps} />
```

- **Axes / grid / labels needed** → it is not a sparkline: use `LineChart` / `AreaChart` / `BarChart`.
- **Two series** → two sparklines sharing one `useSparklineHover()` (synced crosshairs), or a full chart.
- **Dots on every point** → no equivalent; `endDot` marks the last point, `dot` the hovered one.
- **Per-bar colours (`Cell`) / custom `shape`** → no equivalent; keep Recharts or accept one `color`.
- **Real x positions** (uneven dates, numeric x) → sparklines space rows evenly; use a full chart if spacing matters.
