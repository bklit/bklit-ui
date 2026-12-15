"use client";

import "apexcharts/line";
import "apexcharts/area";
import "apexcharts/bar";
import "apexcharts/scatter";
import type { ApexOptions } from "apexcharts";
import { useMemo } from "react";
import ReactApexChart from "react-apexcharts/core";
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

type ApexKind = "line" | "area" | "bar" | "scatter";

function buildOptions(
  kind: BenchChartKind,
  /** Bar categories; null for the time-x charts. */
  categories: string[] | null,
  seriesCount: number,
  animate: boolean
): ApexOptions {
  const text = resolveCssVar("--muted-foreground", "#888");
  const grid = resolveCssVar("--chart-grid", "rgba(128,128,128,0.2)");
  return {
    chart: {
      animations: { enabled: animate },
      toolbar: { show: false },
      zoom: { enabled: false },
      foreColor: text,
      parentHeightOffset: 0,
    },
    colors: seriesKeys(seriesCount).map((_, index) =>
      resolvedSeriesColor(index)
    ),
    dataLabels: { enabled: false },
    legend: { show: false },
    grid: {
      borderColor: grid,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: { left: 8, right: 8 },
    },
    stroke:
      kind === "line" || kind === "area"
        ? { curve: "monotoneCubic", width: 2 }
        : { width: 0 },
    fill: kind === "area" ? { type: "solid", opacity: 0.2 } : undefined,
    markers: { size: kind === "scatter" ? 4 : 0 },
    tooltip: { shared: kind !== "scatter", intersect: kind === "scatter" },
    xaxis: categories
      ? {
          type: "category",
          categories,
          tickAmount: 12,
        }
      : {
          type: "datetime",
          labels: {
            formatter: (value: string) => formatDateTick(Number(value)),
          },
        },
    yaxis: { show: false },
  };
}

function buildSeries(
  kind: BenchChartKind,
  data: BenchRow[],
  seriesCount: number
): ApexOptions["series"] {
  return seriesKeys(seriesCount).map((key) => ({
    name: key,
    data:
      kind === "bar"
        ? data.map((row) => row[key] as number)
        : xyPairs(data, key),
  }));
}

function createChart(kind: ApexKind) {
  function ApexBench({
    data,
    seriesCount,
    width,
    height,
    animate,
  }: BenchChartProps) {
    // Only bar options depend on the data, so time-x updates go through
    // react-apexcharts' updateSeries path, not a full updateOptions.
    const categories = useMemo(
      () => (kind === "bar" ? data.map((row) => row.label) : null),
      [data]
    );
    const options = useMemo(
      () => buildOptions(kind, categories, seriesCount, animate),
      [categories, seriesCount, animate]
    );
    const series = useMemo(
      () => buildSeries(kind, data, seriesCount),
      [data, seriesCount]
    );
    return (
      <ReactApexChart
        height={height}
        options={options}
        series={series}
        type={kind}
        width={width}
      />
    );
  }
  return ApexBench;
}

export const charts: BenchChartComponents = {
  line: createChart("line"),
  area: createChart("area"),
  bar: createChart("bar"),
  scatter: createChart("scatter"),
};
