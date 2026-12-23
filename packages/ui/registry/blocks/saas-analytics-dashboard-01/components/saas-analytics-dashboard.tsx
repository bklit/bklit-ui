"use client";

import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { FunnelChart } from "@/components/charts/funnel-chart";
import { Grid } from "@/components/charts/grid";
import { Line } from "@/components/charts/line";
import { LineChart } from "@/components/charts/line-chart";
import { LineSparkline } from "@/components/charts/sparkline";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { YAxis } from "@/components/charts/y-axis";
import { curveMonotoneX } from "d3-shape";
import { useMemo } from "react";
import {
  type SaasAnalyticsData,
  type SaasMonth,
  type SaasPlan,
  type SaasPlanCounts,
  saasAnalytics,
} from "../data/saas-analytics";
import {
  DashboardFrame,
  DashboardLegend,
  DashboardPanel,
} from "./dashboard-panel";

const PLANS: { key: SaasPlan; label: string; color: string }[] = [
  { key: "starter", label: "Starter", color: "var(--chart-1)" },
  {
    key: "team",
    label: "Team",
    color: "color-mix(in oklch, var(--chart-1) 64%, var(--card))",
  },
  {
    key: "business",
    label: "Business",
    color: "color-mix(in oklch, var(--chart-1) 36%, var(--card))",
  },
];

const PREVIOUS_COLOR =
  "color-mix(in oklch, var(--muted-foreground) 60%, transparent)";

const LINE_MARGIN = { top: 12, right: 12, bottom: 40, left: 44 };
const BAR_MARGIN = { top: 12, right: 4, bottom: 40, left: 44 };
const AXIS_LABELS = { base: 4, sm: 6, md: 12 };

const countFormat = new Intl.NumberFormat("en-US");
const currencyFormat = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});
const compactCurrencyFormat = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 2,
  notation: "compact",
  style: "currency",
});
const percentFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  style: "percent",
});
const changeFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  signDisplay: "exceptZero",
  style: "percent",
});

const formatCount = (value: number) => countFormat.format(value);
const formatCurrency = (value: number) => currencyFormat.format(value);
const formatThousands = (value: number) =>
  value === 0 ? "$0" : `$${Math.round(value / 1000)}k`;

const sumPlans = (counts: SaasPlanCounts) =>
  counts.starter + counts.team + counts.business;

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

const change = (current: number, previous: number) =>
  previous === 0 ? 0 : (current - previous) / previous;

function monthRevenue(month: SaasMonth, prices: SaasPlanCounts) {
  return (
    month.customers.starter * prices.starter +
    month.customers.team * prices.team +
    month.customers.business * prices.business
  );
}

function summarize({ months, planPrices, year }: SaasAnalyticsData) {
  const rows = months.map((month, index) => ({
    date: new Date(year, index, 1),
    month: month.month,
    revenue: monthRevenue(month, planPrices),
    previousRevenue: month.previousRevenue,
    customers: sumPlans(month.customers),
    signups: sumPlans(month.signups),
    activationRate: month.activated / Math.max(sumPlans(month.signups), 1),
  }));
  const revenue = sum(rows.map((row) => row.revenue));
  const previousRevenue = sum(rows.map((row) => row.previousRevenue));

  return {
    rows,
    revenue,
    revenueChange: change(revenue, previousRevenue),
    signupRows: months.map(({ month, signups }) => ({ month, ...signups })),
    signups: sum(rows.map((row) => row.signups)),
    monthLabels: months.map((month) => month.month),
  };
}

function KpiPanel({
  title,
  values,
  format,
  change: changeText,
  previousMonth,
}: {
  title: string;
  /** Monthly values, oldest first. The last one is the headline. */
  values: number[];
  format: (value: number) => string;
  change: string;
  previousMonth: string;
}) {
  return (
    <DashboardPanel
      note={`${changeText} vs ${previousMonth}`}
      title={title}
      value={format(values.at(-1) ?? 0)}
    >
      <div className="mt-3">
        <LineSparkline
          aria-label={`${title} by month`}
          color="var(--chart-1)"
          curve="monotone"
          data={values}
          dataKey={(value) => value}
          height={28}
          interactive={false}
          strokeWidth={1.5}
        />
      </div>
    </DashboardPanel>
  );
}

function ActivationFunnel({ month }: { month: SaasMonth }) {
  const signups = sumPlans(month.signups);
  const stages = [
    { label: "Signed up", value: signups },
    { label: "Set up", value: month.onboarded },
    { label: "Activated", value: month.activated },
    { label: "Started paying", value: month.newCustomers },
  ];

  return (
    <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
      <FunnelChart
        className="h-40"
        color="var(--chart-1)"
        data={stages}
        gap={2}
        layers={2}
        showLabels={false}
        showPercentage={false}
        showValues={false}
        style={{ aspectRatio: "auto" }}
      />
      <dl className="grid grid-cols-4 gap-0.5 text-xs">
        {stages.map((stage) => (
          <div className="flex min-w-0 flex-col gap-1 pr-2" key={stage.label}>
            <dt className="text-pretty text-muted-foreground leading-4">
              {stage.label}
            </dt>
            <dd className="mt-auto font-medium text-foreground/90 text-sm tabular-nums">
              {formatCount(stage.value)}
            </dd>
            <dd className="text-muted-foreground tabular-nums">
              {percentFormat.format(stage.value / Math.max(signups, 1))}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export interface SaasAnalyticsDashboardProps {
  /** Needs at least two months, oldest first. */
  data?: SaasAnalyticsData;
}

export function SaasAnalyticsDashboard({
  data = saasAnalytics,
}: SaasAnalyticsDashboardProps) {
  const summary = useMemo(() => summarize(data), [data]);
  const { rows, monthLabels } = summary;
  const current = rows.at(-1);
  const previous = rows.at(-2);
  const currentMonth = data.months.at(-1);

  if (!(current && previous && currentMonth)) {
    return null;
  }

  const ratePoints = (current.activationRate - previous.activationRate) * 100;
  const currentYear = String(data.year);
  const previousYear = String(data.year - 1);

  return (
    <DashboardFrame className="@2xl:grid-cols-2">
      <div className="@2xl:col-span-2 grid @3xl:grid-cols-4 grid-cols-2 gap-1">
        <KpiPanel
          change={changeFormat.format(
            change(current.revenue, previous.revenue)
          )}
          format={formatCurrency}
          previousMonth={previous.month}
          title="Monthly revenue"
          values={rows.map((row) => row.revenue)}
        />
        <KpiPanel
          change={changeFormat.format(
            change(current.customers, previous.customers)
          )}
          format={formatCount}
          previousMonth={previous.month}
          title="Paying customers"
          values={rows.map((row) => row.customers)}
        />
        <KpiPanel
          change={changeFormat.format(
            change(current.signups, previous.signups)
          )}
          format={formatCount}
          previousMonth={previous.month}
          title="Signups"
          values={rows.map((row) => row.signups)}
        />
        <KpiPanel
          change={`${ratePoints >= 0 ? "+" : ""}${ratePoints.toFixed(1)} pts`}
          format={percentFormat.format}
          previousMonth={previous.month}
          title="Activation rate"
          values={rows.map((row) => row.activationRate)}
        />
      </div>

      <DashboardPanel
        action={
          <DashboardLegend
            items={[
              { label: currentYear, color: "var(--chart-1)" },
              { label: previousYear, color: PREVIOUS_COLOR },
            ]}
          />
        }
        className="@2xl:col-span-2"
        note={`${changeFormat.format(summary.revenueChange)} vs ${previousYear}`}
        title={`Revenue, ${currentYear}`}
        value={compactCurrencyFormat.format(summary.revenue)}
      >
        <LineChart
          aspectRatio=""
          className="mt-3 -mb-2 h-66"
          data={rows}
          margin={LINE_MARGIN}
        >
          <Grid horizontal />
          <Line
            curve={curveMonotoneX}
            dataKey="previousRevenue"
            fadeEdges={false}
            showHighlight={false}
            stroke={PREVIOUS_COLOR}
            strokeDasharray="4 4"
            strokeWidth={1.5}
          />
          <Line
            curve={curveMonotoneX}
            dataKey="revenue"
            fadeEdges={false}
            stroke="var(--chart-1)"
            strokeWidth={2}
          />
          <YAxis formatValue={formatThousands} />
          <XAxis labels={monthLabels} numTicks={AXIS_LABELS} />
          <ChartTooltip
            dateLabels={monthLabels}
            rows={(point) => [
              {
                color: "var(--chart-1)",
                label: currentYear,
                value: formatCurrency(Number(point.revenue)),
              },
              {
                color: PREVIOUS_COLOR,
                label: previousYear,
                value: formatCurrency(Number(point.previousRevenue)),
              },
            ]}
          />
        </LineChart>
      </DashboardPanel>

      <DashboardPanel
        action={<DashboardLegend items={PLANS} />}
        note={`in ${currentYear}`}
        title="Signups by plan"
        value={formatCount(summary.signups)}
      >
        <BarChart
          barWidth={10}
          className="mt-3 -mb-2 h-62"
          data={summary.signupRows}
          margin={BAR_MARGIN}
          stacked
          stackGap={1}
          xDataKey="month"
        >
          <Grid horizontal numTicksRows={4} />
          {PLANS.map((plan) => (
            <Bar
              dataKey={plan.key}
              fill={plan.color}
              key={plan.key}
              lineCap={1}
            />
          ))}
          <YAxis formatValue={formatCount} numTicks={4} />
          <BarXAxis maxLabels={AXIS_LABELS} />
          <ChartTooltip
            rows={(point) =>
              PLANS.map((plan) => ({
                color: plan.color,
                label: plan.label,
                value: formatCount(Number(point[plan.key])),
              }))
            }
          />
        </BarChart>
      </DashboardPanel>

      <DashboardPanel
        note="of signups started paying"
        title={`Activation funnel, ${current.month} ${currentYear}`}
        value={percentFormat.format(
          currentMonth.newCustomers / Math.max(current.signups, 1)
        )}
      >
        <ActivationFunnel month={currentMonth} />
      </DashboardPanel>
    </DashboardFrame>
  );
}
