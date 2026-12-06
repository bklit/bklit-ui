/**
 * Deterministic Gantt demo data. Every date hangs off `GANTT_DEMO_TODAY`, so
 * docs, gallery and recipes render identically on the server and client
 * (static pages would otherwise hydrate against a different "today").
 */

import type { GanttConfig } from "@bklitui/ui/charts";

export const GANTT_DEMO_TODAY = new Date(2026, 11, 1);

/** Local date `offset` days from the demo today. */
export function demoDay(offset: number): Date {
  return new Date(
    GANTT_DEMO_TODAY.getFullYear(),
    GANTT_DEMO_TODAY.getMonth(),
    GANTT_DEMO_TODAY.getDate() + offset
  );
}

/* ---------------------------------------------------------------------- */
/* Subscriptions                                                          */
/* ---------------------------------------------------------------------- */

export const subscriptionConfig = {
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
  scheduled: {
    label: "Scheduled",
    stroke: "color-mix(in oklab, var(--chart-foreground) 45%, transparent)",
    strokeStyle: "dashed",
  },
} satisfies GanttConfig;

type Kind = keyof typeof subscriptionConfig;

export interface SubscriptionRow extends Record<string, unknown> {
  id: string;
  name: string;
  plan: string;
  price: string;
  interval: "month" | "year";
  mrr: number;
  endsAt?: Date;
  segments: { start: Date; end: Date | null; kind: Kind }[];
}

const seg = (kind: Kind, from: number, to: number | null) => ({
  kind,
  start: demoDay(from),
  end: to === null ? null : demoDay(to),
});

function sub(
  id: string,
  name: string,
  plan: string,
  price: string,
  mrr: number,
  segments: SubscriptionRow["segments"],
  endsAt?: number,
  interval: "month" | "year" = "month"
): SubscriptionRow {
  return {
    id,
    name,
    plan,
    price,
    mrr,
    interval,
    segments,
    endsAt: endsAt === undefined ? undefined : demoDay(endsAt),
  };
}

export const subscriptionData: SubscriptionRow[] = [
  sub("relay", "Relay Systems", "Hobby", "$9", 9, [
    seg("trial", -15, -1),
    seg("active", -1, null),
  ]),
  sub("coral", "Coral Labs", "Team", "$49", 49, [
    seg("trial", -12, 2),
    seg("active", 2, null),
  ]),
  sub(
    "solstice",
    "Solstice Robotics",
    "Hobby",
    "$9",
    9,
    [seg("trial", -10, 4), seg("active", 4, 19)],
    19
  ),
  sub("obsidian", "Obsidian Studio", "Pro", "$29", 29, [
    seg("trial", -6, 15),
    seg("active", 15, null),
  ]),
  sub("mira", "Mira AI", "Hobby → Pro", "$29", 29, [
    seg("active", -27, 6),
    seg("upgrade", 6, null),
  ]),
  sub("lumen", "Lumen AI", "Team", "$49", 49, [seg("scheduled", 9, null)]),
  sub(
    "halcyon",
    "Halcyon Works",
    "Pro Yearly",
    "$290",
    24,
    [seg("active", -40, null)],
    undefined,
    "year"
  ),
  sub(
    "brightline",
    "Brightline Studio",
    "Team",
    "$49",
    49,
    [seg("active", -18, 6)],
    6
  ),
  sub(
    "vertex",
    "Vertex Studio",
    "Hobby",
    "$9",
    9,
    [seg("active", -50, -6), seg("pastDue", -6, 8)],
    8
  ),
  sub("atlas", "Atlas Robotics", "Pro", "$29", 29, [
    seg("active", -22, 10),
    seg("paused", 10, 20),
    seg("active", 20, null),
  ]),
  sub("kestrel", "Kestrel Labs", "Team", "$49", 49, [
    seg("trial", 3, 17),
    seg("active", 17, null),
  ]),
  sub(
    "tandem",
    "Tandem Cloud",
    "Team",
    "$49",
    49,
    [seg("active", -29, -8)],
    -8
  ),
  sub("orbit", "Orbit Health", "Hobby", "$9", 9, [
    seg("active", -70, -9),
    seg("pastDue", -9, null),
  ]),
  sub(
    "quartz",
    "Quartz Systems",
    "Pro",
    "$29",
    29,
    [seg("trial", -24, -14), seg("active", -14, 23)],
    23
  ),
  sub(
    "pyon",
    "Pyon Analytics",
    "Hobby",
    "$9",
    9,
    [seg("active", -69, -39)],
    -39
  ),
];

/** Monthly / yearly renewal dates from a subscription's first day. */
export function renewalsOf(row: SubscriptionRow): Date[] {
  const first = row.segments[0];
  if (!first) {
    return [];
  }
  const s = first.start;
  return Array.from({ length: 12 }, (_, i) =>
    row.interval === "year"
      ? new Date(s.getFullYear() + i + 1, s.getMonth(), s.getDate())
      : new Date(s.getFullYear(), s.getMonth() + i + 1, s.getDate())
  );
}

/* ---------------------------------------------------------------------- */
/* Product roadmap (gradient fills, one kind per team)                    */
/* ---------------------------------------------------------------------- */

export const roadmapConfig = {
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

export const roadmapData = [
  {
    id: "r1",
    name: "Billing v2",
    owner: "Payments",
    segments: [
      { kind: "design", start: demoDay(-20), end: demoDay(-6) },
      { kind: "build", start: demoDay(-6), end: demoDay(12) },
      { kind: "launch", start: demoDay(12), end: demoDay(16) },
    ],
  },
  {
    id: "r2",
    name: "Usage alerts",
    owner: "Growth",
    segments: [
      { kind: "design", start: demoDay(-8), end: demoDay(2) },
      { kind: "build", start: demoDay(2), end: demoDay(20) },
    ],
  },
  {
    id: "r3",
    name: "SSO",
    owner: "Platform",
    segments: [
      { kind: "build", start: demoDay(-25), end: demoDay(3) },
      { kind: "launch", start: demoDay(3), end: demoDay(7) },
    ],
  },
  {
    id: "r4",
    name: "Mobile app",
    owner: "Mobile",
    segments: [
      { kind: "design", start: demoDay(4), end: demoDay(18) },
      { kind: "build", start: demoDay(18), end: null },
    ],
  },
  {
    id: "r5",
    name: "Audit log",
    owner: "Platform",
    segments: [{ kind: "build", start: demoDay(-14), end: demoDay(9) }],
  },
  {
    id: "r6",
    name: "Onboarding",
    owner: "Growth",
    segments: [
      { kind: "design", start: demoDay(-3), end: demoDay(8) },
      { kind: "build", start: demoDay(8), end: demoDay(24) },
    ],
  },
];

/* ---------------------------------------------------------------------- */
/* On-call / release schedule (patterns + dashed outlines)                */
/* ---------------------------------------------------------------------- */

export const scheduleConfig = {
  confirmed: { label: "Confirmed", color: "var(--chart-1)" },
  tentative: {
    label: "Tentative",
    pattern: "diagonal-down",
    patternColor: "var(--chart-1)",
    stroke: "color-mix(in oklab, var(--chart-1) 60%, transparent)",
    strokeStyle: "dashed",
  },
  freeze: {
    label: "Code freeze",
    pattern: "dots",
    patternColor: "var(--chart-5)",
    color: "var(--chart-5)",
  },
} satisfies GanttConfig;

export const scheduleData = [
  {
    id: "s1",
    name: "Ana",
    segments: [
      { kind: "confirmed", start: demoDay(0), end: demoDay(5) },
      { kind: "tentative", start: demoDay(14), end: demoDay(19) },
    ],
  },
  {
    id: "s2",
    name: "Bo",
    segments: [
      { kind: "confirmed", start: demoDay(5), end: demoDay(10) },
      { kind: "confirmed", start: demoDay(21), end: demoDay(26) },
    ],
  },
  {
    id: "s3",
    name: "Chen",
    segments: [
      { kind: "tentative", start: demoDay(2), end: demoDay(7) },
      { kind: "confirmed", start: demoDay(10), end: demoDay(14) },
    ],
  },
  {
    id: "s4",
    name: "Dee",
    segments: [{ kind: "confirmed", start: demoDay(14), end: demoDay(21) }],
  },
  {
    id: "s5",
    name: "Release",
    segments: [
      { kind: "freeze", start: demoDay(9), end: demoDay(12) },
      { kind: "freeze", start: demoDay(23), end: demoDay(26) },
    ],
  },
];

/* ---------------------------------------------------------------------- */
/* Project plan (dependencies, progress, weekends, deadline)              */
/* ---------------------------------------------------------------------- */

export const projectConfig = {
  research: { label: "Research", color: "var(--chart-3)" },
  design: { label: "Design", color: "var(--chart-2)" },
  build: { label: "Build", color: "var(--chart-1)" },
  qa: { label: "QA", color: "var(--chart-4)" },
  launch: {
    label: "Launch",
    gradient: { from: "var(--chart-4)", to: "var(--chart-5)" },
  },
} satisfies GanttConfig;

export interface ProjectTask extends Record<string, unknown> {
  id: string;
  name: string;
  owner: string;
  start: Date;
  end: Date;
  segments: Array<{ kind: keyof typeof projectConfig; start: Date; end: Date }>;
  progress: number;
  dependencies?: Array<
    string | { id: string; type?: "FS" | "SS" | "FF" | "SF" }
  >;
}

const task = (
  id: string,
  name: string,
  owner: string,
  kind: keyof typeof projectConfig,
  from: number,
  to: number,
  progress: number,
  dependencies?: ProjectTask["dependencies"]
): ProjectTask => ({
  id,
  name,
  owner,
  start: demoDay(from),
  end: demoDay(to),
  segments: [{ kind, start: demoDay(from), end: demoDay(to) }],
  progress,
  dependencies,
});

export const projectData: ProjectTask[] = [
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

/** Code freeze: the deadline line in the project plan. */
export const PROJECT_FREEZE = demoDay(22);

/* ---------------------------------------------------------------------- */
/* Large data (virtualized example)                                       */
/* ---------------------------------------------------------------------- */

const TEAMS = ["Platform", "Web", "Design", "Growth", "Payments", "Quality"];
const PROJECTS = [
  "Atlas",
  "Beacon",
  "Cobalt",
  "Delta",
  "Ember",
  "Falcon",
  "Granite",
  "Harbor",
  "Iris",
  "Juniper",
  "Kite",
  "Lumen",
  "Mosaic",
  "Nimbus",
  "Orbit",
  "Prism",
];
/** One project's phases in order; builds repeat, launch closes it. */
const PROJECT_STEPS: Array<{
  name: string;
  kind: keyof typeof projectConfig;
}> = [
  { name: "Discovery", kind: "research" },
  { name: "Wireframes", kind: "design" },
  { name: "Visual design", kind: "design" },
  { name: "API", kind: "build" },
  { name: "Frontend", kind: "build" },
  { name: "Integrations", kind: "build" },
  { name: "QA pass", kind: "qa" },
  { name: "Launch", kind: "launch" },
];

/** Deterministic PRNG (Park–Miller) so server and client render the same rows. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
}

/** Done fraction from where a task sits relative to today (day 0). */
function progressAt(from: number, to: number): number {
  if (to <= 0) {
    return 1;
  }
  if (from >= 0) {
    return 0;
  }
  return Math.round((-from / (to - from)) * 10) / 10;
}

interface ChainLink {
  id: string;
  from: number;
  to: number;
}

/** The step at position `k` of a `steps`-long project (last = launch). */
function projectStep(k: number, steps: number) {
  const last = PROJECT_STEPS.length - 1;
  return (
    PROJECT_STEPS[k === steps - 1 ? last : Math.min(k, last - 1)] ?? {
      name: "Task",
      kind: "build" as const,
    }
  );
}

/** Where step `k` starts: after `prev` (finish → start) or beside it (start → start). */
function placeStep(
  prev: ChainLink | null,
  start: number,
  parallel: boolean,
  jitter: number
): number {
  if (!prev) {
    return start;
  }
  return parallel ? prev.from + jitter : prev.to + jitter;
}

/** One project batch: its steps chained by dependencies. */
function makeProject(
  group: number,
  rand: () => number,
  firstIndex: number,
  limit: number
): ProjectTask[] {
  const project = `${PROJECTS[group % PROJECTS.length]} ${Math.floor(group / PROJECTS.length) + 1}`;
  const owner = TEAMS[group % TEAMS.length] ?? "Platform";
  // Waves of 12 projects sweep -45 → +200 days, then start over.
  const start = -45 + (group % 12) * 20 + Math.floor(rand() * 6);
  const steps = Math.min(limit, 5 + Math.floor(rand() * 4));
  const tasks: ProjectTask[] = [];
  let prev: ChainLink | null = null;
  for (let k = 0; k < steps; k++) {
    const step = projectStep(k, steps);
    const length = step.kind === "launch" ? 2 : 3 + Math.floor(rand() * 8);
    const parallel: boolean = prev !== null && k > 1 && rand() < 0.25;
    const from = placeStep(prev, start, parallel, Math.floor(rand() * 3));
    const to = from + length;
    const id = `t${firstIndex + k}`;
    let dependencies: ProjectTask["dependencies"];
    if (prev) {
      dependencies = [parallel ? { id: prev.id, type: "SS" } : prev.id];
    }
    tasks.push({
      id,
      name: `${project} · ${step.name}`,
      owner,
      start: demoDay(from),
      end: demoDay(to),
      segments: [{ kind: step.kind, start: demoDay(from), end: demoDay(to) }],
      progress: progressAt(from, to),
      dependencies,
    });
    // A parallel step doesn't move the chain on: the next follows the later.
    if (!(parallel && prev && prev.to > to)) {
      prev = { id, from, to };
    }
  }
  return tasks;
}

/**
 * `count` tasks in project batches. Each project chains its steps finish →
 * start (some run in parallel, start → start), and consecutive projects start
 * about three weeks apart, so the rows cascade across about nine months.
 */
export function makeLargeProjectData(count: number): ProjectTask[] {
  const rand = seededRandom(7);
  const rows: ProjectTask[] = [];
  for (let group = 0; rows.length < count; group++) {
    rows.push(...makeProject(group, rand, rows.length, count - rows.length));
  }
  return rows;
}
