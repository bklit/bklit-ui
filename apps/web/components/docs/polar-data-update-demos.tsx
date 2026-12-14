"use client";

import {
  PieCenter,
  PieChart,
  PieSlice,
  Ring,
  RingCenter,
  RingChart,
} from "@bklitui/ui/charts";
import { useState } from "react";
import {
  DataUpdateReplayButton,
  DataUpdateSwitcher,
} from "@/components/docs/data-update-demo-controls";

type Period = "q1" | "q2" | "q3";

const PERIODS = [
  { value: "q1", label: "Q1" },
  { value: "q2", label: "Q2" },
  { value: "q3", label: "Q3" },
] as const;

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];
const CATEGORIES = ["Electronics", "Clothing", "Food"];

const SALES: Record<Period, number[]> = {
  q1: [4250, 3120, 2100],
  q2: [2600, 4800, 1500],
  q3: [5200, 1400, 3900],
};

const SESSIONS: Record<Period, number[]> = {
  q1: [4250, 3120, 2100],
  q2: [2400, 4600, 3700],
  q3: [4900, 1200, 4300],
};

function Controls({
  period,
  setPeriod,
  onReplay,
}: {
  period: Period;
  setPeriod: (period: Period) => void;
  onReplay: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <DataUpdateSwitcher
        label="Quarter"
        onChange={setPeriod}
        options={PERIODS}
        value={period}
      />
      <div className="mx-1 h-5 w-px bg-border" />
      <DataUpdateReplayButton onReplay={onReplay} />
    </div>
  );
}

export function PieChartDataUpdateDemo() {
  const [period, setPeriod] = useState<Period>("q1");
  const [replayKey, setReplayKey] = useState(0);
  const data = CATEGORIES.map((label, index) => ({
    label,
    value: SALES[period][index] ?? 0,
    color: COLORS[index],
  }));

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <Controls
        onReplay={() => setReplayKey((k) => k + 1)}
        period={period}
        setPeriod={setPeriod}
      />
      <PieChart data={data} innerRadius={70} key={replayKey} size={280}>
        {data.map((item, index) => (
          <PieSlice index={index} key={item.label} />
        ))}
        <PieCenter defaultLabel="Sales" />
      </PieChart>
    </div>
  );
}

export function RingChartDataUpdateDemo() {
  const [period, setPeriod] = useState<Period>("q1");
  const [replayKey, setReplayKey] = useState(0);
  const data = ["Organic", "Paid", "Email"].map((label, index) => ({
    label,
    value: SESSIONS[period][index] ?? 0,
    maxValue: 5000,
    color: COLORS[index],
  }));

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <Controls
        onReplay={() => setReplayKey((k) => k + 1)}
        period={period}
        setPeriod={setPeriod}
      />
      <RingChart data={data} key={replayKey} size={300}>
        {data.map((item, index) => (
          <Ring index={index} key={item.label} />
        ))}
        <RingCenter defaultLabel="Total Sessions" />
      </RingChart>
    </div>
  );
}
