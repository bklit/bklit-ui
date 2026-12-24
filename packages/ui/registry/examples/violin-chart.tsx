"use client"

// In your app (monorepo/npm): import { BarChart, BarXAxis, Grid, Violin, violinData, ViolinBox, ViolinTooltip, YAxis } from "@bklitui/ui/charts"
import { BarChart, BarXAxis, Grid, Violin, violinData, ViolinBox, ViolinTooltip, YAxis } from "@/components/charts"

const formatMs = (value: number) => `${Math.round(value)} ms`;

const data = violinData(
  [
    { name: "Login", values: [82, 91, 96, 101, 104, 108, 110, 115, 119, 124, 131, 142, 158, 187] },
    { name: "Search", values: [148, 163, 171, 180, 188, 196, 204, 215, 228, 246, 271, 309, 352, 418] },
    { name: "Checkout", values: [172, 190, 198, 207, 213, 224, 301, 338, 352, 361, 370, 384, 402, 431] },
    { name: "Profile", values: [71, 76, 80, 84, 86, 89, 91, 94, 97, 101, 106, 112, 121, 139] },
  ],
  { bounds: [0, Number.POSITIVE_INFINITY] }
);

export default function Component() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-3xl">
        <BarChart data={data} xDataKey="name" margin={{ top: 16, right: 12, bottom: 40, left: 80 }} barGap={0.3}>
  <Grid horizontal />
  <Violin />
  <ViolinBox />
  <YAxis formatValue={formatMs} />
  <BarXAxis />
  <ViolinTooltip formatValue={formatMs} label="Response time by page" />
</BarChart>
      </div>
    </main>
  )
}
