"use client";

import {
  Area,
  AreaChart,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { ChoiceControl, Section } from "../regression/lab-controls";

const DAYS = 24;

function day(i: number) {
  return new Date(Date.UTC(2026, 10, 1 + i));
}

/** Two smooth series with a few holes (`null`) to show join vs gap. */
const GAP_DATA = Array.from({ length: DAYS }, (_, i) => {
  const hole = i === 6 || i === 7 || i === 15;
  return {
    date: day(i),
    visitors: hole ? null : Math.round(420 + 160 * Math.sin(i / 3) + i * 8),
    signups: i === 11 ? null : Math.round(180 + 60 * Math.cos(i / 4) + i * 3),
  };
});

/** Three channels; `refunds` optionally goes negative to show diverging stacks. */
function stackData(withNegative: boolean) {
  return Array.from({ length: DAYS }, (_, i) => ({
    date: day(i),
    organic: Math.round(300 + 120 * Math.sin(i / 4) + i * 6),
    paid: Math.round(180 + 90 * Math.cos(i / 3)),
    referral: Math.round(90 + 50 * Math.sin(i / 2 + 1)),
    ...(withNegative
      ? { refunds: -Math.round(60 + 40 * Math.abs(Math.sin(i / 2))) }
      : {}),
  }));
}

const STACK_SERIES = [
  { key: "organic", color: "var(--chart-1)" },
  { key: "paid", color: "var(--chart-2)" },
  { key: "referral", color: "var(--chart-3)" },
] as const;

const percent = (value: number) => `${Math.round(value * 100)}%`;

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

type OnOff = "on" | "off";
const ON_OFF = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
] as const;

function LineSection() {
  const [connect, setConnect] = useState<OnOff>("off");
  const [dash, setDash] = useState<"none" | "5 5" | "2 4" | "12 4 2 4">("5 5");
  const connectNulls = connect === "on";
  const strokeDasharray = dash === "none" ? undefined : dash;

  return (
    <Section
      actions={
        <>
          <ChoiceControl
            label="connectNulls"
            onChange={setConnect}
            options={ON_OFF}
            value={connect}
          />
          <ChoiceControl
            label="strokeDasharray (signups)"
            onChange={setDash}
            options={[
              { value: "none", label: "none" },
              { value: "5 5", label: "5 5" },
              { value: "2 4", label: "2 4" },
              { value: "12 4 2 4", label: "12 4 2 4" },
            ]}
            value={dash}
          />
        </>
      }
      description="Recharts LineChartConnectNulls + DashedLineChart. Holes at days 7–8 and 16 (visitors) and day 12 (signups)."
      title="Line: gaps and dashes"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Frame
          caption={`<Line connectNulls={${connectNulls}} strokeDasharray=${strokeDasharray ? `"${strokeDasharray}"` : "undefined"} />`}
        >
          <LineChart data={GAP_DATA}>
            <Grid horizontal />
            <Line
              connectNulls={connectNulls}
              dataKey="visitors"
              fadeEdges={false}
              showMarkers
              stroke="var(--chart-1)"
            />
            <Line
              connectNulls={connectNulls}
              dataKey="signups"
              fadeEdges={false}
              stroke="var(--chart-2)"
              strokeDasharray={strokeDasharray}
            />
            <YAxis />
            <XAxis />
            <ChartTooltip />
          </LineChart>
        </Frame>
        <Frame caption="Before: default join (same as connectNulls on)">
          <LineChart data={GAP_DATA}>
            <Grid horizontal />
            <Line
              dataKey="visitors"
              fadeEdges={false}
              stroke="var(--chart-1)"
            />
            <Line dataKey="signups" fadeEdges={false} stroke="var(--chart-2)" />
            <YAxis />
            <XAxis />
            <ChartTooltip />
          </LineChart>
        </Frame>
      </div>
    </Section>
  );
}

function AreaGapSection() {
  const [connect, setConnect] = useState<OnOff>("off");
  const connectNulls = connect === "on";
  return (
    <Section
      actions={
        <ChoiceControl
          label="connectNulls"
          onChange={setConnect}
          options={ON_OFF}
          value={connect}
        />
      }
      description="Recharts AreaChartConnectNulls."
      title="Area: gaps"
    >
      <Frame caption={`<Area connectNulls={${connectNulls}} />`}>
        <AreaChart aspectRatio="3 / 1" data={GAP_DATA}>
          <Grid horizontal />
          <Area
            connectNulls={connectNulls}
            dataKey="visitors"
            fill="var(--chart-1)"
          />
          <YAxis />
          <XAxis />
          <ChartTooltip />
        </AreaChart>
      </Frame>
    </Section>
  );
}

type StackMode = "off" | "stacked" | "expand";

function StackSection() {
  const [mode, setMode] = useState<StackMode>("stacked");
  const [negative, setNegative] = useState<OnOff>("off");
  const [markers, setMarkers] = useState<OnOff>("off");
  const [labels, setLabels] = useState<OnOff>("off");
  const data = stackData(negative === "on");
  const series =
    negative === "on"
      ? [...STACK_SERIES, { key: "refunds", color: "var(--chart-5)" } as const]
      : STACK_SERIES;
  const stacked = mode !== "off";
  const expand = mode === "expand";

  return (
    <Section
      actions={
        <>
          <ChoiceControl
            label="mode"
            onChange={setMode}
            options={[
              { value: "off", label: "Overlap" },
              { value: "stacked", label: "stacked" },
              { value: "expand", label: 'stackOffset="expand"' },
            ]}
            value={mode}
          />
          <ChoiceControl
            label="negative series"
            onChange={setNegative}
            options={ON_OFF}
            value={negative}
          />
          <ChoiceControl
            label="markers"
            onChange={setMarkers}
            options={ON_OFF}
            value={markers}
          />
          <ChoiceControl
            label="value labels"
            onChange={setLabels}
            options={ON_OFF}
            value={labels}
          />
        </>
      }
      description="Recharts StackedAreaChart + PercentAreaChart. Tooltip rows and value labels should show each channel's own value; dots should sit on each layer's top edge."
      title="Area: stacking"
    >
      <Frame
        caption={`<AreaChart${stacked ? " stacked" : ""}${expand ? ' stackOffset="expand"' : ""}>`}
      >
        <AreaChart
          aspectRatio="5 / 2"
          data={data}
          key={`${mode}-${negative}`}
          stacked={stacked}
          stackOffset={expand ? "expand" : "none"}
        >
          <Grid horizontal />
          {series.map((s) => (
            <Area
              dataKey={s.key}
              fill={s.color}
              fillOpacity={stacked ? 0.55 : 0.3}
              gradientToOpacity={stacked ? 0.35 : 0}
              key={s.key}
              showMarkers={markers === "on"}
              showValue={labels === "on"}
            />
          ))}
          <YAxis formatValue={expand ? percent : undefined} />
          <XAxis />
          <ChartTooltip />
        </AreaChart>
      </Frame>
    </Section>
  );
}

export function LineAreaLabClient() {
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl">Line + area lab</h1>
        <p className="text-muted-foreground text-sm">
          Temporary: previews the Recharts-audit Line / Area gaps before they
          land in Studio and docs.
        </p>
      </header>
      <LineSection />
      <AreaGapSection />
      <StackSection />
    </>
  );
}
