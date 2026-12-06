import { useLocalSearchParams } from "expo-router";
import { findDemoChart } from "../demo/charts";
import { DemoToolbar } from "../demo/toolbar";

/** One screen; the toolbar picker swaps charts via `?chart=<slug>`. */
export default function DemoScreen() {
  const { chart: slug } = useLocalSearchParams<{ chart?: string }>();
  const chart = findDemoChart(slug);
  const { Page } = chart;
  return (
    <>
      {/* Keyed so switching charts starts at the top with a fresh reveal. */}
      <Page key={chart.slug} />
      <DemoToolbar chart={chart} />
    </>
  );
}
