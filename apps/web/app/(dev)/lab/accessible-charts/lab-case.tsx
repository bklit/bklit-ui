"use client";

import type {
  ChartAccessibility,
  ChartAccessibilityOptions,
} from "@bklitui/ui/charts";
import type { ComponentType, ReactNode } from "react";

export interface CaseProps {
  isOff: boolean;
}

export interface LabCase {
  id: string;
  title: string;
  note: string;
  Chart: ComponentType<CaseProps>;
}

/** The chart with its text, or with the text switched off. */
export function Versions<C extends object>({
  isOff,
  Chart,
  chart,
  text,
  children,
}: CaseProps & {
  Chart: ComponentType<
    C & { accessibility?: ChartAccessibility; children: ReactNode }
  >;
  chart: C;
  text: ChartAccessibilityOptions;
  children?: ReactNode;
}) {
  return (
    <Chart
      {...chart}
      accessibility={isOff ? false : { table: "toggle", ...text }}
    >
      {children}
    </Chart>
  );
}

const dollars = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});
export const formatDollars = (value: number) => dollars.format(value);
export const formatMs = (value: number) => `${Math.round(value)} ms`;

export const MARGIN = { top: 16, right: 16, bottom: 36, left: 16 };
export const VALUE_MARGIN = { top: 16, right: 8, bottom: 40, left: 56 };
