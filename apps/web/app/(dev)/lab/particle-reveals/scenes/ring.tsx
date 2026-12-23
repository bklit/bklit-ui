"use client";

import { Ring, RingCenter, RingChart } from "@bklitui/ui/charts";
import type { ParticleScene } from "./types";

const CHANNELS = [
  { label: "Organic", value: 82, maxValue: 100 },
  { label: "Paid", value: 64, maxValue: 100 },
  { label: "Referral", value: 47, maxValue: 100 },
];

const REGIONS = [
  { label: "Lisbon", value: 38, maxValue: 100 },
  { label: "Oslo", value: 91, maxValue: 100 },
  { label: "Seoul", value: 57, maxValue: 100 },
  { label: "Quito", value: 73, maxValue: 100 },
  { label: "Accra", value: 26, maxValue: 100 },
  { label: "Turin", value: 84, maxValue: 100 },
  { label: "Perth", value: 62, maxValue: 100 },
];

const GOAL = [{ label: "Goal", value: 72, maxValue: 100 }];

const SPRING = { type: "spring", stiffness: 60, damping: 16 } as const;

export const ringScenes: ParticleScene[] = [
  {
    id: "rings",
    label: "Rings",
    render: () => (
      <RingChart data={CHANNELS}>
        {CHANNELS.map((ring, i) => (
          <Ring index={i} key={ring.label} />
        ))}
        <RingCenter defaultLabel="Sessions" />
      </RingChart>
    ),
  },
  {
    id: "thin",
    label: "Many thin rings",
    render: () => (
      <RingChart
        baseInnerRadius={70}
        data={REGIONS}
        ringGap={7}
        strokeWidth={8}
      >
        {REGIONS.map((ring, i) => (
          <Ring index={i} key={ring.label} />
        ))}
      </RingChart>
    ),
  },
  {
    id: "gauge",
    label: "Thick semicircle",
    render: () => (
      <RingChart
        baseInnerRadius={130}
        data={GOAL}
        endAngle={Math.PI / 2}
        startAngle={-Math.PI / 2}
        strokeWidth={56}
      >
        <Ring index={0} />
        <RingCenter defaultLabel="Goal" suffix="%" />
      </RingChart>
    ),
  },
  {
    id: "butt",
    label: "Butt caps, spring",
    render: () => (
      <RingChart
        baseInnerRadius={90}
        data={CHANNELS}
        enterTransition={SPRING}
        ringGap={4}
        strokeWidth={28}
      >
        {CHANNELS.map((ring, i) => (
          <Ring index={i} key={ring.label} lineCap="butt" />
        ))}
        <RingCenter defaultLabel="Sessions" />
      </RingChart>
    ),
  },
];
