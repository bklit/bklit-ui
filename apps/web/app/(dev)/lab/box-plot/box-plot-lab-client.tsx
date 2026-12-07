"use client";

import {
  Bar,
  BarChart,
  BarTick,
  BarWhisker,
  BarXAxis,
  BarYAxis,
  boxPlotData,
  ChartTooltip,
  Grid,
  PatternPreset,
  type TooltipRow,
  YAxis,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { ChoiceControl, Section } from "../regression/lab-controls";
import { AB_ROWS, LATENCY_ROWS, RELEASE_ROWS } from "./lab-data";

const ms = (v: number) => `${Math.round(v)} ms`;
const pct = (v: number) => `${v}%`;

function Frame({
  caption,
  children,
}: {
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="font-mono text-muted-foreground text-xs">
        {caption}
      </figcaption>
      <div className="rounded-xl border bg-card p-2">{children}</div>
    </figure>
  );
}

function boxRows(p: Record<string, unknown>): TooltipRow[] {
  const color = "var(--chart-1)";
  const outliers = (p.boxOutliers as number[]) ?? [];
  return [
    { color, label: "Max", value: ms(Number(p.boxMax)) },
    { color, label: "Q3", value: ms(Number(p.boxQ3)) },
    { color, label: "Median", value: ms(Number(p.boxMedian)) },
    { color, label: "Q1", value: ms(Number(p.boxQ1)) },
    { color, label: "Min", value: ms(Number(p.boxMin)) },
    ...(outliers.length > 0
      ? [{ color, label: "Outliers", value: outliers.length }]
      : []),
  ];
}

type Whisker = "tukey" | "minmax";
type Fill = "solid" | "soft";

function BoxPlotSection() {
  const [whisker, setWhisker] = useState<Whisker>("tukey");
  const [fill, setFill] = useState<Fill>("soft");
  const data = boxPlotData(LATENCY_ROWS, {
    whisker: whisker === "tukey" ? 1.5 : "minmax",
  });
  const boxFill =
    fill === "solid"
      ? "var(--chart-1)"
      : "var(--chart-1-muted, color-mix(in oklch, var(--chart-1) 35%, var(--chart-background)))";
  const tickStroke = fill === "solid" ? undefined : "var(--chart-1)";
  return (
    <Section
      actions={
        <>
          <ChoiceControl
            label="Whiskers"
            onChange={setWhisker}
            options={[
              { value: "tukey", label: "1.5 × IQR" },
              { value: "minmax", label: "Min / max" },
            ]}
            value={whisker}
          />
          <ChoiceControl
            label="Box"
            onChange={setFill}
            options={[
              { value: "soft", label: "Soft" },
              { value: "solid", label: "Solid" },
            ]}
            value={fill}
          />
        </>
      }
      description="boxPlotData + BarWhisker (behind) + range Bar (Q1–Q3) + BarTick (median)."
      title="Box plot"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Frame caption="vertical">
          <BarChart
            data={data}
            margin={{ top: 16, right: 8, bottom: 40, left: 56 }}
            xDataKey="endpoint"
          >
            <Grid horizontal />
            <BarWhisker
              highKey="boxMax"
              lowKey="boxMin"
              outliersKey="boxOutliers"
            />
            <Bar baseKey="boxQ1" dataKey="boxQ3" fill={boxFill} lineCap={4} />
            <BarTick stroke={tickStroke} valueKey="boxMedian" />
            <YAxis formatValue={ms} />
            <BarXAxis />
            <ChartTooltip rows={boxRows} />
          </BarChart>
        </Frame>
        <Frame caption='orientation="horizontal"'>
          <BarChart
            data={data}
            margin={{ top: 8, right: 16, bottom: 8, left: 72 }}
            orientation="horizontal"
            xDataKey="endpoint"
          >
            <Grid horizontal={false} vertical />
            <BarWhisker
              highKey="boxMax"
              lowKey="boxMin"
              outliersKey="boxOutliers"
            />
            <Bar baseKey="boxQ1" dataKey="boxQ3" fill={boxFill} lineCap={4} />
            <BarTick stroke={tickStroke} valueKey="boxMedian" />
            <BarYAxis />
            <ChartTooltip rows={boxRows} showCrosshair={false} />
          </BarChart>
        </Frame>
      </div>
    </Section>
  );
}

const releaseData = RELEASE_ROWS.map((row) => {
  const [b] = boxPlotData([{ values: row.before }]);
  const [a] = boxPlotData([{ values: row.after }]);
  return {
    endpoint: row.endpoint,
    bQ1: b?.boxQ1,
    bQ3: b?.boxQ3,
    bMed: b?.boxMedian,
    bMin: b?.boxMin,
    bMax: b?.boxMax,
    bOut: b?.boxOutliers,
    aQ1: a?.boxQ1,
    aQ3: a?.boxQ3,
    aMed: a?.boxMedian,
    aMin: a?.boxMin,
    aMax: a?.boxMax,
    aOut: a?.boxOutliers,
  };
});

function GroupedSection() {
  return (
    <Section
      description="Two Bars; each BarWhisker / BarTick lines up with its Bar via barKey."
      title="Grouped box plots"
    >
      <Frame caption="barKey='bQ3' / 'aQ3'">
        <BarChart
          aspectRatio="3 / 1"
          data={releaseData}
          margin={{ top: 16, right: 8, bottom: 40, left: 56 }}
          xDataKey="endpoint"
        >
          <Grid horizontal />
          <BarWhisker
            barKey="bQ3"
            highKey="bMax"
            lowKey="bMin"
            outliersKey="bOut"
            stroke="var(--chart-3)"
          />
          <BarWhisker
            barKey="aQ3"
            highKey="aMax"
            lowKey="aMin"
            outliersKey="aOut"
            stroke="var(--chart-1)"
          />
          <Bar
            baseKey="bQ1"
            dataKey="bQ3"
            fill="var(--chart-3)"
            groupGap={12}
            lineCap={4}
          />
          <Bar
            baseKey="aQ1"
            dataKey="aQ3"
            fill="var(--chart-1)"
            groupGap={12}
            lineCap={4}
          />
          <BarTick barKey="bQ3" groupGap={12} valueKey="bMed" />
          <BarTick barKey="aQ3" groupGap={12} valueKey="aMed" />
          <YAxis formatValue={ms} />
          <BarXAxis />
          <ChartTooltip />
        </BarChart>
      </Frame>
    </Section>
  );
}

function ErrorBarSection() {
  return (
    <Section
      description="BarWhisker after the Bar draws over it: a 95% confidence interval."
      title="Error bars"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Frame caption="vertical, whisker over the bar">
          <BarChart
            data={AB_ROWS}
            margin={{ top: 16, right: 8, bottom: 40, left: 40 }}
            xDataKey="variant"
          >
            <Grid horizontal />
            <Bar dataKey="rate" fill="var(--chart-2)" lineCap={4} />
            <BarWhisker highKey="high" lowKey="low" />
            <YAxis formatValue={pct} />
            <BarXAxis />
            <ChartTooltip />
          </BarChart>
        </Frame>
        <Frame caption="mean tick + interval only (no bar fill)">
          <BarChart
            data={AB_ROWS}
            margin={{ top: 16, right: 8, bottom: 40, left: 40 }}
            xDataKey="variant"
          >
            <Grid horizontal />
            <BarWhisker
              capWidth={0.3}
              highKey="high"
              lowKey="low"
              stroke="var(--chart-4)"
            />
            <Bar baseKey="low" dataKey="high" fill="transparent" />
            <BarTick
              stroke="var(--chart-4)"
              strokeWidth={3}
              valueKey="rate"
              width={0.6}
            />
            <YAxis formatValue={pct} />
            <BarXAxis />
            <ChartTooltip />
          </BarChart>
        </Frame>
      </div>
    </Section>
  );
}

const ROW_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-1)",
];

type Pattern = "none" | "diagonal-up" | "dots" | "horizontal";
type Toggle = "on" | "off";
const TOGGLE = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
] as const;

function StylingSection() {
  const [pattern, setPattern] = useState<Pattern>("diagonal-up");
  const [inside, setInside] = useState<Toggle>("on");
  const [rowColors, setRowColors] = useState<Toggle>("on");
  const [dashed, setDashed] = useState<Toggle>("off");
  const [filled, setFilled] = useState<Toggle>("on");
  const data = boxPlotData(LATENCY_ROWS).map((row, i) => ({
    ...row,
    color: ROW_COLORS[i % ROW_COLORS.length],
  }));
  const colorKey = rowColors === "on" ? "color" : undefined;
  const patternUrl = pattern === "none" ? undefined : "url(#lab-box-pattern)";
  return (
    <Section
      actions={
        <div className="flex flex-wrap gap-3">
          <ChoiceControl
            label="Pattern"
            onChange={setPattern}
            options={[
              { value: "none", label: "None" },
              { value: "diagonal-up", label: "Diagonal" },
              { value: "dots", label: "Dots" },
              { value: "horizontal", label: "Lines" },
            ]}
            value={pattern}
          />
          <ChoiceControl
            label="Inside stroke"
            onChange={setInside}
            options={TOGGLE}
            value={inside}
          />
          <ChoiceControl
            label="Row colors"
            onChange={setRowColors}
            options={TOGGLE}
            value={rowColors}
          />
          <ChoiceControl
            label="Dashed whiskers"
            onChange={setDashed}
            options={TOGGLE}
            value={dashed}
          />
          <ChoiceControl
            label="Filled outliers"
            onChange={setFilled}
            options={TOGGLE}
            value={filled}
          />
        </div>
      }
      description="Bar pattern (solid fill underneath, like Candlestick) + insideStrokeWidth, colorKey on every layer, dashed whiskers, filled outliers, dashed target tick."
      title="Styling"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Frame caption="box plot, candlestick-style pattern">
          <BarChart
            data={data}
            margin={{ top: 16, right: 8, bottom: 40, left: 56 }}
            xDataKey="endpoint"
          >
            {pattern === "none" ? null : (
              <PatternPreset
                color="rgba(0,0,0,0.35)"
                id="lab-box-pattern"
                preset={pattern}
                scale={1.5}
              />
            )}
            <Grid horizontal />
            <BarWhisker
              colorKey={colorKey}
              highKey="boxMax"
              lowKey="boxMin"
              outlierFill={
                filled === "on" ? "var(--chart-foreground)" : undefined
              }
              outliersKey="boxOutliers"
              strokeDasharray={dashed === "on" ? "4 3" : undefined}
            />
            <Bar
              baseKey="boxQ1"
              colorKey={colorKey}
              dataKey="boxQ3"
              fill="var(--chart-1)"
              insideStrokeWidth={inside === "on" ? 1 : 0}
              lineCap={4}
              pattern={patternUrl}
            />
            <BarTick valueKey="boxMedian" />
            <YAxis formatValue={ms} />
            <BarXAxis />
            <ChartTooltip rows={boxRows} />
          </BarChart>
        </Frame>
        <Frame caption="BarTick as a dashed target over plain bars">
          <BarChart
            data={AB_ROWS.map((r) => ({ ...r, target: 5 }))}
            margin={{ top: 16, right: 8, bottom: 40, left: 40 }}
            xDataKey="variant"
          >
            {pattern === "none" ? null : (
              <PatternPreset
                color="rgba(0,0,0,0.35)"
                id="lab-target-pattern"
                preset={pattern}
                scale={1.5}
              />
            )}
            <Grid horizontal />
            <Bar
              dataKey="rate"
              fill="var(--chart-2)"
              insideStrokeWidth={inside === "on" ? 1 : 0}
              lineCap={4}
              pattern={
                pattern === "none" ? undefined : "url(#lab-target-pattern)"
              }
            />
            <BarTick
              stroke="var(--chart-foreground)"
              strokeDasharray="4 3"
              valueKey="target"
              width={1.3}
            />
            <YAxis formatValue={pct} />
            <BarXAxis />
            <ChartTooltip />
          </BarChart>
        </Frame>
      </div>
    </Section>
  );
}

export function BoxPlotLabClient() {
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl">Box plot lab — after</h1>
        <p className="text-muted-foreground text-sm">
          New: <code>boxPlotData</code>, <code>BarWhisker</code>,{" "}
          <code>BarTick</code>, and <code>Bar pattern</code> /{" "}
          <code>insideStrokeWidth</code>. Compare with the before server on
          :3010.
        </p>
      </header>
      <BoxPlotSection />
      <GroupedSection />
      <ErrorBarSection />
      <StylingSection />
    </>
  );
}
