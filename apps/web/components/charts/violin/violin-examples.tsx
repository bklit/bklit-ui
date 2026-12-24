"use client";

import {
  printViolinChart,
  printViolinData,
  printViolinFormat,
  printViolinRows,
  type ViolinChartOptions,
  ViolinDemoChart,
  violinChartSpec,
} from "@bklitui/studio/violin";
import type { ViolinForm } from "@bklitui/ui/charts";
import { useState } from "react";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";

type Options = Partial<ViolinChartOptions>;

interface ViolinExample {
  title: string;
  description: string;
  options: Options;
}

/** Samples of each row shown in the data tab. */
const SHOWN_SAMPLES = 12;

const PRIMARY: Options = { violinFill: "var(--chart-line-primary)" };

export const violinHero: ViolinExample = {
  title: "Violin Chart - Response times",
  description: "Search has two peaks that a box plot alone would hide",
  options: { violinDataset: "latency" },
};

export const violinExamples: ViolinExample[] = [
  {
    title: "Violin Chart - Raincloud",
    description:
      "Exam scores on their side: the shape, a box plot and every student below it",
    options: {
      violinDataset: "exams",
      violinLayout: "raincloud",
      orientation: "horizontal",
      points: true,
      violinGap: 0.2,
    },
  },
  {
    title: "Violin Chart - Split",
    description:
      "Page load before and after a release, back to back, with quartile lines",
    options: {
      violinDataset: "release",
      violinLayout: "split",
      box: false,
      violinQuartiles: true,
    },
  },
  {
    title: "Violin Chart - Grouped",
    description: "Weekday and weekend deliveries side by side for each area",
    options: { violinDataset: "delivery", violinLayout: "grouped" },
  },
  {
    title: "Violin Chart - Half outline",
    description: "One side of each shape, without a fill, and dashed quartiles",
    options: {
      violinDataset: "latency",
      violinLayout: "half",
      box: false,
      violinFillOpacity: 0,
      violinQuartiles: true,
    },
  },
  {
    title: "Violin Chart - Horizontal pattern",
    description: "Hatched violins with a dot at the median",
    options: {
      violinDataset: "delivery",
      orientation: "horizontal",
      box: false,
      violinPattern: "diagonal-up",
      violinFillOpacity: 0.12,
      violinMedianDot: true,
      violinMarkColor: "foreground",
    },
  },
  {
    title: "Violin Chart - Crosshair",
    description:
      "Two peaks per area, and an optional crosshair that reads the share of deliveries near any value",
    options: { violinDataset: "delivery", violinCrosshair: true },
  },
  {
    title: "Violin Chart - Row colours",
    description:
      "A colour per page from one colorKey, with every request inside",
    options: {
      violinDataset: "latency",
      box: false,
      points: true,
      violinRowColors: true,
      violinAnimationType: "bloom",
    },
  },
  {
    title: "Violin Chart - Monochrome",
    description:
      "Solid shapes in the text colour, with the box cut out of them",
    options: {
      violinDataset: "salary",
      violinFill: "var(--foreground)",
      violinFillOpacity: 1,
      violinBoxFill: "background",
      violinWhiskerColor: "background",
      violinBoxMedian: "dot",
    },
  },
  {
    title: "Violin Chart - Small samples",
    description:
      "A line at each sample shows how little is behind a shape. Rows with fewer than five get no outline",
    options: {
      violinDataset: "tiny",
      box: false,
      points: true,
      violinPointStyle: "sticks",
    },
  },
  {
    title: "Violin Chart - Twelve months",
    description:
      "Daily temperatures over a year. The axis fits the data and goes below zero",
    options: {
      violinDataset: "months",
      violinFitAxis: true,
      violinGap: 0.1,
      box: false,
      violinQuartiles: true,
      violinAnimationType: "draw",
    },
  },
  {
    title: "Violin Chart - Width by sample count",
    description: "Levels with more people get wider violins",
    options: { violinDataset: "salary", violinScale: "count" },
  },
];

const optionsOf = (example: ViolinExample): Options => ({
  ...PRIMARY,
  ...example.options,
});

function codeOf(options: Options) {
  const spec = violinChartSpec(options);
  return {
    code: [
      printViolinFormat(spec),
      printViolinData(spec),
      printViolinChart(spec),
    ].join("\n\n"),
    data: printViolinRows(spec, SHOWN_SAMPLES),
  };
}

/** The example as the gallery shows it: the code prints what's on screen. */
export function violinChartExample(example: ViolinExample) {
  const options = optionsOf(example);
  return {
    title: example.title,
    description: example.description,
    ...codeOf(options),
    render: () => <ViolinDemoChart options={options} />,
  };
}

const MORPH: Options = { ...PRIMARY, violinDataset: "outliers" };
const FORM_PROP = /<(Violin|ViolinBox)(?= )/g;

/** The morph example's code: both layers take the same `form`. */
export function violinMorphExample() {
  const { code, data } = codeOf(MORPH);
  return {
    title: "Violin Chart - Violin to box plot",
    description:
      "The same orders as violins or box plots. Each outline folds into its box",
    code: `const [form, setForm] = useState<ViolinForm>("violin");\n\n${code.replace(FORM_PROP, "<$1 form={form}")}`,
    data,
    render: () => <ViolinMorphChart />,
  };
}

function ViolinMorphChart() {
  const [form, setForm] = useState<ViolinForm>("violin");
  return (
    <div className="flex w-full flex-col gap-4">
      <SegmentedControl
        aria-label="Chart form"
        className="self-center"
        render={
          <RadioGroupPrimitive
            onValueChange={(value) => setForm(value as ViolinForm)}
            value={form}
          />
        }
        size="sm"
      >
        <SegmentedControlItem render={<RadioPrimitive.Root value="violin" />}>
          Violin
        </SegmentedControlItem>
        <SegmentedControlItem render={<RadioPrimitive.Root value="box" />}>
          Box plot
        </SegmentedControlItem>
      </SegmentedControl>
      <ViolinDemoChart options={{ ...MORPH, violinForm: form }} />
    </div>
  );
}
