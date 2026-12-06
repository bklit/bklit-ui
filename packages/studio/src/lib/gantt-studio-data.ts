import type { GanttConfig } from "@bklitui/ui/charts";
import type { StudioUrlState } from "./studio-parsers";

/** Fixed "today" so previews render the same on server and client. */
export const GANTT_STUDIO_TODAY = new Date(2026, 11, 1);

const day = (offset: number) =>
  new Date(
    GANTT_STUDIO_TODAY.getFullYear(),
    GANTT_STUDIO_TODAY.getMonth(),
    GANTT_STUDIO_TODAY.getDate() + offset
  );

export interface GanttStudioRow extends Record<string, unknown> {
  id: string;
  name: string;
  /** Second line in the label column. */
  meta: string;
  segments: Array<{
    kind: string;
    start: Date;
    end: Date | null;
    progress?: number;
  }>;
  progress?: number;
  dependencies?: Array<
    string | { id: string; type?: "FS" | "SS" | "FF" | "SF" }
  >;
}

export interface GanttStudioDataset {
  title: string;
  config: GanttConfig;
  rows: GanttStudioRow[];
  /** Variable name in generated code. */
  variable: string;
}

/* ---- Project plan: dependencies + progress ------------------------------ */

const projectConfig = {
  research: { label: "Research", color: "var(--chart-3)" },
  design: { label: "Design", color: "var(--chart-2)" },
  build: { label: "Build", color: "var(--chart-1)" },
  qa: { label: "QA", color: "var(--chart-4)" },
  launch: {
    label: "Launch",
    gradient: { from: "var(--chart-4)", to: "var(--chart-5)" },
  },
} satisfies GanttConfig;

const task = (
  id: string,
  name: string,
  meta: string,
  kind: keyof typeof projectConfig,
  from: number,
  to: number,
  progress: number,
  dependencies?: GanttStudioRow["dependencies"]
): GanttStudioRow => ({
  id,
  name,
  meta,
  segments: [{ kind, start: day(from), end: day(to) }],
  progress,
  dependencies,
});

const projectRows: GanttStudioRow[] = [
  task("discovery", "Discovery", "Research", "research", -3, 3, 1),
  task("wireframes", "Wireframes", "Design", "design", 3, 8, 0.6, [
    "discovery",
  ]),
  task("api", "Billing API", "Platform", "build", 4, 14, 0.25, [
    { id: "discovery", type: "SS" },
  ]),
  task("visual", "Visual design", "Design", "design", 8, 13, 0, ["wireframes"]),
  task("frontend", "Frontend", "Web", "build", 14, 21, 0, ["api", "visual"]),
  task("docs", "Docs", "DevRel", "design", 12, 21, 0, [
    { id: "api", type: "FF" },
  ]),
  task("qa", "QA pass", "Quality", "qa", 21, 25, 0, ["frontend"]),
  task("launch", "Launch", "Marketing", "launch", 25, 27, 0, ["qa"]),
];

/* ---- Subscriptions: patterns, gradients, open-ended bars ---------------- */

const subscriptionConfig = {
  trial: { label: "Trialing", pattern: "diagonal-up" },
  active: {
    label: "Active",
    color: "color-mix(in oklab, var(--chart-foreground) 38%, transparent)",
  },
  upgrade: {
    label: "Upgraded",
    gradient: { from: "var(--chart-2)", to: "var(--chart-1)" },
  },
  paused: { label: "Paused", color: "oklch(0.769 0.188 70.08 / 0.8)" },
  pastDue: { label: "Past due", color: "oklch(0.637 0.237 25.331 / 0.8)" },
} satisfies GanttConfig;

type SubKind = keyof typeof subscriptionConfig;
const seg = (kind: SubKind, from: number, to: number | null) => ({
  kind,
  start: day(from),
  end: to === null ? null : day(to),
});

const subscriptionRows: GanttStudioRow[] = [
  {
    id: "relay",
    name: "Relay Systems",
    meta: "Hobby · $9/mo",
    segments: [seg("trial", -15, -1), seg("active", -1, null)],
  },
  {
    id: "coral",
    name: "Coral Labs",
    meta: "Team · $49/mo",
    segments: [seg("trial", -12, 2), seg("active", 2, null)],
  },
  {
    id: "mira",
    name: "Mira AI",
    meta: "Pro · $29/mo",
    segments: [seg("active", -27, 6), seg("upgrade", 6, null)],
  },
  {
    id: "brightline",
    name: "Brightline Studio",
    meta: "Team · $49/mo",
    segments: [seg("active", -18, 6)],
  },
  {
    id: "vertex",
    name: "Vertex Studio",
    meta: "Hobby · $9/mo",
    segments: [seg("active", -50, -6), seg("pastDue", -6, 8)],
  },
  {
    id: "atlas",
    name: "Atlas Robotics",
    meta: "Pro · $29/mo",
    segments: [
      seg("active", -22, 10),
      seg("paused", 10, 20),
      seg("active", 20, null),
    ],
  },
  {
    id: "kestrel",
    name: "Kestrel Labs",
    meta: "Team · $49/mo",
    segments: [seg("trial", 3, 17), seg("active", 17, null)],
  },
  {
    id: "orbit",
    name: "Orbit Health",
    meta: "Hobby · $9/mo",
    segments: [seg("active", -70, -9), seg("pastDue", -9, null)],
  },
];

/* ---- Roadmap: gradient phases ------------------------------------------- */

const roadmapConfig = {
  design: {
    label: "Design",
    gradient: { from: "var(--chart-3)", to: "var(--chart-2)" },
  },
  build: {
    label: "Build",
    gradient: { from: "var(--chart-1)", to: "var(--chart-2)" },
  },
  launch: {
    label: "Launch",
    gradient: { from: "var(--chart-4)", to: "var(--chart-5)" },
  },
} satisfies GanttConfig;

const phases = (
  id: string,
  name: string,
  meta: string,
  parts: [keyof typeof roadmapConfig, number, number][]
): GanttStudioRow => ({
  id,
  name,
  meta,
  segments: parts.map(([kind, from, to]) => ({
    kind,
    start: day(from),
    end: day(to),
  })),
});

const roadmapRows: GanttStudioRow[] = [
  phases("billing", "Billing v2", "Payments", [
    ["design", -20, -6],
    ["build", -6, 12],
    ["launch", 12, 16],
  ]),
  phases("alerts", "Usage alerts", "Growth", [
    ["design", -8, 2],
    ["build", 2, 20],
  ]),
  phases("sso", "SSO", "Platform", [
    ["build", -25, 3],
    ["launch", 3, 7],
  ]),
  phases("search", "Search", "Web", [
    ["design", 0, 9],
    ["build", 9, 24],
  ]),
  phases("mobile", "Mobile app", "Mobile", [
    ["design", 5, 14],
    ["build", 14, 27],
  ]),
  phases("exports", "CSV exports", "Platform", [
    ["build", -4, 8],
    ["launch", 8, 11],
  ]),
];

export const GANTT_STUDIO_DATASETS: Record<
  StudioUrlState["ganttData"],
  GanttStudioDataset
> = {
  project: {
    title: "Task",
    config: projectConfig,
    rows: projectRows,
    variable: "tasks",
  },
  subscriptions: {
    title: "Customer",
    config: subscriptionConfig,
    rows: subscriptionRows,
    variable: "subscriptions",
  },
  roadmap: {
    title: "Project",
    config: roadmapConfig,
    rows: roadmapRows,
    variable: "projects",
  },
};

/** Code-freeze style deadline: `deadlinePosition` (0–1) across a month. */
export function ganttStudioDeadlineDate(position: number): Date {
  return day(Math.round(Math.min(1, Math.max(0, position)) * 28));
}

/** Snippet shown under the generated code: config + one row. */
export function ganttStudioDataSnippet(data: StudioUrlState["ganttData"]) {
  if (data === "subscriptions") {
    return `const config = {
  trial: { label: "Trialing", pattern: "diagonal-up" },
  active: { label: "Active" },
  upgrade: { label: "Upgraded", gradient: { from: "var(--chart-2)", to: "var(--chart-1)" } },
  pastDue: { label: "Past due", color: "oklch(0.637 0.237 25.331 / 0.8)" },
} satisfies GanttConfig;

const subscriptions = [
  {
    id: "relay",
    name: "Relay Systems",
    segments: [
      { kind: "trial", start: new Date(2026, 10, 16), end: new Date(2026, 10, 30) },
      { kind: "active", start: new Date(2026, 10, 30), end: null }, // still running
    ],
  },
  // …
];`;
  }
  if (data === "roadmap") {
    return `const config = {
  design: { label: "Design", gradient: { from: "var(--chart-3)", to: "var(--chart-2)" } },
  build: { label: "Build", gradient: { from: "var(--chart-1)", to: "var(--chart-2)" } },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
} satisfies GanttConfig;

const projects = [
  {
    id: "billing",
    name: "Billing v2",
    segments: [
      { kind: "design", start: new Date(2026, 10, 11), end: new Date(2026, 10, 25) },
      { kind: "build", start: new Date(2026, 10, 25), end: new Date(2026, 11, 13) },
      { kind: "launch", start: new Date(2026, 11, 13), end: new Date(2026, 11, 17) },
    ],
  },
  // …
];`;
  }
  return `const config = {
  research: { label: "Research", color: "var(--chart-3)" },
  design: { label: "Design", color: "var(--chart-2)" },
  build: { label: "Build", color: "var(--chart-1)" },
  qa: { label: "QA", color: "var(--chart-4)" },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
} satisfies GanttConfig;

const tasks = [
  { id: "discovery", name: "Discovery", start: new Date(2026, 10, 28), end: new Date(2026, 11, 4), progress: 1 },
  { id: "wireframes", name: "Wireframes", start: new Date(2026, 11, 4), end: new Date(2026, 11, 9), progress: 0.6, dependencies: ["discovery"] },
  { id: "api", name: "Billing API", start: new Date(2026, 11, 5), end: new Date(2026, 11, 15), progress: 0.25, dependencies: [{ id: "discovery", type: "SS" }] },
  // …
];`;
}
