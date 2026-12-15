"use client";

import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { useMemo } from "react";
import type {
  BenchChartComponents,
  BenchChartKind,
  BenchChartProps,
  BenchRow,
} from "../types";
import {
  formatDateTick,
  resolveCssVar,
  resolvedSeriesColor,
  seriesKeys,
  xyPairs,
} from "./shared";

const SERIES_TYPE: Record<BenchChartKind, string> = {
  line: "spline",
  area: "areaspline",
  bar: "column",
  scatter: "scatter",
};

function buildOptions(
  kind: BenchChartKind,
  data: BenchRow[],
  seriesCount: number,
  width: number,
  height: number,
  animate: boolean
): Highcharts.Options {
  const text = resolveCssVar("--muted-foreground", "#888");
  const grid = resolveCssVar("--chart-grid", "rgba(128,128,128,0.2)");
  const isBar = kind === "bar";
  const isTime = !isBar;
  return {
    accessibility: { enabled: false },
    chart: {
      animation: animate,
      backgroundColor: "transparent",
      height,
      width,
      spacing: [8, 8, 4, 8],
      style: { fontFamily: "inherit" },
    },
    // Highcharts' own branding stays on, as its licence expects.
    credits: { enabled: true },
    legend: { enabled: false },
    title: { text: undefined },
    plotOptions: {
      series: {
        animation: animate,
        // Lines without per-point markers, like Bklit; hover marker stays.
        marker: { enabled: kind === "scatter", radius: 3 },
      },
      areaspline: { fillOpacity: 0.2 },
    },
    tooltip: {
      shared: kind !== "scatter",
      animation: animate,
    },
    xAxis: isTime
      ? {
          type: "datetime",
          crosshair: true,
          labels: {
            style: { color: text },
            formatter() {
              return formatDateTick(Number(this.value));
            },
          },
        }
      : {
          type: "category",
          categories: data.map((row) => row.label),
          crosshair: true,
          labels: { style: { color: text } },
        },
    yAxis: {
      title: { text: undefined },
      labels: { enabled: false },
      gridLineColor: grid,
    },
    series: seriesKeys(seriesCount).map((key, index) => ({
      type: SERIES_TYPE[kind],
      name: key,
      color: resolvedSeriesColor(index),
      // [x, y] arrays: Highcharts' fast path (no per-point objects).
      data: isBar ? data.map((row) => row[key] as number) : xyPairs(data, key),
    })) as Highcharts.SeriesOptionsType[],
  };
}

function createChart(kind: BenchChartKind) {
  function HighchartsBench({
    data,
    seriesCount,
    width,
    height,
    animate,
  }: BenchChartProps) {
    const options = useMemo(
      () => buildOptions(kind, data, seriesCount, width, height, animate),
      [data, seriesCount, width, height, animate]
    );
    return (
      <div style={{ width, height }}>
        <HighchartsReact highcharts={Highcharts} options={options} />
      </div>
    );
  }
  return HighchartsBench;
}

export const charts: BenchChartComponents = {
  line: createChart("line"),
  area: createChart("area"),
  bar: createChart("bar"),
  scatter: createChart("scatter"),
};
