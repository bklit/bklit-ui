/** Rescale per "New data" step: step 0 is the data as given. */
const SCALES = [1, 0.45, 1.75, 0.8];

/**
 * Demo data for "New data": numeric `keys` of each row rescaled by the same
 * per-row factor (so OHLC rows stay valid), enough to move the y domain.
 */
export function varyRows<T extends Record<string, unknown>>(
  rows: readonly T[],
  keys: readonly (keyof T & string)[],
  step: number
): T[] {
  if (step === 0) {
    return rows as T[];
  }
  const scale = SCALES[step % SCALES.length] ?? 1;
  return rows.map((row, i) => {
    const factor = scale * (1 + 0.25 * Math.sin(i * 1.7 + step * 2.3));
    const next: Record<string, unknown> = { ...row };
    for (const key of keys) {
      const value = row[key];
      if (typeof value === "number") {
        next[key] = Math.round(value * factor * 100) / 100;
      }
    }
    return next as T;
  });
}
