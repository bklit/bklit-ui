"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { HorizontalScrollArea } from "@/components/horizontal-scroll-area";
import { NavBadge } from "@/components/nav-badge";
import { getNavBadge } from "@/lib/nav-badges";
import { cn } from "@/lib/utils";

const chartTypes = [
  { label: "Area Chart", slug: "area-chart" },
  { label: "Bar Chart", slug: "bar-chart" },
  { label: "Box Plot Chart", slug: "box-plot-chart" },
  { label: "Candlestick Chart", slug: "candlestick-chart" },
  { label: "Choropleth Chart", slug: "choropleth-chart" },
  { label: "Composed Chart", slug: "composed-chart" },
  { label: "Funnel Chart", slug: "funnel-chart" },
  { label: "Gantt Chart", slug: "gantt-chart" },
  { label: "Gauge", slug: "gauge-chart" },
  { label: "Globe Chart", slug: "globe-chart" },
  { label: "Heatmap Chart", slug: "heatmap-chart" },
  { label: "Line Chart", slug: "line-chart" },
  { label: "Live Line Chart", slug: "live-line-chart" },
  { label: "Pie Chart", slug: "pie-chart" },
  { label: "Profit/Loss Line", slug: "profit-loss-line" },
  { label: "Radar Chart", slug: "radar-chart" },
  { label: "Radial Chart", slug: "radial-chart" },
  { label: "Ring Chart", slug: "ring-chart" },
  { label: "Scatter Chart", slug: "scatter-chart" },
  { label: "Sankey Chart", slug: "sankey-chart" },
  { label: "Sparkline", slug: "sparkline" },
  { label: "Sunburst Chart", slug: "sunburst-chart" },
  { label: "Treemap Chart", slug: "treemap-chart" },
  { label: "Violin Chart", slug: "violin-chart" },
  { label: "Waterfall Chart", slug: "waterfall-chart" },
] as const;

export function ChartNav() {
  const pathname = usePathname();
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLAnchorElement>(null);
  const placedRef = useRef(false);

  // Centre the active tab: at once on load, then gliding between charts.
  useEffect(() => {
    const strip = scrollRef.current;
    const tab = activeRef.current;
    if (!(strip && tab)) {
      return;
    }
    const stripBox = strip.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    strip.scrollTo({
      behavior: placedRef.current && !reduced ? "smooth" : "instant",
      left:
        strip.scrollLeft +
        tabBox.left +
        tabBox.width / 2 -
        (stripBox.left + stripBox.width / 2),
    });
    placedRef.current = true;
  }, [pathname]);

  return (
    <HorizontalScrollArea
      scrollClassName="snap-x snap-mandatory scroll-px-4"
      scrollRef={scrollRef}
    >
      <nav
        aria-label="Chart types"
        className="flex w-max min-w-full gap-1 rounded-xl bg-muted/72 p-1"
      >
        {chartTypes.map((chart) => {
          const href = `/charts/${chart.slug}`;
          const isActive = pathname === href;

          return (
            <Link
              className={cn(
                "flex shrink-0 snap-center items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium text-sm transition-colors",
                isActive
                  ? "border-border bg-background text-foreground shadow-xs/5 dark:bg-input/32"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
              href={href}
              key={chart.slug}
              ref={isActive ? activeRef : undefined}
            >
              {chart.label}
              <NavBadge kind={getNavBadge(href)} />
            </Link>
          );
        })}
      </nav>
    </HorizontalScrollArea>
  );
}
