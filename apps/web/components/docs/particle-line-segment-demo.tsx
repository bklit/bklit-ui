"use client";

import {
  Grid,
  LineChart,
  PARTICLE_LINE_GOLD,
  ParticleLine,
  type ParticleLineSegmentMode,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useState } from "react";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";

const MODES: { value: ParticleLineSegmentMode; label: string }[] = [
  { value: "swarm", label: "Swarm" },
  { value: "fill", label: "Fill" },
];

// Deterministic (no Math.random) so server and client agree on the first frame.
const data = Array.from({ length: 60 }, (_, index) => {
  const wave = Math.sin(index * 0.18);
  const noise = (Math.sin(index * 12.9898) * 43_758.5453) % 1;
  return {
    date: new Date(2026, 0, 1 + index),
    value: Math.round(
      14_000 + wave * 2600 + Math.abs(noise) * 1800 + index * 70
    ),
  };
});

export function ParticleLineSegmentDemo() {
  const [mode, setMode] = useState<ParticleLineSegmentMode>("swarm");

  return (
    <div className="w-full space-y-4">
      <SegmentedControl
        aria-label="Segment effect"
        render={
          <RadioGroupPrimitive
            onValueChange={(value) => setMode(value as ParticleLineSegmentMode)}
            value={mode}
          />
        }
      >
        {MODES.map((option) => (
          <SegmentedControlItem
            key={option.value}
            render={<RadioPrimitive.Root value={option.value} />}
          >
            {option.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <LineChart data={data}>
        <Grid horizontal />
        <ParticleLine
          colors={PARTICLE_LINE_GOLD}
          dataKey="value"
          segment={{ mode }}
          stroke="#ffd45e"
        />
        <XAxis />
        <YAxis orientation="left" />
      </LineChart>
    </div>
  );
}
