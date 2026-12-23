# bklit

Add [Bklit UI](https://bklit.com) charts to your React project.

```sh
npx bklit add area-chart
```

The chart's source is copied into your project, so you can change anything. Bklit UI is an open-source set of animated chart components for React and shadcn/ui, with 23 chart types from line and bar to sankey, candlestick and globe.

## Commands

```sh
npx bklit add area-chart sankey-chart   # add one or more charts
npx bklit add saas-analytics-dashboard-01   # add a dashboard block
npx bklit list                          # list charts and blocks
npx bklit list --all                    # also list tooltips, legends and other parts
```

Short names work too: `npx bklit add area` adds `area-chart`.

`pnpm dlx bklit`, `yarn dlx bklit` and `bunx bklit` do the same with your package manager.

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

`bklit add` looks up the name in the Bklit registry, then runs the [shadcn CLI](https://ui.shadcn.com/docs/cli) for you:

```sh
npx shadcn@latest add @bklit/area-chart
```

You can run that command directly and get the same files. Your project needs React, Tailwind CSS and shadcn/ui; the [installation guide](https://bklit.com/docs/installation) covers the setup.

These shadcn options are passed through: `--yes`, `--overwrite`, `--cwd`, `--path` and `--dry-run`.

`bklit` itself has no dependencies and collects no usage data. It needs Node.js 20 or later.

## License

MIT
