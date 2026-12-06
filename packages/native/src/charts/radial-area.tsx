import {
  DashPathEffect,
  Group,
  Path,
  RadialGradient,
  vec,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { useDerivedValue } from "react-native-reanimated";
import { DATA_TWEEN_MS } from "./motion";
import {
  type ResolvedRadialSeries,
  radialNumberAt,
  useRadialChart,
} from "./radial-context";
import { radialAreaPath, radialCurvePath } from "./radial-geometry";
import { RadialActiveDot } from "./radial-line";
import { useRadialRadii } from "./radial-motion";
import { withAlpha } from "./theme";

export interface RadialAreaProps {
  /** Draw one area for this key. Omit to draw every series. */
  dataKey?: string;
  /** Series mode: stack outward, or overlay each from the base. Default: true. */
  stacked?: boolean;
  /** Fill / stroke colour for a single area. Default: the series colour. */
  color?: string;
  /** Draw the fill (`false` for outline only). Default: true. */
  fill?: boolean;
  /** Fill opacity at the outer edge. Default: 0.32. */
  fillOpacity?: number;
  /** Fraction of `fillOpacity` at the band base. Default: 0.25. */
  rampFrom?: number;
  /** Stroke the outer edge. Default: "outer". */
  stroke?: "outer" | "none";
  /** Default: 1.5. */
  strokeWidth?: number;
  /** Default: 1. */
  strokeOpacity?: number;
  /** Dash pattern for the edge, e.g. `[4, 4]`. */
  strokeDasharray?: [number, number];
  /** Dot on the scrubbed bin's outer edge. Default: true. */
  activeDot?: boolean;
  /** Morph duration in ms when `data` changes. Default: 500. */
  morphDuration?: number;
}

/** Filled area(s) from the band base out to the value curve. */
export function RadialArea({
  dataKey,
  stacked = true,
  color,
  fill = true,
  fillOpacity = 0.32,
  rampFrom = 0.25,
  stroke = "outer",
  strokeWidth = 1.5,
  strokeOpacity = 1,
  strokeDasharray,
  activeDot = true,
  morphDuration = DATA_TWEEN_MS,
}: RadialAreaProps) {
  const { data, series, minValue, valueToRadius, theme } = useRadialChart();

  const layers = useMemo(() => {
    const picked: ResolvedRadialSeries[] = dataKey
      ? [
          series.find((s) => s.dataKey === dataKey) ?? {
            dataKey,
            label: dataKey,
            color: theme.foreground,
            opacity: 1,
            rampFrom: 1,
            emphasize: false,
          },
        ]
      : series;
    // Stacked: each layer's base is the previous layer's edge.
    const cumulative = data.map(() => minValue);
    return picked.map((s, k) => {
      const outer = data.map((d, i) => {
        const v = radialNumberAt(d, s.dataKey) ?? 0;
        const start =
          stacked && !dataKey ? (cumulative[i] ?? minValue) : minValue;
        const end = start + Math.max(0, v);
        if (stacked && !dataKey) {
          cumulative[i] = end;
        }
        return valueToRadius(end);
      });
      return { series: s, outer, index: k };
    });
  }, [data, series, dataKey, stacked, minValue, valueToRadius, theme]);

  // Outer layers first so inner (stacked) layers sit on top.
  const ordered = stacked && !dataKey ? [...layers].reverse() : layers;

  return (
    <>
      {ordered.map((layer) => (
        <AreaLayer
          activeDot={activeDot}
          color={color ?? layer.series.color}
          fill={fill}
          fillOpacity={fillOpacity * layer.series.opacity}
          index={layer.index}
          key={layer.series.dataKey}
          morphDuration={morphDuration}
          outer={layer.outer}
          rampFrom={rampFrom}
          stroke={stroke}
          strokeDasharray={strokeDasharray}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
        />
      ))}
    </>
  );
}

function AreaLayer({
  outer,
  index,
  color,
  fill,
  fillOpacity,
  rampFrom,
  stroke,
  strokeWidth,
  strokeOpacity,
  strokeDasharray,
  activeDot,
  morphDuration,
}: {
  outer: number[];
  index: number;
  color: string;
  fill: boolean;
  fillOpacity: number;
  rampFrom: number;
  stroke: "outer" | "none";
  strokeWidth: number;
  strokeOpacity: number;
  strokeDasharray?: [number, number];
  activeDot: boolean;
  morphDuration: number;
}) {
  const {
    cx,
    cy,
    binAngles,
    isFullCircle,
    innerRadius,
    outerRadius,
    animate,
    animationDuration,
  } = useRadialChart();

  // Grows out from the band base, series a beat apart.
  const radii = useRadialRadii({
    targets: outer,
    base: innerRadius,
    grow: animate,
    delay: index * 120,
    duration: animationDuration,
    morphDuration: animate ? morphDuration : 0,
  });
  const areaPath = useDerivedValue(() =>
    radialAreaPath(cx, cy, binAngles, radii.value, isFullCircle, innerRadius)
  );
  const edgePath = useDerivedValue(() =>
    radialCurvePath(cx, cy, binAngles, radii.value, isFullCircle)
  );

  const ramp = innerRadius / Math.max(1, outerRadius);
  const gradient = useMemo(
    () => ({
      colors: [
        withAlpha(color, fillOpacity * rampFrom),
        withAlpha(color, fillOpacity * rampFrom),
        withAlpha(color, fillOpacity),
      ],
      positions: [0, ramp, 1],
    }),
    [color, fillOpacity, rampFrom, ramp]
  );

  return (
    <Group>
      {fill ? (
        <Path fillType="evenOdd" path={areaPath}>
          <RadialGradient
            c={vec(cx, cy)}
            colors={gradient.colors}
            positions={gradient.positions}
            r={outerRadius}
          />
        </Path>
      ) : null}
      {stroke === "outer" ? (
        <Path
          color={color}
          opacity={strokeOpacity}
          path={edgePath}
          strokeCap="round"
          strokeJoin="round"
          strokeWidth={strokeWidth}
          style="stroke"
        >
          {strokeDasharray ? (
            <DashPathEffect intervals={strokeDasharray} />
          ) : null}
        </Path>
      ) : null}
      {activeDot ? (
        <RadialActiveDot color={color} r={3.5} radii={radii} />
      ) : null}
    </Group>
  );
}
