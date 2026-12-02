"use client"

// In your app (monorepo/npm): import { GanttAxis, GanttBars, GanttChart, GanttDependencies, GanttGrid, GanttLabels, GanttToday, GanttTooltip, GanttWeekends } from "@bklitui/ui/charts"
import { GanttAxis, GanttBars, GanttChart, GanttDependencies, GanttGrid, GanttLabels, GanttToday, GanttTooltip, GanttWeekends } from "@/components/charts"

const day = (offset: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};

const config = {
  design: { label: "Design", color: "var(--chart-2)" },
  build: { label: "Build", color: "var(--chart-1)" },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
};

const tasks = [
  { id: "research", name: "Research", segments: [{ kind: "design", start: day(-4), end: day(2) }], progress: 1 },
  { id: "design", name: "Design", segments: [{ kind: "design", start: day(2), end: day(8) }], progress: 0.4, dependencies: ["research"] },
  { id: "api", name: "API", segments: [{ kind: "build", start: day(5), end: day(15) }], progress: 0.1, dependencies: [{ id: "research", type: "SS" }] },
  { id: "frontend", name: "Frontend", segments: [{ kind: "build", start: day(15), end: day(22) }], progress: 0, dependencies: ["design", "api"] },
  { id: "launch", name: "Launch", segments: [{ kind: "launch", start: day(22), end: day(24) }], progress: 0, dependencies: ["frontend"] },
];

export default function Component() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-3xl">
        <GanttChart barHeight={22} config={config} data={tasks} rowHeight={46}>
  <GanttLabels title="Task" width={160} />
  <GanttAxis position="top" />
  <GanttToday />
  <GanttWeekends />
  <GanttGrid fadeVertical strokeDasharray="3 3" />
  <GanttDependencies strokeDasharray="4 4" />
  <GanttBars radius={11} startLabel={false} track={false} />
  <GanttAxis position="bottom" />
  <GanttTooltip />
</GanttChart>
      </div>
    </main>
  )
}
