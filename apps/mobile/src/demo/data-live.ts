import type { LiveLinePoint } from "@bklitui/native/charts";
import { useEffect, useRef, useState } from "react";

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647 - 0.5;
  };
}

interface LiveOptions {
  /** Starting value. */
  start: number;
  /** Ms between points. */
  intervalMs: number;
  /** Seconds of history kept (≥ the chart window). */
  keepSecs: number;
  /** Momentum noise per tick (web demo ≈ 0.008). */
  volatility?: number;
  /** Changes reseed the history (Shuffle / Replay). */
  seed: number;
  /** Values are rounded to this many decimals. Default: 2. */
  decimals?: number;
}

/**
 * Web live demo's momentum random walk: a seeded history, then a new point
 * every `intervalMs` until unmount.
 */
export function useLiveData({
  start,
  intervalMs,
  keepSecs,
  volatility = 0.008,
  seed,
  decimals = 2,
}: LiveOptions) {
  const [data, setData] = useState<LiveLinePoint[]>([]);
  const [value, setValue] = useState(start);
  const price = useRef(start);
  const momentum = useRef(0);
  const scale = 10 ** decimals;

  // Seed the visible history so the chart starts full.
  useEffect(() => {
    const rand = noise(seed + 31);
    const now = Date.now() / 1000;
    const count = Math.ceil((keepSecs * 1000) / intervalMs);
    let p = start;
    let mom = 0;
    const history: LiveLinePoint[] = [];
    for (let i = count; i > 0; i--) {
      mom = mom * 0.9 + (rand() + 0.02) * volatility * 1.5;
      p = Math.max(1, p * (1 + mom));
      history.push({
        time: now - (i * intervalMs) / 1000,
        value: Math.round(p * scale) / scale,
      });
    }
    price.current = p;
    momentum.current = mom;
    setData(history);
    setValue(Math.round(p * scale) / scale);
  }, [seed, start, intervalMs, keepSecs, volatility, scale]);

  useEffect(() => {
    const id = setInterval(() => {
      momentum.current =
        momentum.current * 0.88 + (Math.random() - 0.48) * volatility;
      momentum.current *= 0.995;
      price.current = Math.max(1, price.current * (1 + momentum.current));
      const v = Math.round(price.current * scale) / scale;
      const now = Date.now() / 1000;
      setData((prev) => [
        ...prev.filter((p) => p.time >= now - keepSecs),
        { time: now, value: v },
      ]);
      setValue(v);
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, keepSecs, volatility, scale]);

  return { data, value };
}
