"use client";

import { Bar, type BarDatum } from "@nivo/bar";
import { Line } from "@nivo/line";
import { ScatterPlot } from "@nivo/scatterplot";
import { useMemo } from "react";
import type { BenchChartComponents, BenchChartProps } from "../types";
import { formatDateTick, seriesColor, seriesKeys } from "./shared";

const MARGIN = { top: 8, right: 8, bottom: 28, left: 8 };
/** About as many x ticks as the other libraries pick automatically. */
const TICK_COUNT = 6;

const THEME = {
  text: { fill: "var(--muted-foreground)" },
  grid: { line: { stroke: "var(--chart-grid)" } },
  axis: { ticks: { line: { stroke: "transparent" } } },
  crosshair: { line: { stroke: "var(--muted-foreground)" } },
  tooltip: {
    container: {
      background: "var(--popover)",
      color: "var(--popover-foreground)",
    },
  },
};

const timeScale = { type: "time" as const, format: "native" as const };
const linearScale = {
  type: "linear" as const,
  min: "auto" as const,
  max: "auto" as const,
};
const timeAxis = { format: formatDateTick, tickValues: TICK_COUNT };

/** Nivo wants one `{ id, data: [{ x, y }] }` object per series. */
function useSeries(data: BenchChartProps["data"], seriesCount: number) {
  return useMemo(
    () =>
      seriesKeys(seriesCount).map((key) => ({
        id: key,
        data: data.map((row) => ({ x: row.date, y: row[key] as number })),
      })),
    [data, seriesCount]
  );
}

const PALETTE = seriesKeys(5).map((_, index) => seriesColor(index));

function createLine(area: boolean) {
  function NivoLine({
    data,
    seriesCount,
    width,
    height,
    animate,
  }: BenchChartProps) {
    const series = useSeries(data, seriesCount);
    return (
      <Line
        animate={animate}
        areaOpacity={0.2}
        axisBottom={timeAxis}
        axisLeft={null}
        colors={PALETTE}
        curve="monotoneX"
        data={series}
        enableArea={area}
        enableGridX={false}
        enablePoints={false}
        // Shared x tooltip with a vertical crosshair, like the others.
        enableSlices="x"
        height={height}
        margin={MARGIN}
        theme={THEME}
        width={width}
        xScale={timeScale}
        yScale={linearScale}
      />
    );
  }
  return NivoLine;
}

function NivoBar({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const keys = useMemo(() => seriesKeys(seriesCount), [seriesCount]);
  // Bar data must be plain string/number records.
  const rows = useMemo(
    () =>
      data.map((row) => {
        const datum: BarDatum = { label: row.label };
        for (const key of keys) {
          datum[key] = row[key] as number;
        }
        return datum;
      }),
    [data, keys]
  );
  // A tick per bar would draw 1,000 labels; pick about as many as the others.
  const tickValues = useMemo(() => {
    const step = Math.max(1, Math.ceil(rows.length / 12));
    return rows
      .filter((_, index) => index % step === 0)
      .map((row) => row.label);
  }, [rows]);
  return (
    <Bar
      animate={animate}
      axisBottom={{ tickValues }}
      axisLeft={null}
      colors={PALETTE}
      data={rows}
      enableGridY
      enableLabel={false}
      groupMode="grouped"
      height={height}
      indexBy="label"
      keys={keys}
      margin={MARGIN}
      theme={THEME}
      width={width}
    />
  );
}

function NivoScatter({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const series = useSeries(data, seriesCount);
  return (
    <ScatterPlot
      animate={animate}
      axisBottom={timeAxis}
      axisLeft={null}
      colors={PALETTE}
      data={series}
      enableGridX={false}
      height={height}
      margin={MARGIN}
      nodeSize={6}
      theme={THEME}
      width={width}
      xScale={timeScale}
      yScale={linearScale}
    />
  );
}

export const charts: BenchChartComponents = {
  line: createLine(false),
  area: createLine(true),
  bar: NivoBar,
  scatter: NivoScatter,
};
