"use client";

import { BarChart, LineChart, ScatterChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
// biome-ignore lint/performance/noNamespaceImport: echarts-for-react's core component takes the echarts/core module object.
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import ReactEChartsCore from "echarts-for-react/lib/core";
import { useMemo } from "react";
import type {
  BenchChartComponents,
  BenchChartKind,
  BenchChartProps,
  BenchRow,
} from "../types";
import {
  resolveCssVar,
  resolvedSeriesColor,
  seriesKeys,
  useDrawSignal,
  xyPairs,
} from "./shared";

// Tree-shaken setup from the ECharts "import on demand" guide.
echarts.use([
  LineChart,
  BarChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  CanvasRenderer,
]);

const GRID = { left: 8, right: 8, top: 8, bottom: 24, containLabel: false };

function buildOption(
  kind: BenchChartKind,
  data: BenchRow[],
  seriesCount: number,
  animate: boolean
) {
  const text = resolveCssVar("--muted-foreground", "#888");
  const grid = resolveCssVar("--chart-grid", "rgba(128,128,128,0.2)");
  const keys = seriesKeys(seriesCount);
  const valueAxis = {
    type: "value" as const,
    axisLabel: { show: false },
    splitLine: { lineStyle: { color: grid } },
  };
  const base = {
    animation: animate,
    grid: GRID,
    yAxis: valueAxis,
  };

  if (kind === "bar") {
    return {
      ...base,
      tooltip: { trigger: "axis" as const },
      xAxis: {
        type: "category" as const,
        data: data.map((row) => row.label),
        axisLabel: { color: text },
      },
      series: keys.map((key, index) => ({
        type: "bar" as const,
        name: key,
        data: data.map((row) => row[key]),
        itemStyle: { color: resolvedSeriesColor(index) },
      })),
    };
  }

  const timeAxis = {
    type: "time" as const,
    axisLabel: { color: text },
    splitLine: { show: false },
  };

  if (kind === "scatter") {
    return {
      ...base,
      tooltip: { trigger: "item" as const },
      xAxis: timeAxis,
      series: keys.map((key, index) => ({
        type: "scatter" as const,
        name: key,
        data: xyPairs(data, key),
        symbolSize: 6,
        itemStyle: { color: resolvedSeriesColor(index) },
      })),
    };
  }

  return {
    ...base,
    tooltip: { trigger: "axis" as const },
    xAxis: timeAxis,
    series: keys.map((key, index) => {
      const color = resolvedSeriesColor(index);
      return {
        type: "line" as const,
        name: key,
        data: xyPairs(data, key),
        showSymbol: false,
        smooth: true,
        smoothMonotone: "x" as const,
        lineStyle: { color, width: 2 },
        itemStyle: { color },
        ...(kind === "area" ? { areaStyle: { color, opacity: 0.2 } } : {}),
      };
    }),
  };
}

function createChart(kind: BenchChartKind) {
  function EChartsBench(props: BenchChartProps) {
    const { data, seriesCount, animate, width, height } = props;
    const [ref, signal] = useDrawSignal<HTMLDivElement>();
    const option = useMemo(
      () => buildOption(kind, data, seriesCount, animate),
      [data, seriesCount, animate]
    );
    // Stable identities, so echarts-for-react doesn't rebind every render.
    const onEvents = useMemo(() => ({ rendered: signal }), [signal]);
    const style = useMemo(() => ({ width, height }), [width, height]);
    return (
      <div ref={ref} style={style}>
        <ReactEChartsCore
          echarts={echarts}
          // The first setOption draws synchronously, before `onEvents` are
          // bound; later frames (animation, progressive, hover) are signalled
          // through `rendered`.
          onChartReady={signal}
          onEvents={onEvents}
          option={option}
          style={style}
        />
      </div>
    );
  }
  return EChartsBench;
}

export const charts: BenchChartComponents = {
  line: createChart("line"),
  area: createChart("area"),
  bar: createChart("bar"),
  scatter: createChart("scatter"),
};
