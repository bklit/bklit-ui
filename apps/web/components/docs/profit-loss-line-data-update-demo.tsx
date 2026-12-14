"use client";

import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  ProfitLossLine,
  profitLossColor,
  resolveProfitLossTooltipLabel,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { curveLinear } from "d3-shape";
import { useMemo, useState } from "react";
import {
  DataUpdateReplayButton,
  DataUpdateSwitcher,
  seededNoise,
} from "@/components/docs/data-update-demo-controls";

type Period = "q1" | "q2" | "q3";

const PERIODS = [
  { value: "q1", label: "Q1" },
  { value: "q2", label: "Q2" },
  { value: "q3", label: "Q3" },
] as const;

const PERIOD_INDEX: Record<Period, number> = { q1: 0, q2: 1, q3: 2 };
const START = new Date("2025-01-01").getTime();
const DAY_MS = 86_400_000;

function periodData(period: Period) {
  const seed = PERIOD_INDEX[period];
  // Each quarter swings around zero by a different amount, so the y-domain
  // and the zero line move as well as the shape.
  const amplitude = [600, 2400, 250][seed] ?? 600;
  return Array.from({ length: 30 }, (_, index) => ({
    date: new Date(START + (seed * 30 + index) * DAY_MS),
    pnl: Math.round(
      amplitude *
        (Math.sin(index * 0.35 + seed * 2) +
          (seededNoise(index + seed * 50) - 0.5) * 0.8 +
          (seed === 1 ? 0.4 : -0.1))
    ),
  }));
}

export function ProfitLossLineDataUpdateDemo() {
  const [period, setPeriod] = useState<Period>("q1");
  const [replayKey, setReplayKey] = useState(0);
  const data = useMemo(() => periodData(period), [period]);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataUpdateSwitcher
          label="Quarter"
          onChange={setPeriod}
          options={PERIODS}
          value={period}
        />
        <div className="mx-1 h-5 w-px bg-border" />
        <DataUpdateReplayButton onReplay={() => setReplayKey((k) => k + 1)} />
      </div>
      <div className="relative" key={replayKey}>
        <LineChart data={data}>
          <Grid highlightRowValues={[0]} horizontal />
          <Line
            curve={curveLinear}
            dataKey="pnl"
            fadeEdges={false}
            showHighlight={false}
            stroke="transparent"
            strokeWidth={0}
          />
          <ProfitLossLine dataKey="pnl" />
          <YAxis />
          <XAxis />
          <ChartTooltip
            indicatorColor={(point) =>
              profitLossColor((point.pnl as number) ?? 0)
            }
            rows={(point) => {
              const value = (point.pnl as number) ?? 0;
              return [
                {
                  color: profitLossColor(value),
                  label: resolveProfitLossTooltipLabel(""),
                  value,
                },
              ];
            }}
          />
        </LineChart>
      </div>
    </div>
  );
}
