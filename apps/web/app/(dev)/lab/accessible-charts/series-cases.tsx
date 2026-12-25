"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  BarTick,
  BarWhisker,
  BarXAxis,
  BarYAxis,
  boxPlotData,
  Candlestick,
  CandlestickChart,
  ChartTooltip,
  ComposedChart,
  Grid,
  Line,
  LineChart,
  LiveLine,
  LiveLineChart,
  type LiveLinePoint,
  LiveXAxis,
  LiveYAxis,
  ParticleLine,
  ProfitLossLine,
  Scatter,
  ScatterChart,
  SeriesBar,
  Violin,
  ViolinBox,
  ViolinTooltip,
  violinData,
  waterfallData,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useEffect, useState } from "react";
import {
  CASH_FLOW,
  INSTALLS,
  LATENCY,
  LONG_SERIES,
  ORDERS,
  PRICES,
  PROFIT,
  RESPONSE_TIMES,
  REVENUE,
  SIGNUPS,
  TRAFFIC,
} from "./cases";
import {
  type CaseProps,
  formatDollars,
  formatMs,
  type LabCase,
  MARGIN,
  VALUE_MARGIN,
  Versions,
} from "./lab-case";

const HORIZONTAL_MARGIN = { top: 8, right: 16, bottom: 8, left: 64 };

function RevenueCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={BarChart}
      chart={{ data: REVENUE, margin: MARGIN, xDataKey: "month" }}
      text={{ formatValue: formatDollars, label: "Revenue and costs by month" }}
    >
      <Grid horizontal />
      <Bar dataKey="revenue" fill="var(--chart-1)" />
      <Bar dataKey="costs" fill="var(--chart-3)" />
      <BarXAxis />
      <ChartTooltip />
    </Versions>
  );
}

function InstallsCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={BarChart}
      chart={{
        data: INSTALLS,
        margin: HORIZONTAL_MARGIN,
        orientation: "horizontal" as const,
        xDataKey: "chart",
      }}
      text={{ label: "Installs by chart type" }}
    >
      <Grid horizontal={false} vertical />
      <Bar dataKey="installs" fill="var(--chart-1)" />
      <BarYAxis />
      <ChartTooltip />
    </Versions>
  );
}

const CASH_ROWS = waterfallData(CASH_FLOW);

function WaterfallCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={BarChart}
      chart={{ data: CASH_ROWS, margin: VALUE_MARGIN, xDataKey: "label" }}
      text={{
        formatValue: formatDollars,
        label: "Cash from start to net",
        rowLabel: "Step",
      }}
    >
      <Grid horizontal />
      <Bar
        baseKey="waterfallStart"
        colorKey="waterfallColor"
        dataKey="waterfallEnd"
        lineCap={4}
      />
      <YAxis formatValue={formatDollars} />
      <BarXAxis />
      <ChartTooltip
        rows={(p) => {
          const isTotal = p.waterfallKind === "total";
          const end = Number(p.waterfallEnd);
          return [
            {
              color: String(p.waterfallColor),
              label: isTotal ? "Total" : "Change",
              value: formatDollars(
                isTotal ? end : end - Number(p.waterfallStart)
              ),
            },
          ];
        }}
      />
    </Versions>
  );
}

const BOX_ROWS = boxPlotData(RESPONSE_TIMES);
const BOX_SUMMARY = [
  ["High", "boxMax"],
  ["Median", "boxMedian"],
  ["Low", "boxMin"],
] as const;

function BoxPlotCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={BarChart}
      chart={{ data: BOX_ROWS, margin: VALUE_MARGIN, xDataKey: "page" }}
      text={{ formatValue: formatMs, label: "Response time by page" }}
    >
      <Grid horizontal />
      <BarWhisker highKey="boxMax" lowKey="boxMin" outliersKey="boxOutliers" />
      <Bar baseKey="boxQ1" dataKey="boxQ3" lineCap={4} />
      <BarTick valueKey="boxMedian" />
      <YAxis formatValue={formatMs} />
      <BarXAxis />
      <ChartTooltip
        rows={(p) =>
          BOX_SUMMARY.map(([label, key]) => ({
            color: "var(--chart-1)",
            label,
            value: formatMs(Number(p[key])),
          }))
        }
      />
    </Versions>
  );
}

const VIOLIN_ROWS = violinData(RESPONSE_TIMES, {
  bounds: [0, Number.POSITIVE_INFINITY],
});

function ViolinCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={BarChart}
      chart={{
        barGap: 0.3,
        data: VIOLIN_ROWS,
        margin: VALUE_MARGIN,
        xDataKey: "page",
      }}
      text={{ formatValue: formatMs, label: "Response time spread by page" }}
    >
      <Grid horizontal />
      <Violin />
      <ViolinBox />
      <YAxis formatValue={formatMs} />
      <BarXAxis />
      <ViolinTooltip formatValue={formatMs} label="Explore response times" />
    </Versions>
  );
}

function TrafficCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={LineChart}
      chart={{ data: TRAFFIC, margin: MARGIN }}
      text={{ label: "Daily visits by device" }}
    >
      <Grid horizontal />
      <Line dataKey="desktop" stroke="var(--chart-1)" />
      <Line dataKey="mobile" stroke="var(--chart-3)" />
      <XAxis />
      <ChartTooltip />
    </Versions>
  );
}

function LongCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={LineChart}
      chart={{ data: LONG_SERIES, margin: MARGIN }}
      text={{ formatValue: formatDollars, label: "Share price since 2013" }}
    >
      <Grid horizontal />
      <Line dataKey="price" stroke="var(--chart-1)" />
      <XAxis />
      <ChartTooltip />
    </Versions>
  );
}

function ProfitCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={LineChart}
      chart={{ data: PROFIT, margin: MARGIN }}
      text={{ formatValue: formatDollars, label: "Daily profit and loss" }}
    >
      <Grid highlightRowValues={[0]} horizontal />
      {/* Sets the scale and the tooltip; `ProfitLossLine` only draws. */}
      <Line
        dataKey="profit"
        fadeEdges={false}
        showHighlight={false}
        stroke="transparent"
        strokeWidth={0}
      />
      <ProfitLossLine dataKey="profit" />
      <XAxis />
      <ChartTooltip />
    </Versions>
  );
}

function ParticleCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={LineChart}
      chart={{ data: ORDERS, margin: MARGIN }}
      text={{ label: "Daily orders" }}
    >
      <ParticleLine dataKey="orders" />
      <XAxis />
      <ChartTooltip />
    </Versions>
  );
}

function AreaCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={AreaChart}
      chart={{ data: SIGNUPS, margin: MARGIN, stacked: true }}
      text={{ label: "Daily signups by channel" }}
    >
      <Grid horizontal />
      <Area dataKey="organic" fill="var(--chart-1)" />
      <Area dataKey="paid" fill="var(--chart-2)" />
      <Area dataKey="referral" fill="var(--chart-3)" />
      <XAxis />
      <ChartTooltip />
    </Versions>
  );
}

function ComposedCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={ComposedChart}
      chart={{ data: ORDERS, margin: MARGIN }}
      text={{
        label: "Daily orders and their trend",
        names: { average: "Trend" },
      }}
    >
      <Grid horizontal />
      <SeriesBar dataKey="orders" fill="var(--chart-1)" radius={3} />
      <Line dataKey="average" stroke="var(--chart-3)" />
      <XAxis />
      <ChartTooltip />
    </Versions>
  );
}

function ScatterCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={ScatterChart}
      chart={{ data: LATENCY, margin: MARGIN }}
      text={{
        formatValue: formatMs,
        label: "Daily latency, web and API",
        names: { api: "API" },
      }}
    >
      <Grid horizontal />
      <Scatter dataKey="web" fill="var(--chart-1)" />
      <Scatter dataKey="api" fill="var(--chart-3)" />
      <XAxis />
      <ChartTooltip />
    </Versions>
  );
}

function CandlestickCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={CandlestickChart}
      chart={{ data: PRICES, margin: MARGIN }}
      text={{
        formatValue: (value: number) => `$${value.toFixed(2)}`,
        label: "Daily share price",
      }}
    >
      <Grid horizontal />
      <Candlestick />
      <XAxis />
      <ChartTooltip showDots={false} />
    </Versions>
  );
}

/** One new point a second, the newest 60 kept. */
function useLivePrice() {
  const [data, setData] = useState<LiveLinePoint[]>([]);
  useEffect(() => {
    const priceAt = (time: number) =>
      Math.round((142 + Math.sin(time / 7) * 3 + Math.sin(time / 2.3)) * 100) /
      100;
    const start = Math.floor(Date.now() / 1000);
    setData(
      Array.from({ length: 40 }, (_, index) => {
        const time = start - 39 + index;
        return { time, value: priceAt(time) };
      })
    );
    const id = setInterval(() => {
      const time = Math.floor(Date.now() / 1000);
      setData((points) => [
        ...points.slice(-59),
        { time, value: priceAt(time) },
      ]);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return data;
}

const formatPrice = (value: number) => `$${value.toFixed(2)}`;
const LIVE_STYLE = { height: 260 };

function LiveCase(props: CaseProps) {
  const data = useLivePrice();
  return (
    <Versions
      {...props}
      Chart={LiveLineChart}
      chart={{
        data,
        margin: VALUE_MARGIN,
        style: LIVE_STYLE,
        value: data.at(-1)?.value ?? 142,
      }}
      text={{
        formatValue: formatPrice,
        label: "Live price",
        names: { value: "Price" },
      }}
    >
      <LiveLine
        dataKey="value"
        formatValue={formatPrice}
        stroke="var(--chart-1)"
      />
      <ChartTooltip showDatePill={false} />
      <LiveXAxis />
      <LiveYAxis formatValue={formatPrice} position="left" />
    </Versions>
  );
}

export const SERIES_CASES: LabCase[] = [
  {
    id: "bar",
    title: "Bar",
    note: "Two series",
    Chart: RevenueCase,
  },
  {
    id: "horizontal",
    title: "Horizontal bar",
    note: "Up and Down follow the order on screen",
    Chart: InstallsCase,
  },
  {
    id: "waterfall",
    title: "Waterfall",
    note: "Each change, and the running total after it",
    Chart: WaterfallCase,
  },
  {
    id: "box",
    title: "Box plot",
    note: "Outliers are listed, not only drawn",
    Chart: BoxPlotCase,
  },
  {
    id: "violin",
    title: "Violin",
    note: "Keeps its own keyboard support, which also moves along each shape",
    Chart: ViolinCase,
  },
  {
    id: "line",
    title: "Line",
    note: "One missing value",
    Chart: TrafficCase,
  },
  {
    id: "long",
    title: "Long line",
    note: "5,000 points cut to 100 rows",
    Chart: LongCase,
  },
  {
    id: "profit",
    title: "Profit and loss line",
    note: "The sign is in the text, not only the colour",
    Chart: ProfitCase,
  },
  {
    id: "particle",
    title: "Particle line",
    note: "Drawn on a canvas, which has no text of its own",
    Chart: ParticleCase,
  },
  {
    id: "live",
    title: "Live line",
    note: "Pauses while you step through it. The table refreshes every 10 seconds",
    Chart: LiveCase,
  },
  {
    id: "area",
    title: "Stacked area",
    note: "Each channel's own value, not its height in the stack",
    Chart: AreaCase,
  },
  {
    id: "composed",
    title: "Composed",
    note: "Bars and a line in one table",
    Chart: ComposedCase,
  },
  {
    id: "scatter",
    title: "Scatter",
    note: "Two series over time",
    Chart: ScatterCase,
  },
  {
    id: "candlestick",
    title: "Candlestick",
    note: "Open, high, low and close",
    Chart: CandlestickCase,
  },
];
