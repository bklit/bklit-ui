"use client";

import {
  BarChart,
  type BarLane,
  BarXAxis,
  BarYAxis,
  Grid,
  PatternPreset,
  Violin,
  ViolinBox,
  ViolinPoints,
  type ViolinSide,
  ViolinTooltip,
  violinData,
  YAxis,
} from "@bklitui/ui/charts";
import { useReducedMotion } from "motion/react";
import { useCallback, useId, useMemo } from "react";
import { type Dataset, datasetById } from "./datasets";
import {
  isTwoSeries,
  type Orientation,
  type Variant,
  type ViolinSettings,
} from "./lab-config";

const UNIT = /[^\d.,-]+$/;
const ROW_COLORS = [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`);
const ENTER_EASE: [number, number, number, number] = [0.65, 0, 0.2, 1];

const ink = (percent: number) =>
  `color-mix(in oklch, var(--foreground) ${percent}%, var(--background))`;

interface Lanes {
  violin: BarLane;
  side: ViolinSide;
  box: BarLane;
  /** Left out: inside the violin. */
  points?: BarLane;
}

/** Where each layer sits in a row's slot. */
function lanesFor(variant: Variant, orientation: Orientation): Lanes {
  const vertical = orientation === "vertical";
  if (variant === "half") {
    return vertical
      ? { side: "end", violin: [0.2, 1], box: [0.02, 0.13], points: [0, 0.15] }
      : {
          side: "start",
          violin: [0, 0.8],
          box: [0.87, 0.98],
          points: [0.85, 1],
        };
  }
  if (variant === "raincloud") {
    return vertical
      ? {
          side: "end",
          violin: [0.48, 1],
          box: [0.31, 0.42],
          points: [0, 0.25],
        }
      : {
          side: "start",
          violin: [0, 0.52],
          box: [0.58, 0.69],
          points: [0.75, 1],
        };
  }
  const box: BarLane = variant === "grouped" ? [0.42, 0.58] : [0.44, 0.56];
  return { side: "both", violin: [0, 1], box };
}

interface SeriesLayer {
  series?: string;
  color: string;
  lanes: Lanes;
}

/** Split halves meet in the middle of the row: before on the left, after on
 * the right, each box tucked against the seam. */
const SPLIT_LANES: Record<"start" | "end", Lanes> = {
  start: { side: "start", violin: [0, 1], box: [0.8, 0.94] },
  end: { side: "end", violin: [0, 1], box: [0.06, 0.2] },
};

function seriesLayers(settings: ViolinSettings): SeriesLayer[] {
  const { variant, orientation, color } = settings;
  const mono = color === "mono";
  const main = mono ? ink(72) : "var(--chart-1)";
  const compared = mono ? ink(38) : "var(--chart-4)";
  if (!isTwoSeries(variant)) {
    return [
      {
        color: main,
        lanes: lanesFor(variant, orientation),
      },
    ];
  }
  const split = variant === "split";
  const lanes = lanesFor(variant, orientation);
  return [
    {
      series: "second",
      color: compared,
      lanes: split ? SPLIT_LANES.start : lanes,
    },
    {
      series: "first",
      color: main,
      lanes: split ? SPLIT_LANES.end : lanes,
    },
  ];
}

function useViolinRows(settings: ViolinSettings, dataset: Dataset) {
  const { seed, variant, rule, adjust, kernel, cut, scale } = settings;
  const two = isTwoSeries(variant);
  return useMemo(
    () =>
      violinData(
        dataset.build(seed).map((row, i) => ({
          ...row,
          color: ROW_COLORS[i % ROW_COLORS.length],
        })),
        {
          valuesKey: two ? ["first", "second"] : "first",
          bandwidth: rule,
          adjust,
          kernel,
          cut,
          scale,
          bounds: dataset.bounds,
        }
      ),
    [dataset, seed, two, rule, adjust, kernel, cut, scale]
  );
}

const BACKGROUND = "var(--chart-background)";
const MARGINS = {
  horizontal: {
    full: { top: 8, right: 20, bottom: 40, left: 84 },
    compact: { top: 8, right: 20, bottom: 40, left: 72 },
  },
  vertical: {
    full: { top: 16, right: 12, bottom: 40, left: 60 },
    compact: { top: 16, right: 4, bottom: 40, left: 52 },
  },
};
const FILL_OPACITY = { soft: 0.2, solid: 0.9, outline: 0, pattern: 0.08 };

/** One pattern per series. Called, not rendered: the chart looks for pattern
 * definitions among its direct children. */
function patternDefs(
  idBase: string,
  preset: ViolinSettings["pattern"],
  layers: SeriesLayer[],
  byRow: boolean
) {
  return layers.map((layer, i) => (
    <PatternPreset
      color={byRow ? ink(72) : layer.color}
      id={`${idBase}-${i}`}
      key={i}
      opacity={0.7}
      preset={preset}
    />
  ));
}

export interface ViolinChartProps {
  settings: ViolinSettings;
  /** Bump to play the entrance again. */
  replay?: number;
  /** CSS aspect ratio, or fill the parent when omitted. */
  aspectRatio?: string;
  className?: string;
  /** Small charts: fewer ticks, tighter margins. */
  compact?: boolean;
}

export function ViolinChart({
  settings,
  replay = 0,
  aspectRatio,
  className,
  compact = false,
}: ViolinChartProps) {
  const {
    variant,
    orientation,
    form,
    marks,
    fill,
    pattern,
    color,
    gap,
    crossSection,
    fitAxis,
    entrance,
    duration,
    morph,
  } = settings;
  const dataset = datasetById(settings.dataset);
  const data = useViolinRows(settings, dataset);
  const layers = useMemo(() => seriesLayers(settings), [settings]);
  const idBase = useId().replaceAll(":", "");
  const horizontal = orientation === "horizontal";
  const isBox = form === "box";
  const two = layers.length > 1;
  const byRow = color === "rows" && !two;

  const formatValue = dataset.format;
  // Units on every tick collide along a short horizontal axis.
  const formatTick = useCallback(
    (value: number) =>
      compact ? formatValue(value).replace(UNIT, "") : formatValue(value),
    [compact, formatValue]
  );
  const enterTransition = useMemo(
    () => ({
      type: "tween" as const,
      duration: duration / 1000,
      ease: ENTER_EASE,
    }),
    [duration]
  );

  const reducedMotion = useReducedMotion();
  const groupGap = variant === "split" && !isBox ? 3 : 8;
  const has = (mark: ViolinSettings["marks"][number]) => marks.includes(mark);
  const showPoints = !isBox && (has("points") || has("sticks"));
  // Marks that sit on a solid violin switch to the background color.
  const onSolid = (layer: SeriesLayer) =>
    fill === "solid" && !isBox && !layer.lanes.points;

  return (
    <BarChart
      animationDuration={reducedMotion ? 0 : duration}
      aspectRatio={aspectRatio}
      barGap={gap}
      className={className}
      data={data}
      enterTransition={enterTransition}
      margin={MARGINS[orientation][compact ? "compact" : "full"]}
      orientation={orientation}
      revealSignature={`${replay}-${entrance}`}
      valueDomain={fitAxis ? ["auto", "auto"] : dataset.domain}
      xDataKey="name"
      yDomainTweenDuration={morph}
    >
      {fill === "pattern" ? patternDefs(idBase, pattern, layers, byRow) : null}
      <Grid horizontal={!horizontal} vertical={horizontal} />
      {layers.map((layer, i) => (
        <Violin
          animationType={entrance}
          colorKey={byRow ? "color" : undefined}
          fill={layer.color}
          fillOpacity={FILL_OPACITY[fill]}
          form={form}
          groupGap={groupGap}
          key={`violin-${i}`}
          lane={layer.lanes.violin}
          markColor={fill === "solid" ? BACKGROUND : undefined}
          medianDot={has("dot") && !has("box")}
          pattern={fill === "pattern" ? `url(#${idBase}-${i})` : undefined}
          quartiles={has("quartiles")}
          series={layer.series}
          side={layer.lanes.side}
          sparseDots={!has("points")}
        />
      ))}
      {showPoints
        ? layers.map((layer, i) => (
            <ViolinPoints
              colorKey={byRow && !onSolid(layer) ? "color" : undefined}
              fill={onSolid(layer) ? BACKGROUND : layer.color}
              groupGap={groupGap}
              key={`points-${i}`}
              lane={layer.lanes.points}
              radius={compact ? 1.25 : 1.75}
              series={layer.series}
              side={layer.lanes.side}
              variant={has("points") ? "points" : "sticks"}
            />
          ))
        : null}
      {layers.map((layer, i) => (
        <ViolinBox
          colorKey={byRow ? "color" : undefined}
          fill={layer.color}
          form={form}
          groupGap={groupGap}
          hidden={!(isBox || has("box"))}
          key={`box-${i}`}
          lane={layer.lanes.box}
          median={!isBox && has("dot") ? "dot" : "tick"}
          outlined={onSolid(layer)}
          series={layer.series}
          stroke={onSolid(layer) ? BACKGROUND : undefined}
        />
      ))}
      {horizontal ? (
        <BarYAxis />
      ) : (
        <YAxis formatValue={formatValue} numTicks={compact ? 4 : 5} />
      )}
      <BarXAxis
        formatValue={horizontal ? formatTick : undefined}
        numTicks={compact ? 3 : 5}
        tickerHalfWidth={32}
      />
      <ViolinTooltip
        crossSection={crossSection && !isBox}
        formatValue={formatValue}
        label={`${dataset.measure} by group`}
        labels={{ first: dataset.series[0], second: dataset.series[1] }}
      />
    </BarChart>
  );
}
