/** Gauge demo values; Shuffle picks new ones so the sweep re-animates. */

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647;
  };
}

/** A 0–100 value near `base`, jittered by the seed. */
export function gaugeValue(seed: number, base: number, spread = 30): number {
  if (seed === 0) {
    return base;
  }
  const rand = noise(seed + Math.round(base * 7));
  return Math.round(
    Math.min(100, Math.max(0, base + (rand() - 0.5) * spread * 2))
  );
}
