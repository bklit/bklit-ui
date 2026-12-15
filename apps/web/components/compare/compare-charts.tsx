"use client";

import {
  Bar,
  BarChart,
  BarSparkline,
  BarYAxis,
  ChartTooltip,
  Grid,
  PatternPreset,
  type PatternPresetKey,
  ReferenceArea,
  useChartStable,
  useYScale,
} from "@bklitui/ui/charts";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { BundleRow, TimingRow } from "@/lib/compare-benchmarks";
import { cn } from "@/lib/utils";

/**
 * Client charts for the `/compare` Ledger. The page computes every number on
 * the server and passes plain rows in, so the reference run never ships to
 * the browser. Charts mount when scrolled into view, so the draw-in plays
 * where it can be seen; their boxes keep their size meanwhile.
 */

/** Renders children once the box first scrolls into view. */
function InView({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [seen]);
  return (
    <div className={className} ref={ref}>
      {seen ? children : null}
    </div>
  );
}

const barColor = (id: string) =>
  id === "bklit" ? "var(--chart-1)" : "var(--chart-4)";

const CHART_BOX = "h-[19rem] w-full";
const BAR_MARGIN = { top: 4, right: 16, bottom: 4, left: 92 };

/** Recognised thresholds, not where Bklit lands. */
const MOUNT_ZONE = { to: 50, label: "50 ms task budget" };
const UPDATE_ZONE = { to: 1000 / 60, label: "1 frame at 60 fps" };

/** Hairline at the zone's far edge, with a small label above the plot. */
function ZoneEdge({ value, label }: { value: number; label: string }) {
  const { innerHeight } = useChartStable();
  const scale = useYScale();
  const x = scale(value);
  if (!Number.isFinite(x)) {
    return null;
  }
  return (
    <g pointerEvents="none">
      <line
        stroke="var(--chart-foreground)"
        strokeOpacity={0.14}
        x1={x}
        x2={x}
        y1={-4}
        y2={innerHeight}
      />
      <text
        aria-hidden
        fill="var(--chart-foreground-muted)"
        fontSize={10}
        textAnchor="end"
        x={x - 4}
        y={-6}
      >
        {label}
      </text>
    </g>
  );
}

function TimingChart({
  rows,
  label,
  zone,
}: {
  rows: TimingRow[];
  label: string;
  zone: { to: number; label: string };
}) {
  const data = rows.map((row) => ({
    library: row.name,
    ms: row.ms,
    color: barColor(row.id),
  }));
  return (
    <InView className={CHART_BOX}>
      <BarChart
        aspectRatio="auto"
        barGap={0.62}
        className="h-full"
        data={data}
        margin={{ ...BAR_MARGIN, top: 20 }}
        orientation="horizontal"
        xDataKey="library"
      >
        <ReferenceArea
          fadeEdges={false}
          fill="var(--chart-foreground)"
          fillOpacity={0.05}
          stroke="transparent"
          y1={0}
          y2={zone.to}
        />
        <Grid fadeVertical horizontal={false} vertical />
        <ZoneEdge label={zone.label} value={zone.to} />
        <Bar colorKey="color" dataKey="ms" lineCap="butt" />
        <BarYAxis />
        <ChartTooltip
          rows={(point) => [
            {
              color: String(point.color),
              label,
              value: `${Number(point.ms).toFixed(1)} ms`,
            },
          ]}
          showCrosshair={false}
        />
      </BarChart>
    </InView>
  );
}

export function MountChart({ rows }: { rows: TimingRow[] }) {
  return <TimingChart label="Mount" rows={rows} zone={MOUNT_ZONE} />;
}

export function UpdateChart({ rows }: { rows: TimingRow[] }) {
  return <TimingChart label="Update" rows={rows} zone={UPDATE_ZONE} />;
}

/** Every library's total; Bklit stacks its own code and what Motion adds (hatched). */
export function BundleChart({ rows }: { rows: BundleRow[] }) {
  const hatchId = `compare-motion-${useId().replace(/:/g, "")}`;
  const data = rows.map((row) => ({
    library: row.name,
    core: row.core,
    motion: row.motion,
    total: row.total,
    color: barColor(row.id),
  }));
  return (
    <InView className={CHART_BOX}>
      <BarChart
        aspectRatio="auto"
        barGap={0.62}
        className="h-full"
        data={data}
        margin={BAR_MARGIN}
        orientation="horizontal"
        stacked
        xDataKey="library"
      >
        <PatternPreset
          color="var(--background)"
          id={hatchId}
          opacity={0.55}
          preset="diagonal-up"
        />
        <Grid fadeVertical horizontal={false} vertical />
        <Bar colorKey="color" dataKey="core" lineCap="butt" />
        <Bar
          dataKey="motion"
          fill="var(--chart-1)"
          lineCap="butt"
          pattern={`url(#${hatchId})`}
        />
        <BarYAxis />
        <ChartTooltip
          rows={(point) =>
            Number(point.motion) > 0
              ? [
                  {
                    color: String(point.color),
                    label: "Without Motion",
                    value: `${Number(point.core).toFixed(1)} KB`,
                  },
                  {
                    color: String(point.color),
                    label: "Total",
                    value: `${Number(point.total).toFixed(1)} KB`,
                  },
                ]
              : [
                  {
                    color: String(point.color),
                    label: "gzip",
                    value: `${Number(point.total).toFixed(1)} KB`,
                  },
                ]
          }
          showCrosshair={false}
        />
      </BarChart>
    </InView>
  );
}

export interface CoverageRow {
  id: string;
  name: string;
  score: number;
  /** "6½ of 8". */
  label: string;
}

export function CoverageChart({ rows }: { rows: CoverageRow[] }) {
  const data = rows.map((row) => ({
    library: row.name,
    score: row.score,
    label: row.label,
    color: barColor(row.id),
  }));
  return (
    <InView className={CHART_BOX}>
      <BarChart
        aspectRatio="auto"
        barGap={0.62}
        className="h-full"
        data={data}
        margin={BAR_MARGIN}
        orientation="horizontal"
        xDataKey="library"
      >
        <Grid fadeVertical horizontal={false} vertical />
        <Bar colorKey="color" dataKey="score" lineCap="butt" />
        <BarYAxis />
        <ChartTooltip
          rows={(point) => [
            {
              color: String(point.color),
              label: "Features covered",
              value: String(point.label),
            },
          ]}
          showCrosshair={false}
        />
      </BarChart>
    </InView>
  );
}

/** One thin, square-capped bar per scored feature: full, half or stub. */
export function FeatureSparkline({
  values,
  label,
  highlight = false,
}: {
  values: { label: string; value: number }[];
  /** Accessible name, e.g. "Feature coverage, 6½ of 8". */
  label: string;
  /** Bklit's row: drawn in the chart accent. */
  highlight?: boolean;
}) {
  return (
    <InView className="h-6 w-[60px]">
      <BarSparkline
        aria-label={label}
        barGap={4}
        barRadius={0}
        color={highlight ? "var(--chart-1)" : "var(--muted-foreground)"}
        data={values}
        dataKey="value"
        height={24}
        interactive={false}
        padding={0}
        width={60}
        yDomain={[0, 1]}
      />
    </InView>
  );
}

/**
 * A Bklit pattern preset as a quiet texture filling its positioned ancestor.
 * Sits behind content (`-z-1`), so the ancestor must create a stacking context.
 */
export function PatternTexture({
  preset,
  opacity = 0.24,
  className,
}: {
  preset: PatternPresetKey;
  opacity?: number;
  className?: string;
}) {
  const id = `compare-texture-${useId().replace(/:/g, "")}`;
  return (
    <svg
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-1 size-full",
        className
      )}
    >
      <PatternPreset
        color="currentColor"
        id={id}
        opacity={opacity}
        preset={preset}
      />
      <rect fill={`url(#${id})`} height="100%" width="100%" />
    </svg>
  );
}
