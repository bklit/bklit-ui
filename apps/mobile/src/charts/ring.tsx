import {
  Ring,
  RingCenter,
  RingChart,
  RingGrid,
  RingLabels,
} from "@bklitui/native/charts";
import { useMemo } from "react";
import { ringData, storageData } from "../demo/data-ring";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage, useChartHaptics } from "../demo/ui";

export function RingPage() {
  return (
    <DemoPage
      subtitle="Concentric progress rings. Touch a ring to see its value."
      title="Ring"
    >
      <ActivityExample />
      <ThreeQuarterExample />
      <SemicircleExample />
    </DemoPage>
  );
}

function ActivityExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(() => ringData(seed), [seed]);
  return (
    <ChartCard note="Docs: Ring chart" title="Activity">
      <RingChart
        data={data}
        key={replayKey}
        onActiveIndexChange={onActiveIndexChange}
        style={{ maxWidth: 320 }}
      >
        {data.map((item, index) => (
          <Ring index={index} key={item.label} />
        ))}
        <RingCenter />
      </RingChart>
    </ChartCard>
  );
}

function ThreeQuarterExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(() => ringData(seed), [seed]);
  return (
    <ChartCard
      note="RingGrid + RingLabels, 6 → 3 o'clock"
      title="Three quarter"
    >
      <RingChart
        data={data}
        endAngle={Math.PI / 2}
        key={replayKey}
        onActiveIndexChange={onActiveIndexChange}
        startAngle={-Math.PI}
        style={{ maxWidth: 340 }}
      >
        <RingGrid />
        {data.map((item, index) => (
          <Ring index={index} key={item.label} />
        ))}
        <RingLabels colorByRing />
        <RingCenter defaultLabel="Activity" />
      </RingChart>
    </ChartCard>
  );
}

function SemicircleExample() {
  const { seed, replayKey } = useDemo();
  const { onActiveIndexChange } = useChartHaptics();
  const data = useMemo(() => storageData(seed), [seed]);
  return (
    <ChartCard note="Half circle, butt caps, % centre" title="Storage">
      <RingChart
        baseInnerRadius={70}
        data={data}
        endAngle={Math.PI / 2}
        key={replayKey}
        onActiveIndexChange={onActiveIndexChange}
        ringGap={4}
        startAngle={-Math.PI / 2}
        strokeWidth={16}
        style={{ maxWidth: 340 }}
      >
        <RingGrid ticks={[0, 0.5, 1]} />
        {data.map((item, index) => (
          <Ring index={index} key={item.label} lineCap="butt" />
        ))}
        <RingLabels />
        <RingCenter defaultLabel="Used" suffix="%" />
      </RingChart>
    </ChartCard>
  );
}
