import { Gauge } from "@bklitui/native/charts";
import { gaugeValue } from "../demo/data-gauge";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage } from "../demo/ui";

const ZONES = [
  { from: 0, to: 60, color: "#10b981" },
  { from: 60, to: 85, color: "#facc15" },
  { from: 85, to: 100, color: "#ef4444" },
] as const;

export function GaugePage() {
  return (
    <DemoPage
      subtitle="Notched, solid and linear gauges. Shuffle to sweep to a new value."
      title="Gauge"
    >
      <NotchedExample />
      <GradientExample />
      <SpeedometerExample />
      <ZonesExample />
      <LinearExample />
    </DemoPage>
  );
}

function NotchedExample() {
  const { seed, replayKey } = useDemo();
  const value = gaugeValue(seed, 72);
  return (
    <ChartCard note="Docs: Gauge (default notches)" title="Storage used">
      <Gauge
        centerValue={value}
        defaultLabel="Used"
        key={replayKey}
        suffix="%"
        value={value}
      />
    </ChartCard>
  );
}

function GradientExample() {
  const { seed, replayKey } = useDemo();
  const value = gaugeValue(seed, 58);
  return (
    <ChartCard
      note="useGradient, notchCornerRadius, progressRing"
      title="Gradient"
    >
      <Gauge
        centerValue={value * 124}
        defaultLabel="Visitors"
        key={replayKey}
        notchCornerRadius={3}
        progressRing
        totalNotches={32}
        useGradient
        value={value}
      />
    </ChartCard>
  );
}

function SpeedometerExample() {
  const { seed, replayKey } = useDemo();
  const value = gaugeValue(seed, 64, 40);
  return (
    <ChartCard
      note={'arcStyle="solid", ruler with labels, needle'}
      title="Speedometer"
    >
      <Gauge
        activeGradient={["#38bdf8", "#6366f1"]}
        arcStyle="solid"
        centerValue={Math.round(value * 2.2)}
        defaultLabel="km/h"
        key={replayKey}
        needle={{ variant: "gradient", pivot: true }}
        ruler={{
          labels: { show: "majors", max: 220 },
          ticks: 44,
          majorEvery: 4,
        }}
        useGradient
        value={value}
      />
    </ChartCard>
  );
}

function ZonesExample() {
  const { seed, replayKey } = useDemo();
  const value = gaugeValue(seed, 78, 25);
  return (
    <ChartCard
      note={'zones, zoneDisplay="both", triangle needle'}
      title="CPU load"
    >
      <Gauge
        arcStyle="solid"
        centerValue={value}
        defaultLabel="CPU"
        endAngle={360}
        key={replayKey}
        needle={{ variant: "triangle", tip: "outer", pivot: true }}
        startAngle={180}
        suffix="%"
        value={value}
        zoneDisplay="both"
        zones={ZONES}
      />
    </ChartCard>
  );
}

function LinearExample() {
  const { seed, replayKey } = useDemo();
  const a = gaugeValue(seed, 82);
  const b = gaugeValue(seed + 1, 46);
  return (
    <ChartCard note={'orientation="linear"'} title="Linear">
      <Gauge
        centerValue={a}
        defaultLabel="Quota"
        key={`a-${replayKey}`}
        orientation="linear"
        style={{ paddingHorizontal: 6, paddingVertical: 12 }}
        suffix="%"
        useGradient
        value={a}
      />
      <Gauge
        activeFill="#6366f1"
        centerValue={b}
        defaultLabel="Battery"
        key={`b-${replayKey}`}
        labelAlign="center"
        labelPlacement="right"
        notchCornerRadius={2}
        orientation="linear"
        style={{ paddingHorizontal: 6, paddingVertical: 12 }}
        suffix="%"
        totalNotches={24}
        uniformWidth={false}
        value={b}
      />
    </ChartCard>
  );
}
