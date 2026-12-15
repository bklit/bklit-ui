"use client";

import { BarChart } from "@mui/x-charts/BarChart";
import { LineChart } from "@mui/x-charts/LineChart";
import { ScatterChart } from "@mui/x-charts/ScatterChart";
import { useMemo } from "react";
import type { BenchChartComponents, BenchChartProps } from "../types";
import { formatDateTick, seriesColor, seriesKeys } from "./shared";

const MARGIN = { top: 8, right: 8, bottom: 0, left: 8 };
const GRID = { horizontal: true };
const Y_AXIS = [{ position: "none" as const }];
const TICK_STYLE = { fill: "var(--muted-foreground)" };

type Dataset = Parameters<typeof LineChart>[0]["dataset"];

function asDataset(data: BenchChartProps["data"]) {
  // BenchRow is a plain record of numbers, strings and a Date.
  return data as unknown as Dataset;
}

const TIME_X_AXIS = [
  {
    dataKey: "date",
    scaleType: "time" as const,
    valueFormatter: (value: Date) => formatDateTick(value),
    tickLabelStyle: TICK_STYLE,
    disableLine: true,
    disableTicks: true,
  },
];

function createLine(area: boolean) {
  function MuiLine({
    data,
    seriesCount,
    width,
    height,
    animate,
  }: BenchChartProps) {
    const series = useMemo(
      () =>
        seriesKeys(seriesCount).map((key, index) => ({
          dataKey: key,
          area,
          color: seriesColor(index),
          curve: "monotoneX" as const,
          // No per-point marks, like Bklit (the hover highlight stays).
          showMark: false,
        })),
      [seriesCount]
    );
    return (
      <LineChart
        dataset={asDataset(data)}
        grid={GRID}
        height={height}
        hideLegend
        margin={MARGIN}
        series={series}
        skipAnimation={!animate}
        sx={
          area ? { "& .MuiAreaElement-root": { fillOpacity: 0.2 } } : undefined
        }
        width={width}
        xAxis={TIME_X_AXIS}
        yAxis={Y_AXIS}
      />
    );
  }
  return MuiLine;
}

function MuiBar({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const series = useMemo(
    () =>
      seriesKeys(seriesCount).map((key, index) => ({
        dataKey: key,
        color: seriesColor(index),
      })),
    [seriesCount]
  );
  return (
    <BarChart
      dataset={asDataset(data)}
      grid={GRID}
      height={height}
      hideLegend
      margin={MARGIN}
      series={series}
      skipAnimation={!animate}
      width={width}
      xAxis={[
        {
          dataKey: "label",
          scaleType: "band",
          tickLabelStyle: TICK_STYLE,
          disableLine: true,
          disableTicks: true,
        },
      ]}
      yAxis={Y_AXIS}
    />
  );
}

function MuiScatter({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const series = useMemo(
    () =>
      seriesKeys(seriesCount).map((key, index) => ({
        id: key,
        color: seriesColor(index),
        markerSize: 3,
        data: data.map((row) => ({
          x: row.t,
          y: row[key] as number,
          id: row.t,
        })),
      })),
    [data, seriesCount]
  );
  return (
    <ScatterChart
      grid={GRID}
      height={height}
      hideLegend
      margin={MARGIN}
      series={series}
      skipAnimation={!animate}
      width={width}
      xAxis={[
        {
          scaleType: "time",
          valueFormatter: (value: number) => formatDateTick(value),
          tickLabelStyle: TICK_STYLE,
          disableLine: true,
          disableTicks: true,
        },
      ]}
      yAxis={Y_AXIS}
    />
  );
}

export const charts: BenchChartComponents = {
  line: createLine(false),
  area: createLine(true),
  bar: MuiBar,
  scatter: MuiScatter,
};
