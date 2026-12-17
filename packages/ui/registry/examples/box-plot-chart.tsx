"use client"

// In your app (monorepo/npm): import { BarChart, Bar, BarWhisker, BarTick, BarXAxis, Grid, YAxis, ChartTooltip, boxPlotData } from "@bklitui/ui/charts"
import { BarChart, Bar, BarWhisker, BarTick, BarXAxis, Grid, YAxis, ChartTooltip, boxPlotData } from "@/components/charts"

const data = boxPlotData([
  { endpoint: "/login", values: [118, 96, 141, 102, 248, 110, 125, 99] },
  { endpoint: "/search", values: [231, 305, 198, 274, 620, 255, 240, 288] },
  { endpoint: "/checkout", values: [402, 377, 455, 389, 420, 910, 398, 431] },
  { endpoint: "/profile", values: [84, 92, 77, 101, 88, 95, 180, 90] },
]);

export default function Component() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-3xl">
        <BarChart data={data} xDataKey="endpoint" margin={{ top: 16, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <BarWhisker lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" />
  <Bar dataKey="boxQ3" baseKey="boxQ1" lineCap={4} />
  <BarTick valueKey="boxMedian" />
  <YAxis formatValue={(v) => `${v} ms`} />
  <BarXAxis />
  <ChartTooltip />
</BarChart>
      </div>
    </main>
  )
}
