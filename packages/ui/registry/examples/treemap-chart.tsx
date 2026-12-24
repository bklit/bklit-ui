"use client"

// In your app (monorepo/npm): import { TreemapBreadcrumb, TreemapCells, TreemapChart, TreemapGroups, TreemapLabels, TreemapTooltip } from "@bklitui/ui/charts"
import { TreemapBreadcrumb, TreemapCells, TreemapChart, TreemapGroups, TreemapLabels, TreemapTooltip } from "@/components/charts"

const data = {
  name: "Budget",
  children: [
    {
      name: "Engineering",
      children: [
        { name: "Platform", value: 14.2 },
        { name: "Product", value: 12.6 },
        { name: "Cloud hosting", value: 9.8 },
        { name: "Security", value: 4.1 },
      ],
    },
    {
      name: "Sales",
      children: [
        { name: "Enterprise", value: 11.4 },
        { name: "Mid-market", value: 7.2 },
        { name: "Partnerships", value: 4.3 },
      ],
    },
    {
      name: "People",
      children: [
        { name: "Benefits", value: 4.8 },
        { name: "Recruiting", value: 2.9 },
      ],
    },
  ],
};

export default function Component() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-3xl">
        <TreemapChart
  data={data}
  formatOptions={{ maximumFractionDigits: 1 }}
  prefix="$"
  suffix="M"
>
  <TreemapBreadcrumb />
  <TreemapGroups />
  <TreemapCells />
  <TreemapLabels />
  <TreemapTooltip />
</TreemapChart>
      </div>
    </main>
  )
}
