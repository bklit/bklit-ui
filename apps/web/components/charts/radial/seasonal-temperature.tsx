"use client";
import {
  RadialArea,
  RadialAxis,
  RadialCenter,
  RadialChart,
  RadialLine,
  RadialScrubber,
  type RadialSeries,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { sfTemperatureData } from "./sf-temperature-data";

const temperatureSeries: RadialSeries[] = [
  { dataKey: "avg", label: "Daily average", color: "var(--chart-1)" },
];

const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const annual = {
  avg:
    sfTemperatureData.reduce((sum, d) => sum + d.avg, 0) /
    sfTemperatureData.length,
  min: Math.min(...sfTemperatureData.map((d) => d.min)),
  max: Math.max(...sfTemperatureData.map((d) => d.max)),
  minmin: Math.min(...sfTemperatureData.map((d) => d.minmin)),
  maxmax: Math.max(...sfTemperatureData.map((d) => d.maxmax)),
};

function TemperatureRange({
  label,
  low,
  high,
  opacity,
}: {
  label: string;
  low: number;
  high: number;
  opacity: number;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className="h-2 w-3 shrink-0 rounded-sm"
        style={{ background: "var(--chart-1)", opacity }}
      />
      <span className="flex-1 text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">
        {Math.round(low)}–{Math.round(high)}°F
      </span>
    </div>
  );
}

export function SeasonalTemperature({
  className,
  readout = "side",
}: {
  className?: string;
  readout?: "side" | "center";
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const day = hovered === null ? null : sfTemperatureData[hovered];
  const stats = day ?? annual;

  return (
    <div className="flex w-full flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
      <div className={cn("w-full shrink-0", className)}>
        <RadialChart
          angleType="time"
          data={sfTemperatureData}
          hoveredIndex={hovered}
          maxValue="auto"
          minValue="auto"
          niceValues={false}
          onHoverChange={setHovered}
          series={temperatureSeries}
          valueKeys={["minmin", "maxmax"]}
          xDataKey="date"
        >
          <RadialAxis showCircle={false} showValueLabels={false} />
          <RadialArea
            baseDataKey="minmin"
            color="var(--chart-1)"
            curve="linear"
            dataKey="maxmax"
            fillOpacity={0.14}
            rampFrom={1}
            stroke="none"
          />
          <RadialArea
            baseDataKey="min"
            color="var(--chart-1)"
            curve="linear"
            dataKey="max"
            fillOpacity={0.3}
            rampFrom={1}
            stroke="none"
          />
          <RadialLine dataKey="avg" strokeWidth={1.5} />
          <RadialScrubber variant="gradient" />
          {readout === "center" && (
            <RadialCenter>
              {() => (
                <>
                  <span className="font-semibold text-[clamp(0.875rem,22cqw,1.5rem)] tabular-nums leading-none tracking-tight">
                    {stats.avg.toFixed(1)}°F
                  </span>
                  <span className="mt-1 whitespace-nowrap text-muted-foreground text-xs">
                    {day ? dayFormat.format(day.date) : "SFO · Avg"}
                  </span>
                </>
              )}
            </RadialCenter>
          )}
        </RadialChart>
      </div>
      {readout === "side" && (
        <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
          <div>
            <div className="font-semibold text-3xl tabular-nums tracking-tight">
              {stats.avg.toFixed(1)}°F
            </div>
            <div className="text-muted-foreground text-xs">
              {day
                ? `average on ${dayFormat.format(day.date)}`
                : "annual average"}
            </div>
          </div>
          <div className="flex flex-col gap-1.5 border-t pt-3">
            <TemperatureRange
              high={stats.max}
              label={day ? "Normal low–high" : "Normal range"}
              low={stats.min}
              opacity={0.45}
            />
            <TemperatureRange
              high={stats.maxmax}
              label="Record low–high"
              low={stats.minmin}
              opacity={0.2}
            />
          </div>
        </div>
      )}
    </div>
  );
}
