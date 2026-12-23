"use client";

import {
  BarChart,
  BarXAxis,
  BarYAxis,
  ChartTooltip,
  Grid,
  PatternPreset,
  YAxis,
} from "@bklitui/ui/charts";
import { scaleLinear } from "d3-scale";
import { useReducedMotion } from "motion/react";
import { useCallback, useId, useMemo } from "react";
import { cn } from "@/lib/utils";
import { type Dataset, datasetById } from "./datasets";
import { violinData, violinKeys } from "./density";
import type { Lane, ViolinSide } from "./geometry";
import {
  isTwoSeries,
  type Orientation,
  type Variant,
  type ViolinSettings,
} from "./lab-config";
import { Violin, ViolinBox, ViolinPoints } from "./violin";
import { ViolinPointer, type ViolinSeriesInfo } from "./violin-pointer";
import { UNIT, ViolinTooltip } from "./violin-tooltip";

const ROW_COLORS = [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`);
const ENTER_EASE: [number, number, number, number] = [0.65, 0, 0.2, 1];

const ink = (percent: number) =>
  `color-mix(in oklch, var(--foreground) ${percent}%, var(--background))`;

interface Lanes {
  violin: Lane;
  side: ViolinSide;
  box: Lane;
  points: Lane;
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
  const box: Lane = variant === "grouped" ? [0.42, 0.58] : [0.44, 0.56];
  return { side: "both", violin: [0, 1], box, points: [0, 1] };
}

interface SeriesLayer extends ViolinSeriesInfo {
  keys: ReturnType<typeof violinKeys>;
  lanes: Lanes;
}

/** Split halves meet in the middle of the row: before on the left, after on
 * the right, each box tucked against the seam. */
const SPLIT_LANES: Record<"start" | "end", Lanes> = {
  start: { side: "start", violin: [0, 1], box: [0.8, 0.94], points: [0, 1] },
  end: { side: "end", violin: [0, 1], box: [0.06, 0.2], points: [0, 1] },
};

function seriesLayers(
  settings: ViolinSettings,
  dataset: Dataset
): SeriesLayer[] {
  const { variant, orientation, color } = settings;
  const mono = color === "mono";
  const main = mono ? ink(72) : "var(--chart-1)";
  const compared = mono ? ink(38) : "var(--chart-4)";
  if (!isTwoSeries(variant)) {
    return [
      {
        label: dataset.measure,
        color: main,
        keys: violinKeys(),
        lanes: lanesFor(variant, orientation),
      },
    ];
  }
  const split = variant === "split";
  const lanes = lanesFor(variant, orientation);
  return [
    {
      series: "second",
      label: dataset.series[1],
      color: compared,
      keys: violinKeys("second"),
      lanes: split ? SPLIT_LANES.start : lanes,
    },
    {
      series: "first",
      label: dataset.series[0],
      color: main,
      keys: violinKeys("first"),
      lanes: split ? SPLIT_LANES.end : lanes,
    },
  ];
}

/**
 * Bars always measure from zero. To zoom the axis in without touching
 * `BarChart`, the samples move down by a round number and the labels add it
 * back.
 */
function axisOffset(samples: number[]): number {
  const low = Math.min(...samples);
  const high = Math.max(...samples);
  if (!(low > 0 && high > low)) {
    return 0;
  }
  const [first = 0, second = 0] = scaleLinear()
    .domain([0, high - low])
    .ticks(5);
  const step = second - first;
  // Whole steps, so the labels stay round; a little under the lowest tail.
  return Math.max(0, Math.floor((low - (high - low) * 0.05) / step) * step);
}

function useViolinRows(settings: ViolinSettings, dataset: Dataset) {
  const { seed, variant, rule, adjust, kernel, cut, scale, fitAxis } = settings;
  const two = isTwoSeries(variant);
  return useMemo(() => {
    const raw = dataset.build(seed);
    const offset = fitAxis
      ? axisOffset(
          raw.flatMap((r) => (two ? [...r.first, ...r.second] : r.first))
        )
      : 0;
    const rows = raw.map((row, i) => ({
      name: row.name,
      color: ROW_COLORS[i % ROW_COLORS.length],
      first: row.first.map((v) => v - offset),
      second: row.second.map((v) => v - offset),
    }));
    const data = violinData(rows, {
      valuesKey: two ? ["first", "second"] : "first",
      bandwidth: rule,
      adjust,
      kernel,
      cut,
      scale,
      bounds: dataset.bounds && [
        dataset.bounds[0] - offset,
        dataset.bounds[1] - offset,
      ],
    });
    return { data, offset };
  }, [dataset, seed, two, rule, adjust, kernel, cut, scale, fitAxis]);
}

const BACKGROUND = "var(--chart-background)";
const isFullLane = ([from, to]: Lane) => from === 0 && to === 1;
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

/** One pattern per series and per row color. Called, not rendered: the chart
 * looks for pattern definitions among its direct children. */
function patternDefs(
  idBase: string,
  preset: ViolinSettings["pattern"],
  layers: SeriesLayer[]
) {
  const tiles = [
    ...layers.map((layer, i) => ({ id: `series-${i}`, color: layer.color })),
    ...ROW_COLORS.map((color, i) => ({ id: `row-${i}`, color })),
  ];
  return tiles.map(({ id, color }) => (
    <PatternPreset
      color={color}
      id={`${idBase}-${id}`}
      key={id}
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
    entrance,
    duration,
    morph,
  } = settings;
  const dataset = datasetById(settings.dataset);
  const { data: rows, offset } = useViolinRows(settings, dataset);
  const layers = useMemo(
    () => seriesLayers(settings, dataset),
    [settings, dataset]
  );
  const idBase = useId().replaceAll(":", "");
  const horizontal = orientation === "horizontal";
  const isBox = form === "box";
  const two = layers.length > 1;
  const byRow = color === "rows" && !two;

  const data = useMemo(
    () =>
      rows.map((row, i) => ({
        ...row,
        pattern: `url(#${idBase}-row-${i % ROW_COLORS.length})`,
      })),
    [rows, idBase]
  );

  const formatValue = useCallback(
    (value: number) => dataset.format(value + offset),
    [dataset, offset]
  );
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
    fill === "solid" && !isBox && isFullLane(layer.lanes.points);

  return (
    <BarChart
      animationDuration={reducedMotion ? 0 : duration}
      aspectRatio={aspectRatio}
      barGap={gap}
      className={cn(
        "rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        "touch-pan-y",
        className
      )}
      data={data}
      enterTransition={enterTransition}
      margin={MARGINS[orientation][compact ? "compact" : "full"]}
      orientation={orientation}
      revealSignature={`${replay}-${entrance}`}
      xDataKey="name"
      yDomainTweenDuration={morph}
    >
      {fill === "pattern" ? patternDefs(idBase, pattern, layers) : null}
      <Grid horizontal={!horizontal} vertical={horizontal} />
      {layers.map((layer, i) => (
        <Violin
          baseKey={layer.keys.low}
          color={layer.color}
          colorKey={byRow ? "color" : undefined}
          crossSection={crossSection && !isBox}
          dataKey={layer.keys.high}
          entrance={entrance}
          fillOpacity={FILL_OPACITY[fill]}
          form={form}
          groupGap={groupGap}
          key={`violin-${i}`}
          lane={layer.lanes.violin}
          markColor={fill === "solid" ? BACKGROUND : undefined}
          medianDot={has("dot") && !has("box")}
          pattern={
            fill === "pattern" ? `url(#${idBase}-series-${i})` : undefined
          }
          patternKey={fill === "pattern" && byRow ? "pattern" : undefined}
          quartiles={has("quartiles")}
          series={layer.series}
          side={layer.lanes.side}
          sparseDots={!has("points")}
        />
      ))}
      {showPoints
        ? layers.map((layer, i) => {
            const inside = isFullLane(layer.lanes.points);
            return (
              <ViolinPoints
                barKey={layer.keys.high}
                color={onSolid(layer) ? BACKGROUND : layer.color}
                colorKey={byRow && !onSolid(layer) ? "color" : undefined}
                groupGap={groupGap}
                insideShape={inside}
                key={`points-${i}`}
                lane={layer.lanes.points}
                radius={compact ? 1.25 : 1.75}
                series={layer.series}
                side={layer.lanes.side}
                variant={has("points") ? "points" : "sticks"}
              />
            );
          })
        : null}
      {layers.map((layer, i) => (
        <ViolinBox
          barKey={layer.keys.high}
          color={layer.color}
          colorKey={byRow ? "color" : undefined}
          groupGap={groupGap}
          hidden={!(isBox || has("box"))}
          key={`box-${i}`}
          lane={isBox ? [0, 1] : layer.lanes.box}
          median={!isBox && has("dot") ? "dot" : "tick"}
          outliers={isBox}
          outlined={onSolid(layer)}
          series={layer.series}
          whiskerColor={onSolid(layer) ? BACKGROUND : undefined}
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
      <ViolinPointer
        formatValue={formatValue}
        label={`${dataset.measure} by group`}
        series={layers}
        showValuePill={crossSection && !isBox}
      />
      {/* Kept for its category pill; `ViolinTooltip` draws the panel. */}
      <ChartTooltip className="hidden" content={() => null} showDots={false} />
      <ViolinTooltip
        formatValue={formatValue}
        series={layers}
        showNear={crossSection && !isBox}
      />
    </BarChart>
  );
}
