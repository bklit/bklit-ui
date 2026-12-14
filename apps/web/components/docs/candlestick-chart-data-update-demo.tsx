"use client";

import {
  Candlestick,
  CandlestickChart,
  Grid,
  type OHLCDataPoint,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import {
  DataUpdateReplayButton,
  DataUpdateSwitcher,
  seededNoise,
} from "@/components/docs/data-update-demo-controls";

type DateRange = "1m" | "3m";
type Ticker = "acme" | "nano";

const RANGES = [
  { value: "1m", label: "1M" },
  { value: "3m", label: "3M" },
] as const;

const TICKERS = [
  { value: "acme", label: "ACME" },
  { value: "nano", label: "NANO" },
] as const;

const TICKER_START: Record<Ticker, number> = { acme: 180, nano: 12 };
const START = new Date("2025-01-01").getTime();
const DAY_MS = 86_400_000;

function tickerData(ticker: Ticker): OHLCDataPoint[] {
  const seed = ticker === "acme" ? 0 : 500;
  let close = TICKER_START[ticker];
  return Array.from({ length: 60 }, (_, index) => {
    const open = close;
    const drift = (seededNoise(index + seed) - 0.48) * 0.06 * open;
    close = Math.max(1, open + drift);
    const wick = 0.02 * open;
    return {
      date: new Date(START + index * DAY_MS),
      open,
      close,
      high: Math.max(open, close) + seededNoise(index + seed + 1) * wick,
      low: Math.min(open, close) - seededNoise(index + seed + 2) * wick,
    };
  });
}

const DATA: Record<Ticker, OHLCDataPoint[]> = {
  acme: tickerData("acme"),
  nano: tickerData("nano"),
};

export function CandlestickChartDataUpdateDemo() {
  const [range, setRange] = useState<DateRange>("1m");
  const [ticker, setTicker] = useState<Ticker>("acme");
  const [replayKey, setReplayKey] = useState(0);
  const data = useMemo(
    () => DATA[ticker].slice(range === "1m" ? -30 : -60),
    [range, ticker]
  );

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataUpdateSwitcher
          label="Range"
          onChange={setRange}
          options={RANGES}
          value={range}
        />
        <DataUpdateSwitcher
          label="Ticker"
          onChange={setTicker}
          options={TICKERS}
          value={ticker}
        />
        <div className="mx-1 h-5 w-px bg-border" />
        <DataUpdateReplayButton onReplay={() => setReplayKey((k) => k + 1)} />
      </div>
      <div className="relative" key={replayKey}>
        <CandlestickChart data={data}>
          <Grid horizontal />
          <Candlestick />
          <YAxis />
          <XAxis />
        </CandlestickChart>
      </div>
    </div>
  );
}
