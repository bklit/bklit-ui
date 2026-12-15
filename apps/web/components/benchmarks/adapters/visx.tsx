"use client";

import {
  AnimatedAreaSeries,
  AnimatedAxis,
  AnimatedBarGroup,
  AnimatedBarSeries,
  AnimatedGlyphSeries,
  AnimatedGrid,
  AnimatedLineSeries,
  AreaSeries,
  Axis,
  BarGroup,
  BarSeries,
  buildChartTheme,
  GlyphSeries,
  Grid,
  LineSeries,
  Tooltip,
  type TooltipContextType,
  XYChart,
} from "@visx/xychart";
import { curveMonotoneX } from "d3-shape";
import type { BenchChartComponents, BenchChartProps, BenchRow } from "../types";
import { formatDateTick, SERIES_COLORS, seriesKeys } from "./shared";

const MARGIN = { top: 8, right: 8, bottom: 28, left: 8 };

const THEME = buildChartTheme({
  backgroundColor: "transparent",
  colors: [...SERIES_COLORS],
  gridColor: "var(--chart-grid)",
  gridColorDark: "var(--chart-grid)",
  tickLength: 4,
  svgLabelSmall: { fill: "var(--muted-foreground)" },
  htmlLabel: { color: "var(--popover-foreground)" },
});

const TIME_SCALE = { type: "time" } as const;
const BAND_SCALE = { type: "band", paddingInner: 0.2 } as const;
const LINEAR_SCALE = { type: "linear", nice: true, zero: false } as const;
/** Bars grow from zero. */
const BAR_Y_SCALE = { type: "linear", nice: true, zero: true } as const;

const xDate = (row: BenchRow) => row.date;
const xLabel = (row: BenchRow) => row.label;
const yAccessors = seriesKeys(5).map(
  (key) => (row: BenchRow) => row[key] as number
);

function yOf(index: number) {
  return yAccessors[index] as (row: BenchRow) => number;
}

function renderTooltip({
  tooltipData,
}: Pick<TooltipContextType<BenchRow>, "tooltipData">) {
  const datum = tooltipData?.nearestDatum?.datum;
  if (!datum) {
    return null;
  }
  return (
    <div>
      <div>{datum.label}</div>
      {Object.entries(tooltipData.datumByKey).map(([key, entry]) => (
        <div key={key}>
          {key}: {String(entry.datum[key as `s${number}`])}
        </div>
      ))}
    </div>
  );
}

function Chrome({
  animate,
  kind,
}: {
  animate: boolean;
  kind: "time" | "band";
}) {
  const GridComponent = animate ? AnimatedGrid : Grid;
  const AxisComponent = animate ? AnimatedAxis : Axis;
  return (
    <>
      <GridComponent columns={false} numTicks={4} />
      <AxisComponent
        hideAxisLine
        hideTicks
        numTicks={kind === "band" ? 12 : 6}
        orientation="bottom"
        tickFormat={
          kind === "time" ? (value: Date) => formatDateTick(value) : undefined
        }
      />
    </>
  );
}

function ChartTooltip({ shared }: { shared: boolean }) {
  return (
    <Tooltip<BenchRow>
      renderTooltip={renderTooltip}
      showSeriesGlyphs={shared}
      showVerticalCrosshair={shared}
      snapTooltipToDatumX={shared}
      snapTooltipToDatumY={!shared}
    />
  );
}

function createTimeSeries(area: boolean) {
  function VisxTimeSeries({
    data,
    seriesCount,
    width,
    height,
    animate,
  }: BenchChartProps) {
    const AnimatedSeries = area ? AnimatedAreaSeries : AnimatedLineSeries;
    const StaticSeries = area ? AreaSeries : LineSeries;
    const Series = animate ? AnimatedSeries : StaticSeries;
    return (
      <XYChart
        height={height}
        margin={MARGIN}
        theme={THEME}
        width={width}
        xScale={TIME_SCALE}
        yScale={LINEAR_SCALE}
      >
        <Chrome animate={animate} kind="time" />
        {seriesKeys(seriesCount).map((key, index) => (
          <Series
            curve={curveMonotoneX}
            data={data}
            dataKey={key}
            fillOpacity={0.2}
            key={key}
            xAccessor={xDate}
            yAccessor={yOf(index)}
          />
        ))}
        <ChartTooltip shared />
      </XYChart>
    );
  }
  return VisxTimeSeries;
}

function VisxBar({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const Group = animate ? AnimatedBarGroup : BarGroup;
  const Series = animate ? AnimatedBarSeries : BarSeries;
  return (
    <XYChart
      height={height}
      margin={MARGIN}
      theme={THEME}
      width={width}
      xScale={BAND_SCALE}
      yScale={BAR_Y_SCALE}
    >
      <Chrome animate={animate} kind="band" />
      <Group>
        {seriesKeys(seriesCount).map((key, index) => (
          <Series
            data={data}
            dataKey={key}
            key={key}
            xAccessor={xLabel}
            yAccessor={yOf(index)}
          />
        ))}
      </Group>
      <ChartTooltip shared />
    </XYChart>
  );
}

function VisxScatter({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const Series = animate ? AnimatedGlyphSeries : GlyphSeries;
  return (
    <XYChart
      height={height}
      margin={MARGIN}
      theme={THEME}
      width={width}
      xScale={TIME_SCALE}
      yScale={LINEAR_SCALE}
    >
      <Chrome animate={animate} kind="time" />
      {seriesKeys(seriesCount).map((key, index) => (
        <Series
          data={data}
          dataKey={key}
          key={key}
          size={6}
          xAccessor={xDate}
          yAccessor={yOf(index)}
        />
      ))}
      <ChartTooltip shared={false} />
    </XYChart>
  );
}

export const charts: BenchChartComponents = {
  line: createTimeSeries(false),
  area: createTimeSeries(true),
  bar: VisxBar,
  scatter: VisxScatter,
};
