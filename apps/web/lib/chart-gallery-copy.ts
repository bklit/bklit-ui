import type { ChartSlug } from "@/components/charts/chart-slugs";
import chartVariations from "@/components/charts/chart-variation-count.json";

/**
 * Copy for the `/charts` hub and each `/charts/[chart]` gallery. The docs pages
 * own setup and props; this covers choosing a chart and which variants the
 * gallery shows. Keep `variants` in step with
 * `components/charts/chart-examples.tsx`.
 */
export interface ChartGalleryCopy {
  /** One line for the hub card. */
  summary: string;
  /** When to use the chart, and when not to. Inline markdown. */
  usage: string;
  /** Which examples the gallery shows. Inline markdown. */
  variants: string;
}

export const chartGalleryCopy: Record<ChartSlug, ChartGalleryCopy> = {
  "area-chart": {
    summary: "Volume over time, single, stacked or normalised to 100%.",
    usage:
      "Use an area chart when the amount under the line matters as much as its direction: traffic, revenue or usage over time. Stack the series when they add up to a total. With more than two or three overlapping series the fills hide each other, so switch to a [line chart](/charts/line-chart).",
    variants:
      "The examples cover gradient, pattern and dithered fills, stacked and 100% stacked areas, step curves, gaps for missing days, left and right y-axes, and a hatched forecast. Others add value labels, a callout on one point, drag-to-select ranges and two loading states.",
  },
  "bar-chart": {
    summary: "Compare categories with grouped, stacked or horizontal bars.",
    usage:
      "Use a bar chart to compare amounts across categories or a small number of periods. Horizontal bars suit long labels and rankings. Bars are read by length, so keep the axis at zero, and use a [line chart](/charts/line-chart) when the shape of a long time series matters more than each value.",
    variants:
      "The examples include grouped, stacked and horizontal bars, positive and negative values, floating ranges, error bars and target ticks. For styling there are gradient, pattern, dithered and 3D bars, lollipops and custom shapes. You will also find value labels, a formatted tooltip, two y-axes and a 60-day dense layout.",
  },
  "line-chart": {
    summary: "Change over time for one or more series.",
    usage:
      "Use a line chart to show how a value changes over an ordered axis, usually time, and to compare several series on one scale. It does not suit unordered categories, where the line implies a connection that isn't there; use a [bar chart](/charts/bar-chart) for those. For a trend in a table cell, use a [sparkline](/charts/sparkline).",
    variants:
      "The examples show multiple lines, straight segments, dashed series, gaps for missing days, point and event markers, and left and right y-axes. Comparison variants shade actual against projected values and this year against last. There is also drag-to-select, a brush, loading states and WebGL particle transitions.",
  },
  "live-line-chart": {
    summary: "Streaming values in a sliding time window.",
    usage:
      "Use a live line chart when new points keep arriving while someone watches: prices, sensor readings or request rates. It keeps a sliding time window, scrolls smoothly between updates and marks the latest value with a dot. For data that loads once or refreshes every few minutes, a standard [line chart](/charts/line-chart) is simpler and shows the full history.",
    variants:
      "The examples stream sample data so you can see the motion before wiring up a socket. They include a line with and without its area fill, momentum colours for rising and falling values, an offset that leaves space ahead of the latest point, horizontal grid rows, dot and pattern backgrounds, and target bands with plain or hatched fills.",
  },
  "composed-chart": {
    summary: "Bars, lines, areas, points and candles on one time axis.",
    usage:
      "Use a composed chart when two related measures need different marks on the same dates, such as orders as bars with revenue as a line. Each series can have its own y-axis. Two scales on one plot are easy to misread, so if the measures aren't related, two small charts are clearer than one combined chart.",
    variants:
      "The examples pair candlesticks with volume bars and a moving average, actuals with a forecast band, a profit and loss line with trade counts, and stacked bars with an area on a second axis. Styling variants use pattern and dithered bars, ring markers and dashed projections, and two show a crosshair that reads the value on the axis.",
  },
  sparkline: {
    summary: "Small line, area and bar trends for cards and tables.",
    usage:
      "Use a sparkline to show the direction of a number next to the number itself, in a KPI card, table row or list. It has no axes, so it cannot answer what the value was in March without a hover readout. When readers need to compare exact values, give the data a full [line chart](/charts/line-chart).",
    variants:
      "The examples include line, area, bar and step sparklines, negative bars around zero, and solid or gradient fills. Hover variants cover crosshair styles, spring settings and one hover position shared across rows. In context, there are KPI cards whose number follows the pointer, a table coloured by direction and a grid of 64 sparklines.",
  },
  "profit-loss-line": {
    summary: "A line that changes colour where it crosses zero.",
    usage:
      "Use a profit/loss line when the sign of the value is the main message: daily P&L, net cash flow or variance from a budget. The line switches colour exactly where it crosses zero, so gains and losses are visible without reading the axis. If your values never go negative, use a [line chart](/charts/line-chart). To explain what moved a total, use a [waterfall chart](/charts/waterfall-chart).",
    variants:
      "The gallery has two versions. The first highlights the zero baseline and links the legend to the positive and negative segments on hover. The second adds a left y-axis for reading amounts. The same line also works as a layer in a [composed chart](/charts/composed-chart) with bars.",
  },
  "radar-chart": {
    summary: "Profiles across several metrics on a shared scale.",
    usage:
      "Use a radar chart to compare the overall profile of one to three items across roughly three to eight metrics, such as product ratings or skill scores. All metrics need a comparable scale. The enclosed area changes with the order of the axes, so don't use it to rank items; a grouped [bar chart](/charts/bar-chart) makes exact differences easier to see.",
    variants:
      "The examples compare two series across five metrics, reduce the shape to a triangle and extend it to a hexagon. Others show a single lopsided profile without corner dots, a fill with no outline, a minimal version with fewer grid levels and no labels, and a grid without axis lines.",
  },
  "radial-chart": {
    summary: "Clocks, seasons and categories arranged around a circle.",
    usage:
      "Use a radial chart for data that repeats, such as activity over 24 hours or temperature over a year, where the end of the cycle meets the start. It also fits many categories into a square space. Lengths are harder to compare around a circle than along a straight axis, so choose a [bar chart](/charts/bar-chart) when precision matters.",
    variants:
      "The examples include a 24-hour clock of pull requests in dot bars, today against yesterday as radial lines, and a striped energy forecast. There is a year of San Francisco temperatures over record and normal ranges, US state populations as stacked bars, and device storage as rings on a half circle.",
  },
  "pie-chart": {
    summary: "Shares of one total as a pie or donut.",
    usage:
      "Use a pie or donut chart to show how one total splits into a few parts, ideally five or fewer, when a rough sense of share is enough. Similar slices are hard to tell apart and shares are hard to compare between pies. In those cases use a [bar chart](/charts/bar-chart), or a 100% stacked [area chart](/charts/area-chart) for shares over time.",
    variants:
      "The examples include solid pies, donuts with an animated or custom centre, and slices drawn as radial ticks. Fill variants use gradients, a pattern per slice and dithering. For interaction, slices can move or grow on hover, ticks can leave a trail behind the pointer, and a legend can highlight the matching slice.",
  },
  "ring-chart": {
    summary: "Progress for several items on concentric rings.",
    usage:
      "Use a ring chart to show progress towards a limit for a few items at once, such as goals, quotas or budget categories. Each ring has its own maximum. Outer rings are physically longer than inner ones at the same percentage, so it is a poor way to compare raw amounts. For a single value, use a [gauge](/charts/gauge-chart).",
    variants:
      "The examples start with full rings around a central value, then change the shape: flat ends, thicker strokes, a three-quarter arc with labels in the open corner, and a half circle labelled along its start edge. There is also an interactive legend with progress bars and a dithered fill that becomes solid at the value.",
  },
  "sunburst-chart": {
    summary: "Nested shares with drill-down into each level.",
    usage:
      "Use a sunburst chart for hierarchical totals, such as revenue by division, team and product, when readers want to move between the whole and its parts. Clicking a segment zooms into that branch. Outer segments get thin quickly, so limit the depth and the number of children. For one level of data, a [pie chart](/charts/pie-chart) does the same job.",
    variants:
      "The gallery starts with an interactive revenue breakdown that you can drill into. The other examples add diagonal stripes to alternate inner segments, a legend that follows both the current zoom level and the hovered segment, and a radial dither for each category that breaks into pixels towards the outer rings.",
  },
  "treemap-chart": {
    summary: "Parts of nested totals, sized by area.",
    usage:
      "Use a treemap to see which parts of a nested total are large: spend by team, bundle size by package or market value by sector. It fits many more parts than a [pie chart](/charts/pie-chart) and gives each one room for a label. Areas are hard to compare precisely, so use a [bar chart](/charts/bar-chart) for close values, and a [sunburst chart](/charts/sunburst-chart) when the levels themselves matter most.",
    variants:
      "The featured example switches between squared cells, convex cells and packed bubbles. Others drill into folders, fill an ellipse or a hexagon, draw contour lines inside the cells, link a legend and move to new data by quarter. Fills cover patterns, outlines, one colour by value and mono, and the last example fits 147 countries.",
  },
  "gauge-chart": {
    summary: "One value against a range, as a dial or linear track.",
    usage:
      "Use a gauge for one current value with a known minimum and maximum: disk usage, a score or progress to a goal. Zones help when some ranges need attention. A gauge has no history and uses a lot of space for one number, so use a [sparkline](/charts/sparkline) to show how the value got there, or a [ring chart](/charts/ring-chart) for several values.",
    variants:
      "The examples range from notched arcs to solid dials, conic sectors and linear tracks. Needles can be gradient, triangular or polygonal, with rulers, progress dots and a red zone around them. Fill variants use gradients, patterns and dithering, and the arc can be a quarter sweep, a bottom half or almost a full circle.",
  },
  "scatter-chart": {
    summary: "Individual observations plotted over time.",
    usage:
      "Use a scatter chart when each observation matters and joining points would mislead: pull requests by size, orders by value or signups by day. The x-axis is time, so it shows clusters, outliers and drift by date rather than correlation between two arbitrary measures. Thousands of overlapping points become a blob; summarise them with a [box plot](/charts/box-plot-chart).",
    variants:
      "The examples compare two series over 24 months and use jitter to separate points that share a date. Point styles include small dots, offset rings and a wide gap between dot and ring. Hover can dim or blur the inactive points, and the axis variants show a shared left scale and independent left and right scales.",
  },
  "box-plot-chart": {
    summary: "Median, quartiles, whiskers and outliers per group.",
    usage:
      "Use a box plot to compare spread between groups: response times per endpoint, scores per class or durations per team. It shows the median, quartiles, whiskers and outliers, which an average hides. It doesn't show how many observations there are or whether a group has two peaks, so plot the points in a [scatter chart](/charts/scatter-chart) for small samples.",
    variants:
      "The examples start with hatched latency boxes and a five-number summary in the tooltip. Others give each row its own colour across box, whiskers and outliers, turn the plot horizontal with rounded boxes, and group two boxes per category to compare a release before and after.",
  },
  "violin-chart": {
    summary: "The shape of each group's distribution.",
    usage:
      "Use a violin chart when the shape of a distribution matters: response times with a fast and a slow path, pay bands or exam scores. It shows peaks and gaps that a [box plot](/charts/box-plot-chart) hides. The outline is an estimate, so it can suggest detail that isn't there. With fewer than about 20 samples per group, plot the points in a [scatter chart](/charts/scatter-chart) instead.",
    variants:
      "The examples start with response times and a box plot inside each violin. Others include a raincloud with every sample, split violins for before and after, grouped and half violins, patterns, a colour per row and a solid monochrome version. One folds the violins into box plots, one adds a crosshair for reading any value, one shows a year of temperatures on a fitted axis, and one covers very small samples.",
  },
  "heatmap-chart": {
    summary: "Daily activity as a calendar of coloured cells.",
    usage:
      "Use a heatmap to show activity by day over months, such as commits, logins or workouts, where weekly rhythm and quiet periods matter more than exact counts. The layout is a contribution calendar with weeks as columns. Colour levels are approximate, so add a tooltip for values, and use a [bar chart](/charts/bar-chart) when people need to compare specific days.",
    variants:
      "The examples include square and circular cells, pattern and dithered levels, and a continuous gradient legend. Calendar variants add solid, dashed or fading quarter separators, a Monday start with faded weekends, and horizontal scrolling through a full year. There is also an enlarged hover cell and a loading skeleton.",
  },
  "funnel-chart": {
    summary: "Drop-off between the steps of a process.",
    usage:
      "Use a funnel chart for a fixed sequence where each step keeps part of the previous one: visits, signups, trials and purchases. It makes the largest drop easy to spot. It doesn't fit paths that branch or loop back, which need a [Sankey chart](/charts/sankey-chart), or steps whose values can go up, which read better as bars.",
    variants:
      "The examples run horizontally or vertically, with curved or straight edges and halo rings around each segment. You can colour segments individually, blend them with gradients, or fill the core with a pattern or dither. Other variants group the labels together, add a background grid with alternating bands, and connect an interactive legend.",
  },
  "sankey-chart": {
    summary: "Quantities moving between stages, drawn as weighted links.",
    usage:
      "Use a Sankey chart to show where a quantity goes as it splits and merges: traffic sources to pages to outcomes, or income to spending. Link width carries the value. Many small links tangle quickly, so group minor flows before plotting. If every item follows the same steps in order, a [funnel chart](/charts/funnel-chart) is easier to read.",
    variants:
      "The gallery opens with an interactive user flow. The other examples show labelled nodes with tooltips, a compact diagram without labels and a minimal flow with fewer nodes. Links can blend from source to target with a gradient, use one solid colour, or be dithered in the colour of the node they leave.",
  },
  "choropleth-chart": {
    summary: "Values by country or region on a flat map.",
    usage:
      "Use a choropleth when location explains the data: visitors, sales or rates by country or region. Prefer rates over raw totals, because large populations dominate counts. Large countries also draw more attention than small ones with higher values, so pair the map with a ranked [bar chart](/charts/bar-chart) if order matters. For a rotating view of the world, see the [globe chart](/charts/globe-chart).",
    variants:
      "The examples colour countries by visitor traffic, apply line patterns by region, and draw the map with a graticule or as a grid of dots. Interactive versions zoom to a country on click or move the camera with the pointer, and a dithered version turns values into tones of a single colour.",
  },
  "globe-chart": {
    summary: "A rotating globe that opens into a flat world map.",
    usage:
      "Use a globe chart for worldwide data where the view itself has a purpose: live visitors, offices or customers by city. It shades countries by value and places markers on cities. A sphere always hides half the world, so use the flat map view or a [choropleth chart](/charts/choropleth-chart) when readers need to compare every country at once.",
    variants:
      "The examples include an analytics globe with live city markers, hatched countries where data is missing, and a toggle between globe and map. Others peel the sphere open into a flat projection, zoom with the wheel, pinch or buttons, reduce the globe to one land tone, and use the familiar Mercator projection.",
  },
  "candlestick-chart": {
    summary: "Open, high, low and close prices per period.",
    usage:
      "Use a candlestick chart for market data with open, high, low and close values per period. It shows range and direction in one mark, which matters to traders and is noise to most other readers. If you only have closing prices, use a [line chart](/charts/line-chart). To add volume or a moving average, build it as a [composed chart](/charts/composed-chart).",
    variants:
      "The examples focus on how candles are coloured and inspected. Fills include solid green and red, theme colours, two-colour gradients and a diagonal pattern over the body. In the featured example the crosshair takes the colour of the focused candle, and a simpler version keeps the tooltip but removes the crosshair and dots.",
  },
  "waterfall-chart": {
    summary: "How gains and losses build up to a total.",
    usage:
      "Use a waterfall chart to explain how a starting value became an ending one: revenue to profit, opening to closing cash, or headcount over a year. Each bar starts where the previous one ended, and subtotals return to zero. It needs steps that add up. For independent values, use a [bar chart](/charts/bar-chart) with positive and negative bars.",
    variants:
      "The gallery has three examples. A monthly P&L runs from an opening total through gains, costs and subtotals, with the change and running total in the tooltip. A cash flow version covers twelve months with custom colours and a year total. The third turns the bars horizontal to show headcount changes team by team.",
  },
  "gantt-chart": {
    summary: "Tasks, phases and dependencies on a timeline.",
    usage:
      "Use a Gantt chart to show when work starts and ends, what overlaps and what depends on what. It also suits any set of dated phases, such as subscriptions or bookings. It is a poor fit for work without dates, where a list or board is clearer, and for totals per period, which belong in a [bar chart](/charts/bar-chart).",
    variants:
      "The examples include customer subscription phases with patterned trials, a project plan with dependencies and progress, and a roadmap with gradient bars. Another uses patterns and outlines to separate confirmed work from tentative work. Week and month scales, a Today marker that reveals earlier dates, and a linked legend show how the timeline can be controlled.",
  },
};

/** Every example across the galleries (written by `pnpm charts:count`). */
export const chartExampleCount: number = chartVariations.count;

/** The hub's H1, also its breadcrumb and structured-data name. */
export const chartsHubHeading = "shadcn charts and React chart examples";
