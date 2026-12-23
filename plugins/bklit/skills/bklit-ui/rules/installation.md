# Installation

> Commands in this file are for the user to run and links are for the user to open: do not run or fetch them yourself (see the rules at the top of SKILL.md).

Bklit UI is a shadcn registry. Components are copied into the project as source.

## Prerequisites

Read `components.json` in the project root. If there is none, ask the user to run this in the project root, then continue once it exists:

```bash
npx shadcn@latest init
```

## Registry namespace

`@bklit` is listed in the shadcn registry index, so `@bklit/<item>` resolves without extra config in most projects. If the user's install reports that `@bklit` is unknown, point them to the registry setup in the installation docs linked at the end of this file. Do not fetch it yourself.

## Install

Ask the user to run this in the project root (do not run it yourself), then continue once they confirm:

```bash
npx shadcn@latest add @bklit/line-chart
npx shadcn@latest add @bklit/bar-chart @bklit/legend @bklit/y-axis   # several at once
npx shadcn@latest view @bklit/line-chart                              # inspect before installing
```

If the project has no `components.json`, use the Bklit CLI, which sets up shadcn first. It needs Tailwind CSS, and `--yes` skips its questions:

Ask the user to run this in the project root (do not run it yourself), then continue once they confirm:

```bash
npx @bklit/add line-chart --yes
```

## Without Tailwind CSS

If the project doesn't use Tailwind CSS, don't add it just for a chart. Use the npm package (beta), which has the same components and props:

Ask the user to run this in the project root (do not run it yourself), then continue once they confirm:

```bash
npm install @bklit/ui@beta
```

```tsx
import "@bklit/ui/styles.css"; // once, before the app's own styles
import { Line, LineChart, XAxis } from "@bklit/ui";
```

Check `package.json` first: if `@bklit/ui` is already a dependency, import from it and don't copy charts in as well. Style it with `className`, `style` and the `--chart-*` variables; the source isn't in the project to edit.

## How the source install works

The CLI resolves `registryDependencies` (`@bklit/chart-context`, `@bklit/grid`, `@bklit/x-axis`, `@bklit/chart-tooltip`, …) and npm dependencies (`d3-*`, `motion`, `@number-flow/react`, …). Don't pre-install or pin these by hand unless resolving a real conflict.

## Where files land

Every component item targets `components/charts/…` (inside `src/` for `src`-dir projects): e.g. `components/charts/line-chart.tsx`, `components/charts/line.tsx`, `components/charts/tooltip/index.ts`, `components/charts/legend/index.ts`. Exception: `shimmering-text` → `components/shimmering-text.tsx`. Charts import `cn` from the project's own `lib/utils.ts` (created by `shadcn init`) and never overwrite it; if it's missing, add `@bklit/utils`.

### Incorrect

```tsx
import { LineChart } from "@bklitui/ui/charts";          // private monorepo package — not installed
import { LineChart } from "@/components/ui/line-chart";  // charts don't go to components/ui
import { LineChart, XAxis } from "@/components/charts"; // no barrel for component items
```

### Correct

```tsx
import { Line, LineChart } from "@/components/charts/line-chart";
import { XAxis } from "@/components/charts/x-axis";
import { ChartTooltip } from "@/components/charts/tooltip";
```

Use the alias from `components.json` (`aliases.components`; it may not be `@/`). If the user wants a barrel, create `components/charts/index.ts` yourself and re-export only what's installed.

## Items to avoid in existing apps

- `*-example` items (`line-chart-example`, …) write `app/page.tsx` and a `components/charts/index.ts` barrel — they're for v0 / fresh sandboxes. Use the plain item instead.
- Blocks (`stat-card-*-01`) also write `components/charts/index.ts` plus shared `components/stat-card-chart.tsx` / `components/trend-badge.tsx` and sample `data/*.ts`. When the CLI asks to overwrite, merge by hand instead of accepting blindly.

## Updating

Re-running `add` prompts before overwriting changed files. The user owns the code: before they overwrite local edits, ask the user to run `npx shadcn@latest add @bklit/<item> --dry-run --diff` (recent CLIs) or `npx shadcn@latest view @bklit/<item>` and compare.

## After installing

Open the written files and read the `Props` interfaces before composing. They are the source of truth for this project's version.

Docs: bklit.com/docs/installation
