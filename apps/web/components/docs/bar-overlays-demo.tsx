"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  BarYAxis,
  type ChartMarker,
  ChartMarkers,
  ChartTooltip,
  Grid,
  MarkerTooltipContent,
  ReferenceArea,
  useActiveMarkers,
} from "@bklitui/ui/charts";

const browserData = [
  { browser: "Chrome", users: 275 },
  { browser: "Safari", users: 200 },
  { browser: "Firefox", users: 187 },
  { browser: "Edge", users: 173 },
  { browser: "Other", users: 90 },
];

const signupData = [
  { day: "2026-03-02", signups: 42 },
  { day: "2026-03-03", signups: 48 },
  { day: "2026-03-04", signups: 51 },
  { day: "2026-03-05", signups: 86 },
  { day: "2026-03-06", signups: 94 },
  { day: "2026-03-07", signups: 71 },
  { day: "2026-03-08", signups: 66 },
  { day: "2026-03-09", signups: 102 },
];

const releaseMarkers: ChartMarker[] = [
  { date: new Date(2026, 2, 5), icon: "🚀", title: "v2.0 launch" },
  { date: new Date(2026, 2, 9), icon: "📣", title: "Newsletter" },
];

function ReleaseMarkerContent() {
  const active = useActiveMarkers(releaseMarkers);
  return active.length > 0 ? <MarkerTooltipContent markers={active} /> : null;
}

/** Horizontal bars: value axis, a value line and a value band. */
export function BarReferenceHorizontalDemo() {
  return (
    <div className="w-full">
      <BarChart
        aspectRatio="4 / 3"
        data={browserData}
        margin={{ left: 80 }}
        orientation="horizontal"
        xDataKey="browser"
      >
        <Grid
          fadeVertical
          highlightRowStroke="var(--chart-2)"
          highlightRowValues={[200]}
          horizontal={false}
          vertical
        />
        <ReferenceArea showMarkers strokeStyle="dashed" y1={150} y2={190} />
        <Bar dataKey="users" lineCap={4} />
        <BarYAxis />
        <BarXAxis />
        <ChartTooltip showCrosshair={false} />
      </BarChart>
    </div>
  );
}

/** Vertical bars on date categories: a category range and event markers. */
export function BarReferenceVerticalDemo() {
  return (
    <div className="w-full">
      <BarChart data={signupData} xDataKey="day">
        <Grid horizontal />
        <ReferenceArea strokeStyle="dashed" x1="2026-03-05" x2="2026-03-07" />
        <Bar dataKey="signups" lineCap={4} />
        <ChartMarkers items={releaseMarkers} />
        <BarXAxis maxLabels={4} />
        <ChartTooltip>
          <ReleaseMarkerContent />
        </ChartTooltip>
      </BarChart>
    </div>
  );
}
