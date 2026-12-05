import {
  LiveGrid,
  LiveLine,
  LiveLineChart,
  type LiveLinePoint,
  LiveTooltip,
  LiveXAxis,
  LiveYAxis,
  lightChartTheme,
} from "@bklitui/native/charts";
import { selectionAsync } from "expo-haptics";
import { useCallback } from "react";
import type { RangeOption } from "../demo/data";
import { useLiveData } from "../demo/data-live";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage } from "../demo/ui";

/** Range picks the visible window. */
const WINDOW_SECS: Record<RangeOption, number> = {
  "2W": 15,
  "4W": 30,
  "6W": 60,
};

const usd = (v: number) => `$${v.toFixed(2)}`;
const bpm = (v: number) => `${Math.round(v)} bpm`;

function useScrubHaptics() {
  return useCallback((point: LiveLinePoint | null) => {
    if (point) {
      selectionAsync();
    }
  }, []);
}

export function LivePage() {
  return (
    <DemoPage
      subtitle="Streaming data. Range sets the window, Shuffle reseeds, drag to inspect."
      title="Live line"
    >
      <PriceExample />
      <MomentumExample />
      <FastExample />
    </DemoPage>
  );
}

function PriceExample() {
  const { range, seed, replayKey, indicatorDasharray } = useDemo();
  const window = WINDOW_SECS[range];
  const { data, value } = useLiveData({
    start: 142.5,
    intervalMs: 600,
    keepSecs: window * 2,
    seed: seed * 100 + replayKey,
  });
  const onScrubChange = useScrubHaptics();
  return (
    <ChartCard note="Docs: Live line chart" title="Price">
      <LiveLineChart
        aspectRatio={1.35}
        data={data}
        key={replayKey}
        margin={{ left: 52, right: 64, bottom: 40 }}
        onScrubChange={onScrubChange}
        value={value}
        window={window}
      >
        <LiveGrid />
        <LiveLine formatValue={usd} />
        <LiveYAxis formatValue={usd} />
        <LiveXAxis />
        <LiveTooltip
          formatValue={usd}
          indicatorDasharray={indicatorDasharray}
          label="Price"
        />
      </LiveLineChart>
    </ChartCard>
  );
}

function MomentumExample() {
  const { range, seed, replayKey, indicatorDasharray } = useDemo();
  const window = WINDOW_SECS[range];
  const { data, value } = useLiveData({
    start: 64,
    intervalMs: 800,
    keepSecs: window * 2,
    volatility: 0.012,
    seed: seed * 100 + replayKey + 7,
  });
  const onScrubChange = useScrubHaptics();
  return (
    <ChartCard
      note="momentumColors, nowOffsetUnits={1}, no fill"
      title="Momentum"
    >
      <LiveLineChart
        aspectRatio={1.6}
        data={data}
        exaggerate
        key={replayKey}
        margin={{ bottom: 40 }}
        nowOffsetUnits={1}
        onScrubChange={onScrubChange}
        value={value}
        window={window}
      >
        <LiveGrid />
        <LiveLine
          badge={false}
          fill={false}
          momentumColors={{
            up: lightChartTheme.positive,
            down: lightChartTheme.negative,
            flat: lightChartTheme.linePrimary,
          }}
        />
        <LiveXAxis />
        <LiveTooltip
          formatValue={usd}
          indicatorDasharray={indicatorDasharray}
          label="Price"
        />
      </LiveLineChart>
    </ChartCard>
  );
}

function FastExample() {
  const { range, seed, replayKey, indicatorDasharray } = useDemo();
  const window = WINDOW_SECS[range] / 3;
  const { data, value } = useLiveData({
    start: 72,
    intervalMs: 250,
    keepSecs: window * 2,
    volatility: 0.02,
    seed: seed * 100 + replayKey + 13,
    decimals: 0,
  });
  const onScrubChange = useScrubHaptics();
  return (
    <ChartCard note="4 points a second, exaggerate" title="Heart rate">
      <LiveLineChart
        aspectRatio={1.8}
        data={data}
        exaggerate
        key={replayKey}
        lerpSpeed={0.15}
        margin={{ right: 72, bottom: 40 }}
        numXTicks={3}
        onScrubChange={onScrubChange}
        value={value}
        window={window}
      >
        <LiveLine formatValue={bpm} stroke="#ef4444" />
        <LiveXAxis />
        <LiveTooltip
          color="#ef4444"
          formatValue={bpm}
          indicatorDasharray={indicatorDasharray}
          label="Heart rate"
        />
      </LiveLineChart>
    </ChartCard>
  );
}
