import { router, Stack } from "expo-router";
import { DEMO_CHARTS, type DemoChart } from "./charts";
import { RANGE_OPTIONS, type RangeOption } from "./data";
import { type CrosshairStyle, useDemo } from "./state";

const CROSSHAIRS: CrosshairStyle[] = ["Gradient", "Dashed"];
const RANGE_LABELS: Record<RangeOption, string> = {
  "2W": "2 weeks",
  "4W": "4 weeks",
  "6W": "6 weeks",
};

/**
 * Native bottom toolbar: chart picker on the left (scales to any number of
 * charts), then Range / Crosshair options, Shuffle and Replay.
 */
export function DemoToolbar({ chart }: { chart: DemoChart }) {
  const { range, setRange, crosshair, setCrosshair, shuffle, replay } =
    useDemo();

  return (
    <Stack.Toolbar placement="bottom">
      <Stack.Toolbar.Menu title="Chart">
        <Stack.Toolbar.Icon sf={chart.icon} />
        <Stack.Toolbar.Label>{chart.title}</Stack.Toolbar.Label>
        {DEMO_CHARTS.map((c) => (
          <Stack.Toolbar.MenuAction
            icon={c.icon}
            isOn={c.slug === chart.slug}
            key={c.slug}
            onPress={() => router.setParams({ chart: c.slug })}
          >
            {c.title}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
      <Stack.Toolbar.Spacer />
      <Stack.Toolbar.Menu title="Options">
        <Stack.Toolbar.Icon sf="slider.horizontal.3" />
        <Stack.Toolbar.Menu inline title="Range">
          {RANGE_OPTIONS.map((r) => (
            <Stack.Toolbar.MenuAction
              isOn={r === range}
              key={r}
              onPress={() => setRange(r)}
            >
              {RANGE_LABELS[r]}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.Menu inline title="Crosshair">
          {CROSSHAIRS.map((c) => (
            <Stack.Toolbar.MenuAction
              isOn={c === crosshair}
              key={c}
              onPress={() => setCrosshair(c)}
            >
              {c}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
      </Stack.Toolbar.Menu>
      <Stack.Toolbar.Button icon="shuffle" onPress={shuffle} />
      <Stack.Toolbar.Button icon="arrow.counterclockwise" onPress={replay} />
    </Stack.Toolbar>
  );
}
