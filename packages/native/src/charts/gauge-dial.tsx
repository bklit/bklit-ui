import {
  Circle,
  Group,
  Line,
  LinearGradient,
  Path,
  type SkFont,
  Skia,
  type SkPath,
  Text,
  vec,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { type SharedValue, useDerivedValue } from "react-native-reanimated";
import {
  arcPath,
  clamp01,
  type GaugeNeedleOptions,
  type GaugeRulerOptions,
  type GaugeZone,
  NEEDLE_DEFAULT_WIDTH,
  resolveRulerLabels,
  rulerFontSize,
  ZONE_BAND_WIDTH,
} from "./gauge-geometry";
import { withAlpha } from "./theme";

/**
 * Skia layers for the gauge. Every animated value reads its shared values
 * directly inside its own `useDerivedValue` so Reanimated tracks them.
 */

const RULER_OPACITY = {
  majorLit: 0.95,
  majorDim: 0.32,
  minorLit: 0.55,
  minorDim: 0.16,
} as const;

// ─── Notches ─────────────────────────────────────────────────────────────

export function GaugeNotches({
  paths,
  bgColors,
  activeColors,
  bgOpacity,
  activeOpacity,
  fillProgress,
  trackOpacity,
}: {
  paths: SkPath[];
  bgColors: string[];
  activeColors: string[];
  bgOpacity: number;
  activeOpacity: number;
  /** Lit notch count (fractional while sweeping). */
  fillProgress: SharedValue<number>;
  trackOpacity: SharedValue<number>;
}) {
  return (
    <>
      <Group opacity={trackOpacity}>
        {paths.map((p, i) => (
          <Path
            color={bgColors[i] ?? "#888"}
            key={i}
            opacity={bgOpacity}
            path={p}
          />
        ))}
      </Group>
      {paths.map((p, i) => (
        <LitNotch
          color={activeColors[i] ?? "#888"}
          fillProgress={fillProgress}
          index={i}
          key={i}
          maxOpacity={activeOpacity}
          path={p}
        />
      ))}
    </>
  );
}

function LitNotch({
  path,
  color,
  index,
  maxOpacity,
  fillProgress,
}: {
  path: SkPath;
  color: string;
  index: number;
  maxOpacity: number;
  fillProgress: SharedValue<number>;
}) {
  // Web: each notch lights as the sweep passes it (clamp01(progress - i)).
  const opacity = useDerivedValue(
    () => Math.min(1, Math.max(0, fillProgress.value - index)) * maxOpacity
  );
  return <Path color={color} opacity={opacity} path={path} />;
}

// ─── Solid arc ───────────────────────────────────────────────────────────

export function GaugeSolidArc({
  cx,
  cy,
  radius,
  thickness,
  startAngle,
  endAngle,
  progress,
  trackOpacity,
  trackColor,
  trackAlpha,
  fill,
  gradient,
  fillOpacity,
  zones,
}: {
  cx: number;
  cy: number;
  /** Centreline radius. */
  radius: number;
  thickness: number;
  startAngle: number;
  endAngle: number;
  progress: SharedValue<number>;
  trackOpacity: SharedValue<number>;
  trackColor: string;
  trackAlpha: number;
  fill: string;
  /** Left → right gradient across the dial, overriding `fill`. */
  gradient?: readonly [string, string];
  fillOpacity: number;
  zones?: readonly GaugeZone[];
}) {
  const sweep = endAngle - startAngle;
  const full = useMemo(
    () => arcPath(cx, cy, radius, startAngle, sweep),
    [cx, cy, radius, startAngle, sweep]
  );
  // Round caps draw a dot at zero length; hide until the sweep starts.
  const visible = useDerivedValue(() =>
    progress.value > 0.002 ? fillOpacity : 0
  );
  const end = useDerivedValue(() => Math.min(1, Math.max(0, progress.value)));
  const trackFade = useDerivedValue(() => trackOpacity.value * trackAlpha);
  return (
    <>
      <Path
        color={trackColor}
        opacity={trackFade}
        path={full}
        strokeCap="round"
        strokeWidth={thickness}
        style="stroke"
      />
      <Path
        color={fill}
        end={end}
        opacity={visible}
        path={full}
        strokeCap="round"
        strokeWidth={thickness}
        style="stroke"
      >
        {gradient ? (
          <LinearGradient
            colors={[...gradient]}
            end={vec(cx + radius, cy)}
            start={vec(cx - radius, cy)}
          />
        ) : null}
      </Path>
      {zones?.map((z) => (
        <ZoneFill
          cx={cx}
          cy={cy}
          key={`${z.from}-${z.to}-${z.color}`}
          progress={progress}
          radius={radius}
          startAngle={startAngle}
          sweep={sweep}
          thickness={thickness}
          zone={z}
        />
      ))}
    </>
  );
}

function ZoneFill({
  zone,
  cx,
  cy,
  radius,
  startAngle,
  sweep,
  thickness,
  progress,
}: {
  zone: GaugeZone;
  cx: number;
  cy: number;
  radius: number;
  startAngle: number;
  sweep: number;
  thickness: number;
  progress: SharedValue<number>;
}) {
  const from = clamp01(zone.from / 100);
  const to = clamp01(zone.to / 100);
  const path = useMemo(
    () =>
      arcPath(cx, cy, radius, startAngle + from * sweep, (to - from) * sweep),
    [cx, cy, radius, startAngle, from, to, sweep]
  );
  const end = useDerivedValue(() => {
    const span = to - from;
    if (span <= 0) {
      return 0;
    }
    return Math.min(1, Math.max(0, (progress.value - from) / span));
  });
  const opacity = useDerivedValue(() => (progress.value > from ? 1 : 0));
  return (
    <Path
      color={zone.color}
      end={end}
      opacity={opacity}
      path={path}
      strokeCap="butt"
      strokeWidth={thickness}
      style="stroke"
    />
  );
}

// ─── Zone bands ──────────────────────────────────────────────────────────

export function GaugeZoneBands({
  cx,
  cy,
  radius,
  size,
  startAngle,
  endAngle,
  zones,
  opacity,
}: {
  cx: number;
  cy: number;
  radius: number;
  size: number;
  startAngle: number;
  endAngle: number;
  zones: readonly GaugeZone[];
  opacity: SharedValue<number>;
}) {
  const sweep = endAngle - startAngle;
  const bands = useMemo(
    () =>
      zones.map((z) => {
        const from = clamp01(z.from / 100);
        const to = clamp01(z.to / 100);
        return {
          key: `${z.from}-${z.to}-${z.color}`,
          color: z.color,
          path: arcPath(
            cx,
            cy,
            radius,
            startAngle + from * sweep,
            (to - from) * sweep
          ),
        };
      }),
    [zones, cx, cy, radius, startAngle, sweep]
  );
  return (
    <Group opacity={opacity}>
      {bands.map((b) => (
        <Path
          color={b.color}
          key={b.key}
          opacity={0.9}
          path={b.path}
          strokeCap="round"
          strokeWidth={size * ZONE_BAND_WIDTH}
          style="stroke"
        />
      ))}
    </Group>
  );
}

// ─── Progress ring ───────────────────────────────────────────────────────

export function GaugeProgressRing({
  cx,
  cy,
  radius,
  width,
  startAngle,
  endAngle,
  progress,
  color,
  trackColor,
  trackAlpha,
  enter,
}: {
  cx: number;
  cy: number;
  radius: number;
  width: number;
  startAngle: number;
  endAngle: number;
  progress: SharedValue<number>;
  color: string;
  trackColor: string;
  trackAlpha: number;
  enter: SharedValue<number>;
}) {
  const full = useMemo(
    () => arcPath(cx, cy, radius, startAngle, endAngle - startAngle),
    [cx, cy, radius, startAngle, endAngle]
  );
  const end = useDerivedValue(() => Math.min(1, Math.max(0, progress.value)));
  const visible = useDerivedValue(() => (progress.value > 0.002 ? 1 : 0));
  const trackFade = useDerivedValue(() => enter.value * trackAlpha);
  return (
    <>
      <Path
        color={trackColor}
        opacity={trackFade}
        path={full}
        strokeCap="round"
        strokeWidth={width}
        style="stroke"
      />
      <Path
        color={color}
        end={end}
        opacity={visible}
        path={full}
        strokeCap="round"
        strokeWidth={width}
        style="stroke"
      />
    </>
  );
}

// ─── Ruler ───────────────────────────────────────────────────────────────

export function GaugeRuler({
  cx,
  cy,
  size,
  anchorRadius,
  startAngle,
  endAngle,
  progress,
  options,
  defaultColor,
  font,
  enter,
}: {
  cx: number;
  cy: number;
  size: number;
  anchorRadius: number;
  startAngle: number;
  endAngle: number;
  progress: SharedValue<number>;
  options: GaugeRulerOptions;
  defaultColor: string;
  font: SkFont;
  enter: SharedValue<number>;
}) {
  const {
    position = "inside",
    ticks = 50,
    majorEvery = 5,
    color = defaultColor,
    majorLength = 0.05,
    minorLength = 0.028,
    gap = 0.028,
    highlightActive = true,
  } = options;
  const labels = resolveRulerLabels(options.labels);
  const intervals = Math.max(1, Math.round(ticks));
  const every = Math.max(1, Math.round(majorEvery));
  const dir = position === "outside" ? 1 : -1;
  const rStart = anchorRadius + dir * size * gap;
  const sweep = endAngle - startAngle;

  const tickLines = useMemo(
    () =>
      Array.from({ length: intervals + 1 }, (_, j) => {
        const major = j % every === 0;
        const rad = ((startAngle + (j / intervals) * sweep) * Math.PI) / 180;
        const len = size * (major ? majorLength : minorLength);
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return {
          j,
          major,
          p1: vec(cx + cos * rStart, cy + sin * rStart),
          p2: vec(
            cx + cos * (rStart + dir * len),
            cy + sin * (rStart + dir * len)
          ),
        };
      }),
    [
      intervals,
      every,
      startAngle,
      sweep,
      size,
      majorLength,
      minorLength,
      cx,
      cy,
      rStart,
      dir,
    ]
  );

  const labelItems = useMemo(() => {
    if (!labels) {
      return [];
    }
    const fontSize = rulerFontSize(size);
    const labelRadius =
      rStart + dir * (size * majorLength + fontSize * (dir > 0 ? 1 : 1.1));
    const min = labels.min ?? 0;
    const max = labels.max ?? 100;
    const format =
      labels.format ?? ((v: number) => String(Math.round(v * 100) / 100));
    const out: { key: number; text: string; x: number; y: number }[] = [];
    for (let j = 0; j <= intervals; j++) {
      const isEnd = j === 0 || j === intervals;
      const show = labels.show === "ends" ? isEnd : j % every === 0 || isEnd;
      if (!show) {
        continue;
      }
      const t = j / intervals;
      const rad = ((startAngle + t * sweep) * Math.PI) / 180;
      const text = format(min + t * (max - min));
      const w = font.getTextWidth(text);
      out.push({
        key: j,
        text,
        x: cx + Math.cos(rad) * labelRadius - w / 2,
        y: cy + Math.sin(rad) * labelRadius + font.getSize() * 0.36,
      });
    }
    return out;
  }, [
    labels,
    size,
    rStart,
    dir,
    majorLength,
    intervals,
    every,
    startAngle,
    sweep,
    cx,
    cy,
    font,
  ]);

  return (
    <Group opacity={enter}>
      {tickLines.map((t) => (
        <RulerTick
          color={color}
          highlight={highlightActive}
          intervals={intervals}
          j={t.j}
          key={t.j}
          major={t.major}
          p1={t.p1}
          p2={t.p2}
          progress={progress}
        />
      ))}
      {labelItems.map((l) => (
        <Text
          color={labels?.color ?? color}
          font={font}
          key={`label-${l.key}`}
          opacity={labels?.color ? 1 : 0.72}
          text={l.text}
          x={l.x}
          y={l.y}
        />
      ))}
    </Group>
  );
}

function RulerTick({
  j,
  major,
  p1,
  p2,
  color,
  highlight,
  intervals,
  progress,
}: {
  j: number;
  major: boolean;
  p1: ReturnType<typeof vec>;
  p2: ReturnType<typeof vec>;
  color: string;
  highlight: boolean;
  intervals: number;
  progress: SharedValue<number>;
}) {
  const dim = major ? RULER_OPACITY.majorDim : RULER_OPACITY.minorDim;
  const lit = major ? RULER_OPACITY.majorLit : RULER_OPACITY.minorLit;
  const opacity = useDerivedValue(() => {
    if (!highlight) {
      return dim;
    }
    const t = Math.min(
      1,
      Math.max(0, (progress.value - j / intervals) * intervals * 2 + 1)
    );
    return dim + (lit - dim) * t;
  });
  return (
    <Line
      color={color}
      opacity={opacity}
      p1={p1}
      p2={p2}
      strokeCap="round"
      strokeWidth={major ? 1.75 : 1}
    />
  );
}

// ─── Needle ──────────────────────────────────────────────────────────────

export function GaugeNeedle({
  cx,
  cy,
  reach,
  startAngle,
  endAngle,
  progress,
  options,
  defaultColor,
  pivotHole,
}: {
  cx: number;
  cy: number;
  reach: number;
  startAngle: number;
  endAngle: number;
  progress: SharedValue<number>;
  options: GaugeNeedleOptions;
  defaultColor: string;
  /** Colour of the pivot's centre hole (the canvas background). */
  pivotHole: string;
}) {
  const {
    variant = "gradient",
    color = defaultColor,
    width = NEEDLE_DEFAULT_WIDTH[variant],
    length = 0.55,
    pivot = false,
  } = options;
  const tip = reach;
  const base = reach * (1 - Math.min(1, Math.max(0.05, length)));
  const span = tip - base;
  const half = width / 2;

  const transform = useDerivedValue(() => {
    const deg = startAngle + progress.value * (endAngle - startAngle);
    return [
      { translateX: cx },
      { translateY: cy },
      { rotate: (deg * Math.PI) / 180 },
    ];
  });

  const shape = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    switch (variant) {
      case "gradient":
        // Tapered body with a round tip so the fade reads as light.
        p.moveTo(base, -half * 0.35);
        p.lineTo(tip - half, -half);
        p.arcToOval(
          { x: tip - 2 * half, y: -half, width: 2 * half, height: 2 * half },
          -90,
          180,
          false
        );
        p.lineTo(base, half * 0.35);
        p.close();
        break;
      case "triangle":
        p.moveTo(base, -half);
        p.lineTo(tip, 0);
        p.lineTo(base, half);
        p.close();
        break;
      case "polygon": {
        const shoulder = base + span * 0.22;
        p.moveTo(base, 0);
        p.lineTo(shoulder, -half);
        p.lineTo(tip, 0);
        p.lineTo(shoulder, half);
        p.close();
        break;
      }
      default:
        p.moveTo(base + half, 0);
        p.lineTo(tip - half, 0);
    }
    return p.build();
  }, [variant, base, tip, half, span]);

  return (
    <>
      <Group transform={transform}>
        {variant === "line" ? (
          <Path
            color={color}
            path={shape}
            strokeCap="round"
            strokeWidth={width}
            style="stroke"
          />
        ) : null}
        {variant === "gradient" ? (
          <Path path={shape}>
            <LinearGradient
              colors={[withAlpha(color, 0), withAlpha(color, 0.7), color]}
              end={vec(tip, 0)}
              positions={[0, 0.7, 1]}
              start={vec(base, 0)}
            />
          </Path>
        ) : null}
        {variant === "triangle" || variant === "polygon" ? (
          <>
            <Path color={color} path={shape} />
            <Path
              color={color}
              path={shape}
              strokeJoin="round"
              strokeWidth={1.25}
              style="stroke"
            />
          </>
        ) : null}
      </Group>
      {pivot ? (
        <>
          <Circle color={color} cx={cx} cy={cy} r={Math.max(4, width * 0.9)} />
          <Circle
            color={pivotHole}
            cx={cx}
            cy={cy}
            r={Math.max(1.5, width * 0.35)}
          />
        </>
      ) : null}
    </>
  );
}
