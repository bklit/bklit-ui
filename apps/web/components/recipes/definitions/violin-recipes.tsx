"use client";

import {
  BarChart,
  BarXAxis,
  BarYAxis,
  Grid,
  TooltipContent,
  Violin,
  ViolinBox,
  ViolinPoints,
  ViolinTooltip,
  violinData,
  YAxis,
} from "@bklitui/ui/charts";
import type { Recipe } from "@/lib/recipes/types";
import { recipeExamData, recipeReleaseData } from "../recipe-data";

const PASS_MARK = 50;
const score = (value: number) => String(Math.round(value));
const ms = (value: number) => `${Math.round(value)} ms`;

const examRows = violinData(recipeExamData, {
  valuesKey: "scores",
  bounds: [0, 100],
});

const releaseRows = violinData(recipeReleaseData, {
  valuesKey: ["before", "after"],
  bounds: [0, Number.POSITIVE_INFINITY],
});

function PassMarkRaincloudPreview() {
  return (
    <BarChart
      aspectRatio="auto"
      barGap={0.2}
      className="h-80"
      data={examRows}
      margin={{ top: 8, right: 28, bottom: 40, left: 48 }}
      orientation="horizontal"
      valueDomain={[0, 100]}
      xDataKey="name"
    >
      <Grid
        highlightRowStroke="var(--chart-negative)"
        highlightRowValues={[PASS_MARK]}
        horizontal={false}
        vertical
      />
      <Violin fill="var(--chart-1)" lane={[0, 0.52]} side="start" />
      <ViolinBox fill="var(--chart-1)" lane={[0.58, 0.69]} />
      <ViolinPoints fill="var(--chart-1)" lane={[0.75, 1]} />
      <BarYAxis />
      <BarXAxis />
      <ViolinTooltip
        content={({ point }) => {
          const scores = point.violinSamples as number[];
          const passed = scores.filter((score) => score >= PASS_MARK).length;
          return (
            <TooltipContent
              rows={[
                {
                  color: "var(--chart-1)",
                  label: "Median",
                  value: Math.round(Number(point.boxMedian)),
                },
                {
                  color: "var(--chart-positive)",
                  label: "Passed",
                  value: `${Math.round((passed / scores.length) * 100)}%`,
                },
                {
                  color: "var(--chart-negative)",
                  label: "Below the pass mark",
                  value: scores.length - passed,
                },
              ]}
              title={`Class ${point.name}`}
            />
          );
        }}
        formatValue={score}
        label="Exam scores by class"
      />
    </BarChart>
  );
}

export const passMarkRaincloud: Recipe = {
  id: "pass-mark-raincloud",
  title: "Pass mark raincloud",
  category: "color-shape",
  description:
    "Exam scores as rainclouds: the shape, a box plot and every student, against the pass mark.",
  look: "each row is a raincloud on a horizontal value axis: half a violin on top, a slim box plot under it and every sample as a dot below, all in one colour. A red line marks the pass mark across all rows. The tooltip gives the median, the share that passed and how many fell short.",
  charts: [
    {
      id: "violin",
      label: "Violin",
      rootComponent: "BarChart",
      Preview: PassMarkRaincloudPreview,
      install: ["violin-chart"],
      steps: [
        "Only convert charts that have the raw samples for each group. If the data only holds averages or totals, tell me instead of inventing samples.",
        "Turn the rows into violins with `violinData(rows, { valuesKey, bounds })` from `@/components/charts/violin-data`. Set `bounds` to the lowest and highest possible value, e.g. `[0, 100]` for a score. Wrap it in `useMemo`.",
        'Use a `<BarChart orientation="horizontal" barGap={0.2} valueDomain={[0, 100]}>` with `<BarYAxis />` for the groups and `<BarXAxis />` for the values.',
        'Give each layer its own lane so nothing overlaps: `<Violin side="start" lane={[0, 0.52]} />`, `<ViolinBox lane={[0.58, 0.69]} />` and `<ViolinPoints lane={[0.75, 1]} />`, all with the same `fill`.',
        'Mark the threshold on the grid: `<Grid horizontal={false} vertical highlightRowValues={[50]} highlightRowStroke="var(--chart-negative)" />`.',
        "Use `<ViolinTooltip content={…} />` to show the share on the right side of the threshold, counted from `point.violinSamples`.",
      ],
      code: `"use client";

import { useMemo } from "react";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { BarYAxis } from "@/components/charts/bar-y-axis";
import { Grid } from "@/components/charts/grid";
import { TooltipContent } from "@/components/charts/tooltip";
import { Violin } from "@/components/charts/violin";
import { violinData } from "@/components/charts/violin-data";
import { ViolinBox, ViolinPoints } from "@/components/charts/violin-layers";
import { ViolinTooltip } from "@/components/charts/violin-tooltip";

const PASS_MARK = 50;
const score = (value: number) => String(Math.round(value));

export function ExamScores({
  data,
}: {
  data: { name: string; scores: number[] }[];
}) {
  const rows = useMemo(
    () => violinData(data, { valuesKey: "scores", bounds: [0, 100] }),
    [data]
  );
  return (
    <BarChart
      aspectRatio="auto"
      barGap={0.2}
      className="h-80"
      data={rows}
      margin={{ top: 8, right: 28, bottom: 40, left: 48 }}
      orientation="horizontal"
      valueDomain={[0, 100]}
      xDataKey="name"
    >
      <Grid
        highlightRowStroke="var(--chart-negative)"
        highlightRowValues={[PASS_MARK]}
        horizontal={false}
        vertical
      />
      <Violin fill="var(--chart-1)" lane={[0, 0.52]} side="start" />
      <ViolinBox fill="var(--chart-1)" lane={[0.58, 0.69]} />
      <ViolinPoints fill="var(--chart-1)" lane={[0.75, 1]} />
      <BarYAxis />
      <BarXAxis />
      <ViolinTooltip
        content={({ point }) => {
          const scores = point.violinSamples as number[];
          const passed = scores.filter((score) => score >= PASS_MARK).length;
          return (
            <TooltipContent
              rows={[
                {
                  color: "var(--chart-1)",
                  label: "Median",
                  value: Math.round(Number(point.boxMedian)),
                },
                {
                  color: "var(--chart-positive)",
                  label: "Passed",
                  value: \`\${Math.round((passed / scores.length) * 100)}%\`,
                },
                {
                  color: "var(--chart-negative)",
                  label: "Below the pass mark",
                  value: scores.length - passed,
                },
              ]}
              title={\`Class \${point.name}\`}
            />
          );
        }}
        formatValue={score}
        label="Exam scores by class"
      />
    </BarChart>
  );
}
`,
    },
  ],
};

function ReleaseSplitPreview() {
  return (
    <BarChart
      aspectRatio="auto"
      barGap={0.25}
      className="h-80"
      data={releaseRows}
      margin={{ top: 16, right: 12, bottom: 40, left: 88 }}
      xDataKey="name"
    >
      <Grid horizontal />
      <Violin
        fill="var(--muted-foreground)"
        quartiles
        series="before"
        side="start"
      />
      <Violin fill="var(--chart-1)" quartiles series="after" side="end" />
      <YAxis formatValue={ms} />
      <BarXAxis />
      <ViolinTooltip
        content={({ point }) => {
          const before = Number(point.beforeBoxMedian);
          const after = Number(point.afterBoxMedian);
          const change = Math.round((after / before - 1) * 100);
          return (
            <TooltipContent
              rows={[
                {
                  color: "var(--muted-foreground)",
                  label: "Median before",
                  value: ms(before),
                },
                {
                  color: "var(--chart-1)",
                  label: "Median after",
                  value: ms(after),
                },
                {
                  color:
                    change > 0
                      ? "var(--chart-negative)"
                      : "var(--chart-positive)",
                  label: "Change",
                  value: `${change > 0 ? "+" : ""}${change}%`,
                },
              ]}
              title={String(point.name)}
            />
          );
        }}
        formatValue={ms}
        label="Page load before and after the release"
      />
    </BarChart>
  );
}

export const releaseSplit: Recipe = {
  id: "before-after-split",
  title: "Before and after split",
  category: "forecasts-ranges",
  description:
    "Page load before and after a release, back to back, with the change in the tooltip.",
  look: "each category is one violin split down the middle: the left half is the old state in a muted grey, the right half the new state in the accent colour. Dashed lines mark the quartiles and a solid line the median of each half. The tooltip gives both medians and the change between them, green when it went down and red when it went up.",
  charts: [
    {
      id: "violin",
      label: "Violin",
      rootComponent: "BarChart",
      Preview: ReleaseSplitPreview,
      install: ["violin-chart"],
      steps: [
        "Only convert charts that have the raw samples for both states. If the data only holds averages, tell me instead of inventing samples.",
        'Put both sets of samples on one row per category and pass both keys to `violinData(rows, { valuesKey: ["before", "after"] })` from `@/components/charts/violin-data`, inside `useMemo`. Set `bounds: [0, Number.POSITIVE_INFINITY]` for durations.',
        'Draw two halves in `<BarChart>`, the old one first: `<Violin series="before" side="start" quartiles fill="var(--muted-foreground)" />` and `<Violin series="after" side="end" quartiles fill="var(--chart-1)" />`.',
        "Use `<ViolinTooltip content={…} />` to show both medians (`point.beforeBoxMedian`, `point.afterBoxMedian`) and the change as a percentage. Swap the green and red when higher is better.",
      ],
      code: `"use client";

import { useMemo } from "react";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { TooltipContent } from "@/components/charts/tooltip";
import { Violin } from "@/components/charts/violin";
import { violinData } from "@/components/charts/violin-data";
import { ViolinTooltip } from "@/components/charts/violin-tooltip";
import { YAxis } from "@/components/charts/y-axis";

const ms = (value: number) => \`\${Math.round(value)} ms\`;

export function ReleaseLatency({
  data,
}: {
  data: { name: string; before: number[]; after: number[] }[];
}) {
  const rows = useMemo(
    () =>
      violinData(data, {
        valuesKey: ["before", "after"],
        bounds: [0, Number.POSITIVE_INFINITY],
      }),
    [data]
  );
  return (
    <BarChart
      aspectRatio="auto"
      barGap={0.25}
      className="h-80"
      data={rows}
      margin={{ top: 16, right: 12, bottom: 40, left: 88 }}
      xDataKey="name"
    >
      <Grid horizontal />
      <Violin
        fill="var(--muted-foreground)"
        quartiles
        series="before"
        side="start"
      />
      <Violin fill="var(--chart-1)" quartiles series="after" side="end" />
      <YAxis formatValue={ms} />
      <BarXAxis />
      <ViolinTooltip
        content={({ point }) => {
          const before = Number(point.beforeBoxMedian);
          const after = Number(point.afterBoxMedian);
          const change = Math.round((after / before - 1) * 100);
          return (
            <TooltipContent
              rows={[
                {
                  color: "var(--muted-foreground)",
                  label: "Median before",
                  value: ms(before),
                },
                {
                  color: "var(--chart-1)",
                  label: "Median after",
                  value: ms(after),
                },
                {
                  color:
                    change > 0
                      ? "var(--chart-negative)"
                      : "var(--chart-positive)",
                  label: "Change",
                  value: \`\${change > 0 ? "+" : ""}\${change}%\`,
                },
              ]}
              title={String(point.name)}
            />
          );
        }}
        formatValue={ms}
        label="Page load before and after the release"
      />
    </BarChart>
  );
}
`,
    },
  ],
};
