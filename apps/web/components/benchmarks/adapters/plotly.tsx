"use client";

import Plotly from "plotly.js-basic-dist-min";
import { useMemo } from "react";
import createPlotlyComponent from "react-plotly.js/factory";
import type {
  BenchChartComponents,
  BenchChartKind,
  BenchChartProps,
  BenchRow,
} from "../types";
import { resolveCssVar, resolvedSeriesColor, seriesKeys } from "./shared";

// The prebuilt "basic" bundle (scatter, bar, pie) through react-plotly.js'
// factory: Plotly's documented way to avoid the full ~1 MB gzip bundle.
const Plot = createPlotlyComponent(Plotly);

const CONFIG = { displayModeBar: false, responsive: false };

function buildTraces(
  kind: BenchChartKind,
  data: BenchRow[],
  seriesCount: number
) {
  const isBar = kind === "bar";
  const x = isBar ? data.map((row) => row.label) : data.map((row) => row.t);
  return seriesKeys(seriesCount).map((key, index) => {
    const color = resolvedSeriesColor(index);
    const y = data.map((row) => row[key] as number);
    if (isBar) {
      return { type: "bar", name: key, x, y, marker: { color } };
    }
    if (kind === "scatter") {
      return {
        type: "scatter",
        mode: "markers",
        name: key,
        x,
        y,
        marker: { color, size: 6 },
      };
    }
    return {
      type: "scatter",
      mode: "lines",
      name: key,
      x,
      y,
      line: { color, width: 2, shape: "spline" },
      ...(kind === "area" ? { fill: "tozeroy" } : {}),
    };
  });
}

function buildLayout(kind: BenchChartKind, width: number, height: number) {
  const text = resolveCssVar("--muted-foreground", "#888");
  const grid = resolveCssVar("--chart-grid", "rgba(128,128,128,0.2)");
  return {
    width,
    height,
    autosize: false,
    margin: { l: 8, r: 8, t: 8, b: 28 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: text },
    showlegend: false,
    hovermode: kind === "scatter" ? "closest" : "x unified",
    barmode: "group",
    xaxis: {
      type: kind === "bar" ? "category" : "date",
      showgrid: false,
      tickformat: kind === "bar" ? undefined : "%b %y",
      nticks: kind === "bar" ? 12 : undefined,
    },
    yaxis: { showticklabels: false, gridcolor: grid, zeroline: false },
  };
}

function createChart(kind: BenchChartKind) {
  // Plotly has no enter animation and Plotly.react doesn't animate updates,
  // so `animate` has nothing to switch.
  function PlotlyBench({ data, seriesCount, width, height }: BenchChartProps) {
    const traces = useMemo(
      () => buildTraces(kind, data, seriesCount),
      [data, seriesCount]
    );
    const layout = useMemo(
      () => buildLayout(kind, width, height),
      [width, height]
    );
    return (
      <Plot
        config={CONFIG}
        data={traces}
        layout={layout}
        style={{ width, height }}
      />
    );
  }
  return PlotlyBench;
}

export const charts: BenchChartComponents = {
  line: createChart("line"),
  area: createChart("area"),
  bar: createChart("bar"),
  scatter: createChart("scatter"),
};
