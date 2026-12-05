import type { RadarData, RadarMetric } from "@bklitui/native/charts";

/** Web radar docs: player stats, 0–100. */
export const playerMetrics: RadarMetric[] = [
  { key: "speed", label: "Speed" },
  { key: "power", label: "Power" },
  { key: "technique", label: "Technique" },
  { key: "stamina", label: "Stamina" },
  { key: "vision", label: "Vision" },
  { key: "defense", label: "Defense" },
];

export const productMetrics: RadarMetric[] = [
  { key: "design", label: "Design" },
  { key: "speed", label: "Speed" },
  { key: "price", label: "Price" },
  { key: "support", label: "Support" },
  { key: "docs", label: "Docs" },
];

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647 - 0.5;
  };
}

/** Jitter every value by up to ±`spread` on Shuffle (seed 0 = base data). */
function jitter(base: RadarData[], seed: number, spread: number): RadarData[] {
  if (seed === 0) {
    return base;
  }
  const rand = noise(seed + 23);
  return base.map((d) => ({
    ...d,
    values: Object.fromEntries(
      Object.entries(d.values).map(([k, v]) => [
        k,
        Math.round(Math.min(100, Math.max(5, v + rand() * spread * 2))),
      ])
    ),
  }));
}

export function playerData(seed: number): RadarData[] {
  return jitter(
    [
      {
        label: "Player A",
        values: {
          speed: 85,
          power: 70,
          technique: 90,
          stamina: 75,
          vision: 82,
          defense: 55,
        },
      },
      {
        label: "Player B",
        values: {
          speed: 65,
          power: 95,
          technique: 60,
          stamina: 88,
          vision: 58,
          defense: 84,
        },
      },
    ],
    seed,
    20
  );
}

export function productData(seed: number): RadarData[] {
  return jitter(
    [
      {
        label: "Bklit",
        color: "#6366f1",
        values: { design: 92, speed: 88, price: 70, support: 76, docs: 85 },
      },
      {
        label: "Rival",
        color: "#10b981",
        values: { design: 64, speed: 72, price: 90, support: 58, docs: 52 },
      },
      {
        label: "Legacy",
        color: "#ef4444",
        values: { design: 40, speed: 50, price: 60, support: 85, docs: 70 },
      },
    ],
    seed,
    15
  );
}
