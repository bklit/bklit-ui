"use client"

// In your app (monorepo/npm): import { BarChart, Bar, BarXAxis, Grid, YAxis, ChartTooltip, waterfallData } from "@bklitui/ui/charts"
import { BarChart, Bar, BarXAxis, Grid, YAxis, ChartTooltip, waterfallData } from "@/components/charts"

const data = waterfallData([
  { label: "Revenue", value: 420, total: true },
  { label: "Services", value: 130 },
  { label: "COGS", value: -180 },
  { label: "Payroll", value: -140 },
  { label: "Marketing", value: -60 },
  { label: "Gross", total: true },
  { label: "Tax", value: -35 },
  { label: "Net", total: true },
]);

export default function Component() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-3xl">
        <BarChart data={data} xDataKey="label" margin={{ top: 8, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Bar dataKey="waterfallEnd" baseKey="waterfallStart" colorKey="waterfallColor" lineCap={4} />
  <YAxis formatValue={(v) => `$${v}`} />
  <BarXAxis />
  <ChartTooltip dotColor={(p) => String(p.waterfallColor)} />
</BarChart>
      </div>
    </main>
  )
}
