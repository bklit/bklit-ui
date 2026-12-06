"use client";

import {
  ProjectPlanGantt,
  RoadmapGantt,
  ScheduleGantt,
  SubscriptionsGantt,
  VirtualizedGantt,
} from "@/components/charts/gantt/gantt-examples";
import type { Recipe } from "@/lib/recipes/types";

const GANTT_IMPORT = `import {
  GanttAxis,
  GanttBars,
  GanttChart,
  type GanttConfig,
  GanttGrid,
  GanttLabels,
  GanttToday,
  GanttTooltip,
} from "@/components/charts/gantt";`;

/* ---------------------------------------------------------------------- */

export const ganttSubscriptionTimeline: Recipe = {
  id: "gantt-subscription-timeline",
  title: "Subscription timeline",
  category: "timelines",
  description:
    "Customers as rows, each subscription phase as a segment: hatched trials, solid paid time, a Today chip that reveals last month.",
  look: "a Gantt timeline with a customer column (name + plan · price/interval). Each row's subscription phases are rounded segments with a 3px gap on a track that hugs only the bars: trials use the diagonal-up pattern, active time is a muted solid, upgrades a chart-2 → chart-1 gradient, paused amber, past due red, scheduled a dashed outline. Renewal dates are thin notches inside paid segments; ended or ending subscriptions get an 'Ends Dec 7' label after the bar. A toolbar holds the title, a Week / Month toggle and a bklit Legend whose hover dims every other kind. The Today chip sits on the month row and reveals the previous month; hover shows the crosshair, rolling date pill and a bubble with status and MRR.",
  charts: [
    {
      id: "gantt",
      label: "Gantt",
      rootComponent: "GanttChart",
      Preview: () => <SubscriptionsGantt compact />,
      install: ["gantt-chart"],
      steps: [
        "Shape each customer as `{ id, name, plan, price, interval, segments: [{ kind, start, end }] }`. Use `end: null` for a subscription that is still running.",
        'Define a `GanttConfig` with one entry per status: `trial: { pattern: "diagonal-up" }`, `active: { color }`, `upgrade: { gradient: { from, to } }`, `scheduled: { stroke, strokeStyle: "dashed" }`, each with a `label`.',
        'Compose `<GanttChart data config>` with `GanttHeader` (title + `<GanttScaleToggle />` + legend), `GanttLabels` (render `row.name` and `row.datum.plan`), `<GanttAxis position="top" />`, `<GanttToday />`, `<GanttGrid />`, `GanttBars`, `<GanttAxis position="bottom" />` and `GanttTooltip`.',
        "On `GanttBars`, pass `endLabel` to print 'Ends …' / 'Ended …' from `row.datum.endsAt`, and `notches` to mark renewal dates.",
        "For the legend, render bklit `<Legend items={ganttLegendItems(config)}>` with `<GanttLegendMarker config={config} />` + `<LegendLabel />`, and map `onHoverChange` to the chart's `highlightedKind`.",
      ],
      code: `"use client";

import { useState } from "react";
${GANTT_IMPORT.replace("  GanttGrid,", "  GanttGrid,\n  GanttHeader,\n  GanttLabel,\n  GanttLabelDescription,\n  GanttLegendMarker,\n  GanttScaleToggle,\n  ganttLegendItems,")}
import { Legend, LegendItem, LegendLabel } from "@/components/charts/legend";

const config = {
  trial: { label: "Trialing", pattern: "diagonal-up" },
  active: { label: "Active", color: "color-mix(in oklab, var(--chart-foreground) 38%, transparent)" },
  upgrade: { label: "Upgraded", gradient: { from: "var(--chart-2)", to: "var(--chart-1)" } },
  paused: { label: "Paused", color: "oklch(0.769 0.188 70.08 / 0.8)" },
  pastDue: { label: "Past due", color: "oklch(0.637 0.237 25.331 / 0.8)" },
  scheduled: { label: "Scheduled", stroke: "var(--chart-foreground)", strokeStyle: "dashed" },
} satisfies GanttConfig;

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export function SubscriptionTimeline({ data }: { data: Customer[] }) {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const items = ganttLegendItems(config);

  return (
    <GanttChart className="rounded-2xl border bg-card" config={config} data={data} highlightedKind={highlighted}>
      <GanttHeader>
        <div className="flex items-center gap-3">
          <h3 className="font-medium text-[15px]">Subscriptions</h3>
          <GanttScaleToggle />
        </div>
        <Legend
          className="flex-row"
          items={items}
          onHoverChange={(i) => setHighlighted(i === null ? null : items[i].kind)}
        >
          <LegendItem className="flex items-center gap-1.5 text-[12px]">
            <GanttLegendMarker config={config} />
            <LegendLabel />
          </LegendItem>
        </Legend>
      </GanttHeader>
      <GanttLabels<Customer> title="Customer">
        {(row) => (
          <>
            <GanttLabel>{row.name}</GanttLabel>
            <GanttLabelDescription>
              {row.datum.plan} · {row.datum.price}/{row.datum.interval}
            </GanttLabelDescription>
          </>
        )}
      </GanttLabels>
      <GanttAxis position="top" />
      <GanttToday />
      <GanttGrid />
      <GanttBars<Customer>
        endLabel={({ datum }) =>
          datum.endsAt ? \`\${datum.endsAt < new Date() ? "Ended" : "Ends"} \${fmt.format(datum.endsAt)}\` : null
        }
        notches={({ datum }) => datum.renewals}
      />
      <GanttAxis position="bottom" />
      <GanttTooltip />
    </GanttChart>
  );
}
`,
    },
  ],
};

/* ---------------------------------------------------------------------- */

export const ganttGradientRoadmap: Recipe = {
  id: "gantt-gradient-roadmap",
  title: "Gradient roadmap",
  category: "timelines",
  description:
    "Project phases as pill-shaped gradient segments, no tracks, previous month revealed by default.",
  look: "a product roadmap Gantt: one row per project (name + owning team), each phase (design, build, launch) a fully rounded segment (radius 11) with its own two-stop gradient from the chart palette (design chart-3 → chart-2, build chart-1 → chart-2, launch chart-4 → chart-5). No tracks and no start-date labels. The previous month is revealed on load (`defaultRevealed`), so the Today line sits mid-chart.",
  charts: [
    {
      id: "gantt",
      label: "Gantt",
      rootComponent: "GanttChart",
      Preview: () => <RoadmapGantt compact />,
      install: ["gantt-chart"],
      steps: [
        "Give each phase a `kind` and define it in `config` with `gradient: { from, to }` using `var(--chart-1)`…`var(--chart-5)`.",
        "Pass `defaultRevealed` on `GanttChart` so the past month shows on load.",
        "On `GanttBars`, set `radius={11}` (fully rounded at `barHeight={22}`), `track={false}` and `startLabel={false}`.",
      ],
      code: `${GANTT_IMPORT}

const config = {
  design: { label: "Design", gradient: { from: "var(--chart-3)", to: "var(--chart-2)" } },
  build: { label: "Build", gradient: { from: "var(--chart-1)", to: "var(--chart-2)" } },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
} satisfies GanttConfig;

export function Roadmap({ data }: { data: Project[] }) {
  return (
    <GanttChart barHeight={22} config={config} data={data} defaultRevealed rowHeight={48}>
      <GanttLabels title="Project" width={200} />
      <GanttAxis position="top" />
      <GanttToday />
      <GanttGrid />
      <GanttBars radius={11} startLabel={false} track={false} />
      <GanttAxis position="bottom" />
      <GanttTooltip />
    </GanttChart>
  );
}
`,
    },
  ],
};

/* ---------------------------------------------------------------------- */

export const ganttPatternedSchedule: Recipe = {
  id: "gantt-patterned-schedule",
  title: "Patterned schedule",
  category: "timelines",
  description:
    "A plot-only on-call schedule: names inside the bars, tentative shifts hatched with a dashed outline, freezes dotted.",
  look: "a compact Gantt with no label column and no top axis: each person's shifts are segments with their name printed inside. Confirmed shifts are solid chart-1, tentative ones use the diagonal-down pattern in chart-1 with a dashed chart-1 outline, and code-freeze windows are a dots pattern over a faint chart-5 wash. Only the bottom week/day axis, density-faded gridlines and the hover tooltip remain.",
  charts: [
    {
      id: "gantt",
      label: "Gantt",
      rootComponent: "GanttChart",
      Preview: () => <ScheduleGantt compact />,
      install: ["gantt-chart"],
      steps: [
        'Leave out `GanttLabels`, `<GanttAxis position="top" />` and `GanttToday`: the chart becomes plot-only.',
        'Mix fills per kind: `confirmed: { color }`, `tentative: { pattern: "diagonal-down", patternColor, stroke, strokeStyle: "dashed" }`, `freeze: { pattern: "dots", color }`.',
        "On `GanttBars`, set `startLabel={false}` and `segmentLabel={(_, row) => row.name}` to print names inside the bars.",
      ],
      code: `${GANTT_IMPORT.replace("  GanttLabels,\n", "").replace("  GanttToday,\n", "")}

const config = {
  confirmed: { label: "Confirmed", color: "var(--chart-1)" },
  tentative: {
    label: "Tentative",
    pattern: "diagonal-down",
    patternColor: "var(--chart-1)",
    stroke: "var(--chart-1)",
    strokeStyle: "dashed",
  },
  freeze: { label: "Code freeze", pattern: "dots", patternColor: "var(--chart-5)", color: "var(--chart-5)" },
} satisfies GanttConfig;

export function OnCall({ data }: { data: Shift[] }) {
  return (
    <GanttChart config={config} data={data}>
      <GanttGrid />
      <GanttBars segmentLabel={(_, row) => row.name} startLabel={false} />
      <GanttAxis position="bottom" />
      <GanttTooltip />
    </GanttChart>
  );
}
`,
    },
  ],
};

/* ---------------------------------------------------------------------- */

export const ganttProjectPlan: Recipe = {
  id: "gantt-project-plan",
  title: "Project plan",
  category: "timelines",
  description:
    "Tasks linked by dependencies you can draw and remove, progress fills, weekend bands and a code-freeze deadline.",
  look: "a project-plan Gantt: one row per task (name + owning team) with a single pill-shaped bar (radius 11, no track) coloured by phase (research chart-3, design chart-2, build chart-1, QA chart-4, launch a chart-4 → chart-5 gradient). Each bar shows progress: the done part is solid, the rest fades to 35% with a thin light edge where it stops, and finished tasks carry a check. Dashed dependency links run from each predecessor's end into its successor's start as step lines with rounded corners and a small arrowhead. Clicking a bar gives it a foreground border and turns its links destructive red with dashes flowing toward the connected bar, plus a small red remove button halfway along each. Hovering near a bar's start shows a circle to drag a new dependency from. Weekends are faint hatched bands, gridlines are dashed and fade toward the top and bottom, and a red 'Code freeze' line with a fading gradient region marks the deadline.",
  charts: [
    {
      id: "gantt",
      label: "Gantt",
      rootComponent: "GanttChart",
      Preview: () => <ProjectPlanGantt compact />,
      install: ["gantt-chart"],
      steps: [
        'Shape each task as `{ id, name, owner, start, end, progress: 0–1, dependencies: ["predecessor-id" | { id, type: "SS" | "FF" | "SF" }] }` and keep the tasks in state.',
        'Compose `GanttLabels`, both `GanttAxis` rows and `GanttToday`, then `<GanttWeekends />`, `<GanttGrid fadeVertical strokeDasharray="3 3" />` and `<GanttDeadline date={freeze} fillType="gradient" label="Code freeze" />`.',
        'Add `<GanttDependencies strokeDasharray="4 4" />` before `GanttBars` so links pass behind other bars. `corner="bevel"` angles the corners, `curve="bump"` makes smooth S-curves, `markerEnd="none"` drops the arrowheads.',
        "Pass `onConnect` to add `source` to the target task's `dependencies`, and `onDisconnect` to remove it. Selection is built in: clicking a bar lights up its links.",
        "On `GanttBars`, set `radius={11}`, `track={false}`, `startLabel={false}` and a `segmentLabel` that shows a check when `row.progress === 1`, else the percentage.",
      ],
      code: `"use client";

import { useState } from "react";
${GANTT_IMPORT.replace("  GanttChart,", "  GanttChart,\n  type GanttConnection,\n  GanttDeadline,\n  GanttDependencies,").replace("  GanttTooltip,", "  GanttTooltip,\n  GanttWeekends,")}

const config = {
  research: { label: "Research", color: "var(--chart-3)" },
  design: { label: "Design", color: "var(--chart-2)" },
  build: { label: "Build", color: "var(--chart-1)" },
  qa: { label: "QA", color: "var(--chart-4)" },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
} satisfies GanttConfig;

const depId = (d: Task["dependencies"][number]) => (typeof d === "string" ? d : d.id);

export function ProjectPlan({ initialTasks, freeze }: { initialTasks: Task[]; freeze: Date }) {
  const [tasks, setTasks] = useState(initialTasks);
  const update = (target: string, fn: (deps: Task["dependencies"]) => Task["dependencies"]) =>
    setTasks((all) => all.map((t) => (t.id === target ? { ...t, dependencies: fn(t.dependencies ?? []) } : t)));

  return (
    <GanttChart barHeight={22} config={config} data={tasks} rowHeight={46}>
      <GanttLabels title="Task" width={200} />
      <GanttAxis position="top" />
      <GanttToday />
      <GanttWeekends />
      <GanttGrid fadeVertical strokeDasharray="3 3" />
      <GanttDeadline date={freeze} fillType="gradient" label="Code freeze" />
      <GanttDependencies
        onConnect={({ source, target }: GanttConnection) =>
          update(target, (deps) => (deps.some((d) => depId(d) === source) ? deps : [...deps, source]))
        }
        onDisconnect={({ source, target }: GanttConnection) =>
          update(target, (deps) => deps.filter((d) => depId(d) !== source))
        }
        strokeDasharray="4 4"
      />
      <GanttBars
        radius={11}
        segmentLabel={(_, row) => (row.progress === 1 ? "✓" : \`\${Math.round((row.progress ?? 0) * 100)}%\`)}
        startLabel={false}
        track={false}
      />
      <GanttAxis position="bottom" />
      <GanttTooltip />
    </GanttChart>
  );
}
`,
    },
  ],
};

/* ---------------------------------------------------------------------- */

export const ganttLargeTimeline: Recipe = {
  id: "gantt-large-timeline",
  title: "Large timeline",
  category: "timelines",
  description:
    "2,000 tasks in project batches: rows virtualized with TanStack Virtual, pan and pinch through nine months, a crosshair and date pill that snap to each day.",
  look: "a dense Gantt in a fixed-height card: 36px rows of project tasks ('Atlas 1 · Wireframes', owner below), single-phase bars coloured by phase with progress fills, dashed dependency links cascading through each project batch. The rows area scrolls under fixed top and bottom axes and a fixed Today line; only the rows in view render. Dragging or swiping sideways pans through time with inertia, pinching zooms between about a week and six months, and the toolbar shows '2,000 rows · 24 rendered'. Hover shows only the crosshair and the date pill, snapping to each day with no easing.",
  charts: [
    {
      id: "gantt",
      label: "Gantt",
      rootComponent: "GanttChart",
      Preview: () => <VirtualizedGantt />,
      install: ["gantt-chart"],
      steps: [
        "Install TanStack Virtual (`npm i @tanstack/react-virtual`).",
        "Give `GanttChart` a fixed `rowHeight` and a `bodyHeight` (e.g. 480): the rows area scrolls under fixed axes.",
        "Create `useVirtualizer({ count: tasks.length, getScrollElement: () => bodyRef.current, estimateSize: () => rowHeight, overscan: 8 })` and pass `bodyRef={bodyRef}` to `GanttChart`.",
        "Turn `virtualizer.getVirtualItems()` into `rowWindow={{ start: first.index, end: last.index + 1 }}`, falling back to `{ start: 0, end: 16 }` before the first measure.",
        "Use `<GanttTooltip animate={false} showBubble={false} />` so only the crosshair and the date pill follow the pointer.",
      ],
      code: `"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef } from "react";
${GANTT_IMPORT.replace("  GanttChart,", "  GanttChart,\n  GanttDependencies,").replace("  GanttTooltip,", "  GanttTooltip,\n  GanttWeekends,")}

const ROW_HEIGHT = 36;

export function LargeTimeline({ tasks, config }: { tasks: Task[]; config: GanttConfig }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => bodyRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });
  const items = virtualizer.getVirtualItems();
  const rowWindow = items.length
    ? { start: items[0].index, end: items[items.length - 1].index + 1 }
    : { start: 0, end: 16 };

  return (
    <GanttChart
      barHeight={16}
      bodyHeight={480}
      bodyRef={bodyRef}
      config={config}
      data={tasks}
      rowHeight={ROW_HEIGHT}
      rowWindow={rowWindow}
    >
      <GanttLabels title="Task" width={180} />
      <GanttAxis position="top" />
      <GanttToday />
      <GanttWeekends />
      <GanttGrid fadeVertical />
      <GanttDependencies strokeDasharray="4 4" />
      <GanttBars startLabel={false} />
      <GanttAxis position="bottom" />
      <GanttTooltip animate={false} showBubble={false} />
    </GanttChart>
  );
}
`,
    },
  ],
};
