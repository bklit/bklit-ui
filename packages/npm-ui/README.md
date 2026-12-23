# @bklit/ui

Animated React charts that work with any styling: Tailwind CSS, StyleX, CSS Modules or plain CSS.

> **Beta.** The API may still change between versions.

```sh
npm install @bklit/ui@beta
```

Import the stylesheet once, before your own styles:

```tsx
import "@bklit/ui/styles.css";
```

Then use a chart:

```tsx
"use client";

import { Area, AreaChart, ChartTooltip, Grid, XAxis } from "@bklit/ui";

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

See the [package guide](https://bklit.com/docs/npm-package), [every chart with examples](https://bklit.com/charts) and the [docs](https://bklit.com/docs). The components and props are the same; import them from `@bklit/ui` instead of `@/components/charts/…`.

## With Tailwind CSS 4

Use the other stylesheet, so your utility classes can override the defaults:

```css
@import "tailwindcss";
@import "@bklit/ui/tailwind.css";
```

It picks up shadcn/ui colors such as `--border` and `--popover` if you have them. With Tailwind 3, use `styles.css`.

## Style it

Pass `className` or `style` to a chart, from CSS Modules, StyleX or anything else.

Colors are CSS variables. Set the ones you want to change:

```css
:root {
  --chart-1: #6366f1;
  --chart-2: #f59e0b;
  --chart-grid: #e5e7eb;
  --bklit-foreground: #111827;
}
```

| Variables | What they color |
| --- | --- |
| `--chart-1` to `--chart-5` | Series |
| `--chart-grid`, `--chart-label`, `--chart-crosshair` | Grid, axis labels and crosshair |
| `--chart-tooltip-background`, `--chart-tooltip-foreground` | Tooltip |
| `--bklit-foreground`, `--bklit-muted-foreground`, `--bklit-border` | Text and borders |

The package's class names start with `bk`, so they can't clash with yours, and its CSS doesn't change the rest of your page.

## Dark mode

Charts are light by default. They turn dark inside an element with the class `dark` or `data-theme="dark"`, and with the attributes MUI and Mantine set.

To follow the system setting instead, add the class `bklit-system` to your `<html>` element.

## Want the source instead?

[`npx @bklit/add area-chart`](https://www.npmjs.com/package/@bklit/add) copies a chart into your project so you can edit it. That way needs Tailwind CSS.

## License

MIT
