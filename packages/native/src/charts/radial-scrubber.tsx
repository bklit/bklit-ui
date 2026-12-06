import {
  Circle,
  DashPathEffect,
  Group,
  Line,
  LinearGradient,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { useDerivedValue } from "react-native-reanimated";
import { useRadialChart } from "./radial-context";
import { withAlpha } from "./theme";

export interface RadialScrubberProps {
  /** Line style; `gradient` fades in from the centre circle. Default: "solid". */
  variant?: "solid" | "dashed" | "gradient";
  /** `dashed` only. Default: [4, 4]. */
  dashArray?: [number, number];
  /** End dot. Default: true for solid / dashed, false for gradient. */
  showDot?: boolean;
  /** Line + dot colour. Default: theme foreground. */
  color?: string;
  /** Default: 0.7. */
  lineOpacity?: number;
  /** Default: 1.5. */
  strokeWidth?: number;
  /** End dot radius in px. Default: 3.5. */
  dotRadius?: number;
}

/**
 * Spoke from the centre circle to the scrubbed bin, on the crosshair spring.
 * At rest it marks "now" (the end of the now bin) on clock / time charts.
 */
export function RadialScrubber({
  variant = "solid",
  dashArray = [4, 4],
  showDot,
  color,
  lineOpacity = 0.7,
  strokeWidth = 1.5,
  dotRadius = 3.5,
}: RadialScrubberProps) {
  const {
    cx,
    cy,
    centerRadius,
    radius,
    layout,
    theme,
    crosshairAngle,
    activeIndex,
    touchOpacity,
    trackNow,
    orientation,
  } = useRadialChart();
  // At rest it marks "now" on clock / time charts (web), else hides.
  const rest = trackNow && orientation === "radial" ? 1 : 0;
  const stroke = color ?? theme.foreground;
  const outer = radius * layout.scrubberOuter;
  const dot = showDot ?? variant !== "gradient";

  const p1 = useDerivedValue(() => ({
    x: cx + centerRadius * Math.sin(crosshairAngle.value),
    y: cy - centerRadius * Math.cos(crosshairAngle.value),
  }));
  const p2 = useDerivedValue(() => ({
    x: cx + outer * Math.sin(crosshairAngle.value),
    y: cy - outer * Math.cos(crosshairAngle.value),
  }));
  const dotX = useDerivedValue(
    () => cx + outer * Math.sin(crosshairAngle.value)
  );
  const dotY = useDerivedValue(
    () => cy - outer * Math.cos(crosshairAngle.value)
  );
  const visible = useDerivedValue(() =>
    activeIndex.value >= 0 ? Math.max(rest, touchOpacity.value) : rest
  );
  const gradientColors = useMemo(
    () => [withAlpha(stroke, 0), stroke],
    [stroke]
  );

  return (
    <Group opacity={visible}>
      <Line
        color={stroke}
        opacity={lineOpacity}
        p1={p1}
        p2={p2}
        strokeCap={variant === "dashed" ? "butt" : "round"}
        strokeWidth={strokeWidth}
      >
        {variant === "dashed" ? <DashPathEffect intervals={dashArray} /> : null}
        {variant === "gradient" ? (
          <LinearGradient colors={gradientColors} end={p2} start={p1} />
        ) : null}
      </Line>
      {dot ? <Circle color={stroke} cx={dotX} cy={dotY} r={dotRadius} /> : null}
    </Group>
  );
}
