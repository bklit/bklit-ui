/**
 * OHLC demo data: a seeded random walk of daily candles from Mon 5 Jan 2026,
 * so "Shuffle" morphs every candle.
 */

export interface OhlcRow extends Record<string, unknown> {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
}

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647 - 0.5;
  };
}

/** Daily candles: gentle uptrend, weekly swing, a couple of sharp days. */
export function ohlcData(days: number, seed: number, start = 182): OhlcRow[] {
  const rand = noise(seed + 23);
  let close = start;
  return Array.from({ length: days }, (_, i) => {
    const open = close + rand() * 1.6;
    const drift = 0.35 + Math.sin((i / 7) * 2 * Math.PI) * 1.4;
    const shock = i % 9 === 4 ? rand() * 9 : 0;
    close = Math.max(20, open + drift + rand() * 5 + shock);
    const top = Math.max(open, close);
    const bottom = Math.min(open, close);
    const round = (v: number) => Math.round(v * 100) / 100;
    return {
      date: new Date(2026, 0, 5 + i),
      open: round(open),
      high: round(top + Math.abs(rand()) * 3.2 + 0.3),
      low: round(bottom - Math.abs(rand()) * 3.2 - 0.3),
      close: round(close),
    };
  });
}
