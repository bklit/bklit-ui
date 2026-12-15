"use client";

import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  type ChartOptions,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  type Plugin,
  PointElement,
  ScatterController,
  Tooltip,
} from "chart.js";
import { useMemo } from "react";
import { Bar, Line, Scatter } from "react-chartjs-2";
import type { BenchChartComponents, BenchChartProps } from "../types";
import {
  formatDateTick,
  resolveCssVar,
  resolvedSeriesColor,
  seriesKeys,
  useDrawSignal,
  withAlpha,
} from "./shared";

// Tree-shaken registration (Chart.js "Integration" guide): only what's used.
ChartJS.register(
  LineController,
  BarController,
  ScatterController,
  LineElement,
  PointElement,
  BarElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip
);

/** Draw signal for the runner (see `useDrawSignal`). */
function useDrawPlugin() {
  const [ref, signal] = useDrawSignal<HTMLDivElement>();
  const plugins = useMemo<Plugin[]>(
    () => [{ id: "benchDrawSignal", afterDraw: signal }],
    [signal]
  );
  return [ref, plugins] as const;
}

/** Time x bounds; null for the category (bar) axis. */
function timeBounds(data: BenchChartProps["data"]) {
  return { min: data[0]?.t ?? 0, max: data.at(-1)?.t ?? 0 };
}

function useBaseOptions(
  animate: boolean,
  bounds: { min: number; max: number } | null
) {
  const min = bounds?.min;
  const max = bounds?.max;
  return useMemo(() => {
    const text = resolveCssVar("--muted-foreground", "#888");
    const grid = resolveCssVar("--chart-grid", "rgba(128,128,128,0.2)");
    return {
      animation: animate ? undefined : (false as const),
      responsive: false,
      maintainAspectRatio: false,
      plugins: { tooltip: { enabled: true } },
      scales: {
        x: {
          ...(min != null && max != null
            ? {
                type: "linear" as const,
                // Data bounds, like a time axis (linear would round them).
                min,
                max,
                ticks: {
                  color: text,
                  callback: (value: number | string) =>
                    formatDateTick(Number(value)),
                },
              }
            : { type: "category" as const, ticks: { color: text } }),
          grid: { display: false },
        },
        y: {
          ticks: { display: false },
          border: { display: false },
          grid: { color: grid },
        },
      },
    };
  }, [animate, min, max]);
}

function pointsFor(data: BenchChartProps["data"], key: `s${number}`) {
  return data.map((row) => ({ x: row.t, y: row[key] as number }));
}

function createTimeSeries(fill: boolean) {
  function ChartJsTimeSeries({
    data,
    seriesCount,
    width,
    height,
    animate,
  }: BenchChartProps) {
    const [ref, plugins] = useDrawPlugin();
    const base = useBaseOptions(animate, timeBounds(data));
    const options = useMemo<ChartOptions<"line">>(
      () => ({
        ...base,
        // Pre-parsed { x, y } points (performance guide: "Data structure
        // and format"); x is epoch ms, so no parsing pass.
        parsing: false,
        normalized: true,
        interaction: { mode: "index", intersect: false },
      }),
      [base]
    );
    const chartData = useMemo(
      () => ({
        datasets: seriesKeys(seriesCount).map((key, index) => {
          const color = resolvedSeriesColor(index);
          return {
            label: key,
            data: pointsFor(data, key),
            borderColor: color,
            backgroundColor: fill ? withAlpha(color, 0.2) : color,
            borderWidth: 2,
            fill,
            pointRadius: 0,
            cubicInterpolationMode: "monotone" as const,
          };
        }),
      }),
      [data, seriesCount]
    );
    return (
      <div ref={ref} style={{ width, height }}>
        <Line
          data={chartData}
          height={height}
          options={options}
          plugins={plugins}
          width={width}
        />
      </div>
    );
  }
  return ChartJsTimeSeries;
}

function ChartJsBar({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const [ref, plugins] = useDrawPlugin();
  const base = useBaseOptions(animate, null);
  const options = useMemo<ChartOptions<"bar">>(
    () => ({ ...base, interaction: { mode: "index", intersect: false } }),
    [base]
  );
  const chartData = useMemo(
    () => ({
      labels: data.map((row) => row.label),
      datasets: seriesKeys(seriesCount).map((key, index) => ({
        label: key,
        data: data.map((row) => row[key] as number),
        backgroundColor: resolvedSeriesColor(index),
      })),
    }),
    [data, seriesCount]
  );
  return (
    <div ref={ref} style={{ width, height }}>
      <Bar
        data={chartData}
        height={height}
        options={options}
        plugins={plugins}
        width={width}
      />
    </div>
  );
}

function ChartJsScatter({
  data,
  seriesCount,
  width,
  height,
  animate,
}: BenchChartProps) {
  const [ref, plugins] = useDrawPlugin();
  const base = useBaseOptions(animate, timeBounds(data));
  const options = useMemo<ChartOptions<"scatter">>(
    () => ({ ...base, parsing: false, normalized: true }),
    [base]
  );
  const chartData = useMemo(
    () => ({
      datasets: seriesKeys(seriesCount).map((key, index) => ({
        label: key,
        data: pointsFor(data, key),
        backgroundColor: resolvedSeriesColor(index),
        pointRadius: 3,
      })),
    }),
    [data, seriesCount]
  );
  return (
    <div ref={ref} style={{ width, height }}>
      <Scatter
        data={chartData}
        height={height}
        options={options}
        plugins={plugins}
        width={width}
      />
    </div>
  );
}

export const charts: BenchChartComponents = {
  line: createTimeSeries(false),
  area: createTimeSeries(true),
  bar: ChartJsBar,
  scatter: ChartJsScatter,
};
