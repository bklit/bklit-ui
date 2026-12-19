"use client";

import {
  AreaSparkline,
  Background,
  Bar,
  BarChart,
  BarLollipop,
  BarXAxis,
  ChartTooltip,
  LineSparkline,
  PatternPreset,
  useSparklineHover,
} from "@bklitui/ui/charts";
import { type ReactNode, useId } from "react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { Card, CardPanel } from "@/components/ui/card";

function Comparison({
  before,
  after,
}: {
  before: ReactNode;
  after: ReactNode;
}) {
  return (
    <div className="grid @lg:grid-cols-2 @lg:divide-x divide-y @lg:divide-y-0">
      <div className="flex min-w-0 flex-col gap-4 p-4">
        <span className="font-medium text-muted-foreground text-xs">
          Before
        </span>
        {before}
      </div>
      <div className="flex min-w-0 flex-col gap-4 p-4">
        <span className="font-medium text-xs">After</span>
        {after}
      </div>
    </div>
  );
}

const sales = [32, 40, 37, 49, 52, 41, 45, 57, 53, 60, 71, 66, 70, 78].map(
  (value, index) => ({ day: `Apr ${index + 1}`, revenue: value * 100 })
);

function Revenue({ trend }: { trend?: "area" | "line" }) {
  const hover = useSparklineHover<(typeof sales)[number]>();
  const shown = hover.datum ?? sales.at(-1);
  const Sparkline = trend === "area" ? AreaSparkline : LineSparkline;
  return (
    <Card className="my-auto w-full max-w-72 self-center">
      <CardPanel className="p-4 tabular-nums">
        <div className="flex justify-between text-muted-foreground text-xs">
          Revenue <span>{shown?.day}</span>
        </div>
        <div className="font-medium text-2xl">
          ${shown?.revenue.toLocaleString("en-US")}
        </div>
        {trend && (
          <Sparkline
            color="var(--chart-1)"
            data={sales}
            dataKey="revenue"
            height={64}
            {...hover.sparklineProps}
          />
        )}
      </CardPanel>
    </Card>
  );
}

export function BuildExample() {
  return <Comparison after={<Revenue trend="area" />} before={<Revenue />} />;
}

function BeforeRevenue() {
  return (
    <Card className="my-auto w-full max-w-72 self-center">
      <CardPanel className="p-4 tabular-nums">
        <div className="flex justify-between text-muted-foreground text-xs">
          Revenue <span>{sales.at(-1)?.day}</span>
        </div>
        <div className="font-medium text-2xl">
          ${sales.at(-1)?.revenue.toLocaleString("en-US")}
        </div>
        <div className="h-16 w-full">
          <ResponsiveContainer height={64} width="100%">
            <LineChart
              data={sales}
              margin={{ top: 4, right: 4, bottom: -16, left: 4 }}
            >
              <Line
                dataKey="revenue"
                dot={false}
                stroke="var(--chart-1)"
                strokeWidth={1.5}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardPanel>
    </Card>
  );
}

export function MigrateExample() {
  return (
    <Comparison after={<Revenue trend="line" />} before={<BeforeRevenue />} />
  );
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const orders = [32, 61, 42, 72, 54, 86].map((value, i) => ({
  name: months[i],
  orders: value,
}));

function Orders({ style }: { style: "plain" | "hatched" | "lollipop" }) {
  const id = useId();
  const hatched = style === "hatched";
  return (
    <BarChart
      className="h-48"
      data={orders}
      margin={{ top: 12, right: 4, bottom: 32, left: 4 }}
    >
      {hatched && <Background />}
      {hatched && (
        <PatternPreset
          color="var(--background)"
          id={id}
          opacity={0.5}
          preset="diagonal-up"
        />
      )}
      {style === "lollipop" ? (
        <BarLollipop dataKey="orders" />
      ) : (
        <Bar
          dataKey="orders"
          fill="var(--chart-1)"
          lineCap={hatched ? "round" : "butt"}
          pattern={hatched ? `url(#${id})` : undefined}
        />
      )}
      <BarXAxis />
      <ChartTooltip
        showCrosshair={false}
        showDatePill={false}
        showDots={false}
      />
    </BarChart>
  );
}

export function BarExample({ variant }: { variant: "hatched" | "lollipop" }) {
  return (
    <Comparison
      after={<Orders style={variant} />}
      before={<Orders style="plain" />}
    />
  );
}
