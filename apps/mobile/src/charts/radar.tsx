import {
  RadarArea,
  RadarAxis,
  RadarChart,
  RadarGrid,
  RadarLabels,
  RadarTooltip,
} from "@bklitui/native/charts";
import { ImpactFeedbackStyle, impactAsync, selectionAsync } from "expo-haptics";
import { useCallback, useMemo } from "react";
import {
  playerData,
  playerMetrics,
  productData,
  productMetrics,
} from "../demo/data-radar";
import { useDemo } from "../demo/state";
import { ChartCard, DemoPage } from "../demo/ui";

/** Tick per axis, light tap when the touched series changes. */
function useRadarHaptics() {
  const onActiveIndexChange = useCallback((index: number | null) => {
    if (index !== null) {
      selectionAsync();
    }
  }, []);
  const onHoverChange = useCallback((index: number | null) => {
    if (index !== null) {
      impactAsync(ImpactFeedbackStyle.Light);
    }
  }, []);
  return { onActiveIndexChange, onHoverChange };
}

export function RadarPage() {
  return (
    <DemoPage
      subtitle="Drag across the chart to pick an axis; the nearest series lights up."
      title="Radar"
    >
      <PlayersExample />
      <ProductsExample />
      <CircleGridExample />
    </DemoPage>
  );
}

function PlayersExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useRadarHaptics();
  const data = useMemo(() => playerData(seed), [seed]);
  return (
    <ChartCard note="Docs: Radar chart" title="Player comparison">
      <RadarChart
        data={data}
        key={replayKey}
        metrics={playerMetrics}
        {...haptics}
      >
        <RadarGrid />
        <RadarAxis />
        <RadarLabels />
        {data.map((d, i) => (
          <RadarArea index={i} key={d.label} />
        ))}
        <RadarTooltip />
      </RadarChart>
    </ChartCard>
  );
}

function ProductsExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useRadarHaptics();
  const data = useMemo(() => productData(seed), [seed]);
  return (
    <ChartCard
      note="Three series, custom colours, no points"
      title="Product scores"
    >
      <RadarChart
        data={data}
        key={replayKey}
        levels={4}
        metrics={productMetrics}
        {...haptics}
      >
        <RadarGrid showLabels={false} />
        <RadarAxis />
        <RadarLabels />
        {data.map((d, i) => (
          <RadarArea index={i} key={d.label} showPoints={false} />
        ))}
        <RadarTooltip formatValue={(v) => `${v}/100`} />
      </RadarChart>
    </ChartCard>
  );
}

function CircleGridExample() {
  const { seed, replayKey } = useDemo();
  const haptics = useRadarHaptics();
  const data = useMemo(() => playerData(seed).slice(0, 1), [seed]);
  return (
    <ChartCard
      note={'RadarGrid shape="circle", slower reveal'}
      title="Circle grid"
    >
      <RadarChart
        data={data}
        enterDurationMs={1800}
        key={replayKey}
        metrics={playerMetrics}
        {...haptics}
      >
        <RadarGrid shape="circle" />
        <RadarAxis />
        <RadarLabels />
        <RadarArea activeFillOpacity={0.4} fillOpacity={0.25} index={0} />
        <RadarTooltip />
      </RadarChart>
    </ChartCard>
  );
}
