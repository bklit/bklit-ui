"use client";

import { Candlestick } from "@/components/charts/candlestick";
import { ComposedChart } from "@/components/charts/composed-chart";
import { Grid } from "@/components/charts/grid";
import { Line } from "@/components/charts/line";
import { LineChart } from "@/components/charts/line-chart";
import { PieCenter } from "@/components/charts/pie-center";
import { PieChart } from "@/components/charts/pie-chart";
import { PieSlice } from "@/components/charts/pie-slice";
import { ProfitLossLine, profitLossColor } from "@/components/charts/profit-loss-line";
import { SeriesBar } from "@/components/charts/series-bar";
import { LineSparkline } from "@/components/charts/sparkline";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { YAxis } from "@/components/charts/y-axis";
import { curveLinear } from "d3-shape";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import {
  type FinancePortfolio,
  financePortfolio,
} from "../data/finance-portfolio";
import { DashboardFrame, DashboardPanel } from "./dashboard-panel";

const VOLUME_COLOR =
  "color-mix(in oklch, var(--muted-foreground) 35%, transparent)";
const CASH_COLOR =
  "color-mix(in oklch, var(--muted-foreground) 45%, transparent)";
/** Share of `--chart-1` in each allocation slice, largest slice first. */
const SLICE_STRENGTHS = [100, 76, 54, 36];

const PRICE_MARGIN = { top: 12, right: 44, bottom: 40, left: 8 };
const PROFIT_MARGIN = { top: 12, right: 20, bottom: 40, left: 44 };
const AXIS_LABELS = { base: 3, sm: 4, md: 6 };

/** Keeps volume in the bottom quarter and lifts the candles above it. */
const PRICE_DOMAINS: Record<
  string,
  (domain: [number, number]) => [number, number]
> = {
  volume: ([, max]) => [0, max * 4],
  price: ([min, max]) => [min - (max - min) * 0.4, max],
};

const currencyFormat = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});
const priceFormat = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});
const signedCurrencyFormat = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
  style: "currency",
});
const signedPercentFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  signDisplay: "exceptZero",
  style: "percent",
});
const shareFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  style: "percent",
});
const volumeFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  notation: "compact",
});
const dayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
});

const formatAxisPrice = (value: number) => `$${Math.round(value)}`;
const formatAxisProfit = (value: number) =>
  value === 0
    ? "$0"
    : `${value < 0 ? "-" : ""}$${(Math.abs(value) / 1000).toFixed(Number.isInteger(value / 1000) ? 0 : 1)}k`;

const ratio = (part: number, whole: number) => (whole === 0 ? 0 : part / whole);

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

/** Local midnight, so the server and browser print the same calendar day. */
function parseDay(day: string) {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

function summarize(portfolio: FinancePortfolio) {
  const { candles, cash, holdings } = portfolio;
  const lastIndex = candles.length - 1;
  const valueOn = (index: number) =>
    cash +
    sum(
      holdings.map((holding) => holding.shares * (holding.closes[index] ?? 0))
    );

  const startValue = valueOn(0);
  const value = valueOn(lastIndex);
  const cost = sum(
    holdings.map((holding) => holding.shares * holding.averageCost)
  );

  const positions = holdings.map((holding) => {
    const price = holding.closes[lastIndex] ?? 0;
    const paid = holding.shares * holding.averageCost;
    const positionValue = holding.shares * price;
    return {
      ...holding,
      price,
      value: positionValue,
      profit: positionValue - paid,
      profitRate: ratio(positionValue - paid, paid),
    };
  });

  const byClass = new Map<string, number>();
  for (const position of positions) {
    byClass.set(
      position.assetClass,
      (byClass.get(position.assetClass) ?? 0) + position.value
    );
  }
  const allocation = [
    ...[...byClass]
      .sort(([, a], [, b]) => b - a)
      .map(([label, classValue], index) => ({
        label,
        value: classValue,
        color: `color-mix(in oklch, var(--chart-1) ${SLICE_STRENGTHS[index % SLICE_STRENGTHS.length]}%, var(--card))`,
      })),
    { label: "Cash", value: cash, color: CASH_COLOR },
  ];

  return {
    value,
    dayChange: value - valueOn(Math.max(lastIndex - 1, 0)),
    periodChange: value - startValue,
    startValue,
    unrealized: value - cash - cost,
    cost,
    positions: positions.sort((a, b) => b.value - a.value),
    allocation,
    priceRows: candles.map((candle) => ({
      ...candle,
      date: parseDay(candle.day),
    })),
    profitRows: candles.map((candle, index) => ({
      date: parseDay(candle.day),
      profit: Math.round(valueOn(index) - startValue),
    })),
  };
}

type Summary = ReturnType<typeof summarize>;

function PriceChart({ rows }: { rows: Summary["priceRows"] }) {
  return (
    <ComposedChart
      aspectRatio=""
      className="mt-3 -mb-2 h-76"
      data={rows}
      margin={PRICE_MARGIN}
      maxBarSize={6}
      yDomains={PRICE_DOMAINS}
    >
      <Grid horizontal yAxisId="price" />
      <SeriesBar
        dataKey="volume"
        fadedOpacity={0.5}
        fill={VOLUME_COLOR}
        yAxisId="volume"
      />
      <Candlestick widthRatio={0.5} yAxisId="price" />
      <YAxis
        formatValue={formatAxisPrice}
        orientation="right"
        yAxisId="price"
      />
      <XAxis numTicks={AXIS_LABELS} />
      <ChartTooltip
        rows={(point) => {
          const open = Number(point.open);
          const close = Number(point.close);
          const color = profitLossColor(close - open);
          return [
            { color, label: "Open", value: priceFormat.format(open) },
            {
              color,
              label: "High",
              value: priceFormat.format(Number(point.high)),
            },
            {
              color,
              label: "Low",
              value: priceFormat.format(Number(point.low)),
            },
            { color, label: "Close", value: priceFormat.format(close) },
            {
              color: VOLUME_COLOR,
              label: "Volume",
              value: volumeFormat.format(Number(point.volume)),
            },
          ];
        }}
        showDots={false}
      />
    </ComposedChart>
  );
}

function Allocation({
  slices,
  total,
}: {
  slices: Summary["allocation"];
  total: number;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className="mt-4 flex flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-4">
      <PieChart
        cornerRadius={2}
        data={slices}
        hoveredIndex={hoveredIndex}
        hoverOffset={4}
        innerRadius={62}
        onHoverChange={setHoveredIndex}
        padAngle={0.02}
        size={172}
      >
        {slices.map((slice, index) => (
          <PieSlice hoverEffect="grow" index={index} key={slice.label} />
        ))}
        <PieCenter>
          {({ label, value }) => (
            <span className="flex flex-col items-center gap-1 text-center">
              <span className="font-semibold text-base text-foreground/90 tabular-nums leading-none">
                {currencyFormat.format(value)}
              </span>
              <span className="text-muted-foreground text-xs leading-none">
                {label}
              </span>
            </span>
          )}
        </PieCenter>
      </PieChart>
      <ul className="min-w-44 flex-1 text-xs">
        {slices.map((slice, index) => (
          <li
            className={cn(
              "flex items-center gap-2 border-border/60 border-b py-2 transition-opacity last:border-b-0",
              hoveredIndex !== null && hoveredIndex !== index && "opacity-50"
            )}
            key={slice.label}
          >
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-[2px]"
              style={{ background: slice.color }}
            />
            <span className="text-muted-foreground">{slice.label}</span>
            <span className="ml-auto text-foreground/90 tabular-nums">
              {shareFormat.format(ratio(slice.value, total))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProfitChart({ rows }: { rows: Summary["profitRows"] }) {
  return (
    <div className="relative mt-3 -mb-2 min-h-60 flex-1">
      <LineChart
        aspectRatio=""
        className="absolute inset-0"
        data={rows}
        margin={PROFIT_MARGIN}
      >
        <Grid highlightRowValues={[0]} horizontal />
        {/* Registers the series for the y-domain and tooltip. */}
        <Line
          curve={curveLinear}
          dataKey="profit"
          fadeEdges={false}
          showHighlight={false}
          stroke="transparent"
          strokeWidth={0}
        />
        <ProfitLossLine dataKey="profit" strokeWidth={2} />
        <YAxis formatValue={formatAxisProfit} />
        <XAxis numTicks={AXIS_LABELS} />
        <ChartTooltip
          indicatorColor={(point) => profitLossColor(Number(point.profit))}
          rows={(point) => [
            {
              color: profitLossColor(Number(point.profit)),
              label: "Profit/loss",
              value: signedCurrencyFormat.format(Number(point.profit)),
            },
          ]}
        />
      </LineChart>
    </div>
  );
}

function HoldingsTable({ positions }: { positions: Summary["positions"] }) {
  return (
    <table className="mt-3 w-full text-xs tabular-nums">
      <thead>
        <tr className="border-border/60 border-b text-muted-foreground">
          <th className="py-2 pr-3 text-left font-normal" scope="col">
            Holding
          </th>
          <th
            className="@md:table-cell hidden px-3 py-2 text-left font-normal"
            scope="col"
          >
            Trend
          </th>
          <th
            className="@lg:table-cell hidden px-3 py-2 text-right font-normal"
            scope="col"
          >
            Price
          </th>
          <th className="px-3 py-2 text-right font-normal" scope="col">
            Value
          </th>
          <th className="py-2 pl-3 text-right font-normal" scope="col">
            Profit/loss
          </th>
        </tr>
      </thead>
      <tbody>
        {positions.map((position) => (
          <tr
            className="border-border/60 border-b last:border-b-0"
            key={position.ticker}
          >
            <td className="py-2 pr-3">
              <span className="block font-medium text-foreground/90">
                {position.ticker}
              </span>
              <span className="block text-muted-foreground">
                {position.name}
              </span>
            </td>
            <td className="@md:table-cell hidden px-3 py-2">
              <LineSparkline
                aria-label={`${position.name} closing price`}
                color="var(--chart-1)"
                curve="linear"
                data={position.closes}
                dataKey={(close) => close}
                height={24}
                interactive={false}
                strokeWidth={1.25}
                width={72}
              />
            </td>
            <td className="@lg:table-cell hidden px-3 py-2 text-right text-foreground/90">
              {priceFormat.format(position.price)}
            </td>
            <td className="px-3 py-2 text-right text-foreground/90">
              {currencyFormat.format(position.value)}
            </td>
            <td className="py-2 pl-3 text-right">
              <span className="block text-foreground/90">
                {signedCurrencyFormat.format(position.profit)}
              </span>
              <span className="block text-muted-foreground">
                {signedPercentFormat.format(position.profitRate)}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export interface FinanceDashboardProps {
  /** Needs at least two trading days, oldest first. */
  portfolio?: FinancePortfolio;
}

export function FinanceDashboard({
  portfolio = financePortfolio,
}: FinanceDashboardProps) {
  const summary = useMemo(() => summarize(portfolio), [portfolio]);
  const featured = portfolio.holdings.find(
    (holding) => holding.ticker === portfolio.featuredTicker
  );
  const lastCandle = summary.priceRows.at(-1);
  const previousCandle = summary.priceRows.at(-2);
  const firstCandle = summary.priceRows[0];

  if (!(firstCandle && lastCandle && previousCandle)) {
    return null;
  }

  const since = dayFormat.format(firstCandle.date);
  const previousValue = summary.value - summary.dayChange;

  return (
    <DashboardFrame className="@2xl:grid-cols-2 @4xl:grid-cols-12">
      <div className="@2xl:col-span-full grid @3xl:grid-cols-4 grid-cols-2 gap-1">
        <DashboardPanel
          note={`${dayFormat.format(lastCandle.date)} close`}
          title="Portfolio value"
          value={currencyFormat.format(summary.value)}
        />
        <DashboardPanel
          note={signedPercentFormat.format(
            ratio(summary.dayChange, previousValue)
          )}
          title="Day change"
          value={signedCurrencyFormat.format(summary.dayChange)}
        />
        <DashboardPanel
          note={signedPercentFormat.format(
            ratio(summary.periodChange, summary.startValue)
          )}
          title={`Since ${since}`}
          value={signedCurrencyFormat.format(summary.periodChange)}
        />
        <DashboardPanel
          note={signedPercentFormat.format(
            ratio(summary.unrealized, summary.cost)
          )}
          title="Unrealized profit"
          value={signedCurrencyFormat.format(summary.unrealized)}
        />
      </div>

      <DashboardPanel
        action={
          <span className="text-muted-foreground text-xs">
            Daily price and volume
          </span>
        }
        className="@2xl:col-span-full @4xl:col-span-8"
        note={`${signedPercentFormat.format(
          ratio(lastCandle.close - previousCandle.close, previousCandle.close)
        )} on the day`}
        title={
          featured
            ? `${featured.name} (${featured.ticker})`
            : portfolio.featuredTicker
        }
        value={priceFormat.format(lastCandle.close)}
      >
        <PriceChart rows={summary.priceRows} />
      </DashboardPanel>

      <DashboardPanel className="@4xl:col-span-4" title="Allocation">
        <Allocation slices={summary.allocation} total={summary.value} />
      </DashboardPanel>

      <DashboardPanel
        className="@4xl:col-span-5"
        note={`since ${since}`}
        title="Profit/loss"
        value={signedCurrencyFormat.format(summary.periodChange)}
      >
        <ProfitChart rows={summary.profitRows} />
      </DashboardPanel>

      <DashboardPanel
        className="@container @2xl:col-span-full @4xl:col-span-7"
        title="Holdings"
      >
        <HoldingsTable positions={summary.positions} />
      </DashboardPanel>
    </DashboardFrame>
  );
}
