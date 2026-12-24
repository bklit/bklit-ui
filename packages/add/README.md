# @bklit/add

Add [Bklit UI](https://bklit.com) charts to your React project.

```sh
npx @bklit/add area-chart
```

The chart's source is copied into your project, so you can change anything. Bklit UI is an open-source set of animated chart components for React and shadcn/ui, with 25 chart types from line and bar to sankey, candlestick and globe.

## Commands

```sh
npx @bklit/add area-chart sankey-chart       # add one or more charts
npx @bklit/add saas-analytics-dashboard-01   # add a dashboard block
npx @bklit/add --list                        # list charts and blocks
npx @bklit/add --list --all                  # also list tooltips, legends and other parts
```

Short names work too: `npx @bklit/add area` adds `area-chart`.

It works with your package manager:

```sh
npx @bklit/add area-chart
pnpm dlx @bklit/add area-chart
yarn dlx @bklit/add area-chart
bunx @bklit/add area-chart
```

## What your project needs

**Not using Tailwind CSS?** Install [`@bklit/ui`](https://www.npmjs.com/package/@bklit/ui) instead: the same charts as a package with its own CSS.

React, [Tailwind CSS](https://tailwindcss.com/docs/installation) and the `@/` import alias (`create-next-app` sets it up by default; [Vite needs it added](https://ui.shadcn.com/docs/installation/vite)). You don't need to use shadcn/ui already: if your project has no `components.json`, the command asks before setting it up. That adds theme colors to your CSS, a `cn` helper and a button component. The [installation guide](https://bklit.com/docs/installation) covers the details.

In CI or with an AI agent, pass `--yes` to skip the questions.

## Use a chart

```tsx
"use client";

import { Area, AreaChart } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";

const data = [
  { date: new Date("2026-01-01"), revenue: 12000 },
  { date: new Date("2026-01-02"), revenue: 13500 },
  { date: new Date("2026-01-03"), revenue: 11000 },
];

export function RevenueChart() {
  return (
    <AreaChart data={data}>
      <Grid horizontal />
      <Area dataKey="revenue" />
      <XAxis />
      <ChartTooltip />
    </AreaChart>
  );
}
```

See [every chart with examples](https://bklit.com/charts) and the [docs](https://bklit.com/docs).

## How it works

The command looks up the name in the Bklit registry, then runs the [shadcn CLI](https://ui.shadcn.com/docs/cli) for you:

```sh
npx shadcn@latest add @bklit/area-chart
```

You can run that command directly and get the same files.

These shadcn options are passed through: `--yes`, `--overwrite`, `--cwd`, `--path` and `--dry-run`.

`@bklit/add` itself has no dependencies. It needs Node.js 20 or later.

## Usage data

After a successful add, the command sends bklit.com the names of the charts you added and its own version, so we know which charts people use. It sends nothing about you or your project. The server counts daily visitors with a hash of the IP address that changes every day, and records the country. It doesn't store the address itself in our analytics.

Set `DO_NOT_TRACK=1` to turn the report off. As with any registry, the shadcn CLI still downloads the chart files from bklit.com, and those downloads are counted the same way.

## License

MIT
