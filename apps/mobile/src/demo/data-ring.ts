import type { RingData } from "@bklitui/native/charts";

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647 - 0.5;
  };
}

/** Web ring-chart docs data, jittered by the Shuffle seed. */
export function ringData(seed: number): RingData[] {
  const rand = noise(seed + 23);
  const jitter = seed === 0 ? 0 : 1;
  const base = [
    { label: "Move", value: 420, maxValue: 600 },
    { label: "Exercise", value: 24, maxValue: 30 },
    { label: "Stand", value: 9, maxValue: 12 },
    { label: "Steps", value: 7200, maxValue: 10_000 },
  ];
  return base.map((d) => ({
    ...d,
    value: Math.max(0, Math.round(d.value * (1 + jitter * rand() * 0.6))),
  }));
}

/** Storage by category, as fractions of a plan limit. */
export function storageData(seed: number): RingData[] {
  const rand = noise(seed + 29);
  const jitter = seed === 0 ? 0 : 1;
  return [
    { label: "Photos", value: 68, maxValue: 100, color: "#6366f1" },
    { label: "Docs", value: 42, maxValue: 100, color: "#a5b4fc" },
    { label: "Mail", value: 23, maxValue: 100, color: "#facc15" },
  ].map((d) => ({
    ...d,
    value: Math.max(
      2,
      Math.min(100, Math.round(d.value + jitter * rand() * 50))
    ),
  }));
}
