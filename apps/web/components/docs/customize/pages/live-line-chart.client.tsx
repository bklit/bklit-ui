"use client";

import {
  ChartTooltip,
  Grid,
  LiveLine,
  LiveLineChart,
  type LiveLinePoint,
  LiveXAxis,
  LiveYAxis,
  useLiveYAxisTickValues,
  useYScale,
} from "@bklitui/ui/charts";
import { useEffect, useRef, useState } from "react";
import {
  curveFactory,
  curveImport,
  curveProp,
} from "@/components/docs/customize/curves";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DEFAULTS = {
  stroke: "var(--chart-line-primary)",
  curve: "monotoneX",
  strokeWidth: 2,
  liveFill: true,
  livePulse: true,
  liveBadge: true,
  liveExaggerate: false,
  liveInterval: 600,
  liveWindow: 30,
  liveLerpSpeed: 0.08,
  livePaused: false,
  gridHorizontal: false,
  yAxisPosition: "left",
  showTooltip: true,
};

type Values = typeof DEFAULTS;

const INITIAL_PRICE = 142.5;

/** Random-walk price stream (same as the original docs demo). */
function useLiveData(intervalMs: number) {
  const [data, setData] = useState<LiveLinePoint[]>([]);
  const [value, setValue] = useState(INITIAL_PRICE);
  const priceRef = useRef(INITIAL_PRICE);
  const momentumRef = useRef(0);
  const seeded = useRef(false);

  useEffect(() => {
    if (seeded.current) {
      return;
    }
    seeded.current = true;
    const nowSec = Date.now() / 1000;
    const seed: LiveLinePoint[] = [];
    let p = INITIAL_PRICE;
    let mom = 0;
    for (let i = 30; i > 0; i--) {
      mom = mom * 0.92 + (Math.random() - 0.48) * 0.012;
      p = Math.max(p * (1 + mom), 1);
      seed.push({
        time: nowSec - i * (intervalMs / 1000),
        value: Math.round(p * 100) / 100,
      });
    }
    priceRef.current = p;
    momentumRef.current = mom;
    setData(seed);
    setValue(p);
  }, [intervalMs]);

  useEffect(() => {
    const id = setInterval(() => {
      momentumRef.current =
        momentumRef.current * 0.88 + (Math.random() - 0.48) * 0.008;
      momentumRef.current *= 0.995;
      priceRef.current = Math.max(
        priceRef.current * (1 + momentumRef.current),
        1
      );
      const rounded = Math.round(priceRef.current * 100) / 100;
      setData((prev) => {
        // Keep enough history for the widest window (120 s).
        const cutoff = Date.now() / 1000 - 130;
        return [
          ...prev.filter((p) => p.time >= cutoff),
          { time: Date.now() / 1000, value: rounded },
        ];
      });
      setValue(rounded);
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return { data, value };
}

const formatUsd = (v: number) => `$${v.toFixed(2)}`;

/** Horizontal grid lines aligned with the live Y-axis labels. */
function LiveGridRows() {
  const yScale = useYScale();
  const [min, max] = yScale.domain() as [number, number];
  const rowTickValues = useLiveYAxisTickValues().filter(
    (v) => v >= min && v <= max
  );
  return <Grid horizontal rowTickValues={rowTickValues} />;
}

function tooltipContent({ point }: { point: Record<string, unknown> }) {
  const date = point.date instanceof Date ? point.date : new Date();
  const time = date.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const val = typeof point.value === "number" ? point.value : 0;
  return (
    <div className="px-3 py-2.5">
      <div className="mb-1.5 font-medium text-popover-foreground text-xs opacity-60">
        {time}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Price</span>
        <span className="ml-auto font-medium text-popover-foreground tabular-nums">
          {formatUsd(val)}
        </span>
      </div>
    </div>
  );
}

function chartMargin(yAxis: string) {
  return {
    top: 16,
    right: yAxis === "right" ? 56 : 16,
    bottom: 40,
    left: yAxis === "left" ? 56 : 16,
  };
}

export function LiveLineChartCustomizePreview() {
  const { values } = useCustomize(DEFAULTS);
  const { data, value } = useLiveData(values.liveInterval);
  const yAxis = values.yAxisPosition;
  return (
    <div className="w-full">
      <LiveLineChart
        data={data}
        exaggerate={values.liveExaggerate}
        lerpSpeed={values.liveLerpSpeed}
        margin={chartMargin(yAxis)}
        paused={values.livePaused}
        style={{ height: 260 }}
        value={value}
        window={values.liveWindow}
      >
        {values.gridHorizontal ? <LiveGridRows /> : null}
        <LiveLine
          badge={values.liveBadge}
          curve={curveFactory(values.curve)}
          dataKey="value"
          fill={values.liveFill}
          formatValue={formatUsd}
          pulse={values.livePulse}
          stroke={values.stroke}
          strokeWidth={values.strokeWidth}
        />
        {values.showTooltip ? (
          <ChartTooltip content={tooltipContent} showDatePill={false} />
        ) : null}
        <LiveXAxis />
        {yAxis === "none" ? null : (
          <LiveYAxis
            formatValue={formatUsd}
            position={yAxis as "left" | "right"}
          />
        )}
      </LiveLineChart>
    </div>
  );
}

const FORMATTER = "const formatUsd = (v: number) => `$${v.toFixed(2)}`;";

const GRID_ROWS = `function LiveGridRows() {
  const yScale = useYScale();
  const [min, max] = yScale.domain() as [number, number];
  const rowTickValues = useLiveYAxisTickValues().filter(
    (v) => v >= min && v <= max
  );
  return <Grid horizontal rowTickValues={rowTickValues} />;
}`;

function liveLineSnippet(values: Values) {
  const yAxis = values.yAxisPosition;
  const m = chartMargin(yAxis);
  const body = jsx(
    "LiveLineChart",
    [
      "data={data}",
      "value={value}",
      prop("window", values.liveWindow, 30),
      prop("lerpSpeed", values.liveLerpSpeed, 0.08),
      prop("exaggerate", values.liveExaggerate, false),
      prop("paused", values.livePaused, false),
      `margin={{ top: ${m.top}, right: ${m.right}, bottom: ${m.bottom}, left: ${m.left} }}`,
      "style={{ height: 260 }}",
    ],
    [
      values.gridHorizontal && "<LiveGridRows />",
      jsx("LiveLine", [
        'dataKey="value"',
        prop("stroke", values.stroke, "var(--chart-line-primary)"),
        curveProp(values.curve, "monotoneX"),
        prop("strokeWidth", values.strokeWidth, 2),
        prop("fill", values.liveFill, true),
        prop("pulse", values.livePulse, true),
        prop("badge", values.liveBadge, true),
        "formatValue={formatUsd}",
      ]),
      values.showTooltip && "<ChartTooltip showDatePill={false} />",
      "<LiveXAxis />",
      yAxis !== "none" &&
        jsx("LiveYAxis", [
          "formatValue={formatUsd}",
          prop("position", yAxis, "left"),
        ]),
    ]
  );
  const code = snippet(
    [
      "LiveLineChart",
      values.gridHorizontal && "Grid",
      "LiveLine",
      values.showTooltip && "ChartTooltip",
      "LiveXAxis",
      yAxis !== "none" && "LiveYAxis",
      values.gridHorizontal && "useLiveYAxisTickValues",
      values.gridHorizontal && "useYScale",
    ],
    body,
    { extraImports: [curveImport(values.curve, "monotoneX")] }
  );
  const split = code.indexOf("\n\n");
  return [
    code.slice(0, split),
    FORMATTER,
    values.gridHorizontal ? GRID_ROWS : null,
    code.slice(split + 2),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function LiveLineChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={liveLineSnippet}
      controls={controls}
      defaults={DEFAULTS}
      replay={false}
    />
  );
}
