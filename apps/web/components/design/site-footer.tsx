"use client";

import Link from "fumadocs-core/link";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { VercelOss } from "@/components/brands/vercel-oss";
import { FooterNavLink } from "@/components/design/footer-nav-link";
import {
  SiteDivider,
  SiteEdgeLines,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { BklitLogo } from "@/components/icons/bklit";
import { NavBadge } from "@/components/nav-badge";
import { compareIndex } from "@/lib/compare-index";
import { getNavBadge } from "@/lib/nav-badges";
import { sponsorLink } from "@/lib/sponsors";
import { cn } from "@/lib/utils";

interface FooterLink {
  text: string;
  href: string;
  external?: boolean;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const chartLinks: FooterLink[] = [
  { text: "Area Chart", href: "/docs/components/area-chart" },
  { text: "Bar Chart", href: "/docs/components/bar-chart" },
  { text: "Line Chart", href: "/docs/components/line-chart" },
  { text: "Pie Chart", href: "/docs/components/pie-chart" },
  { text: "Box Plot", href: "/docs/components/box-plot-chart" },
  { text: "Violin Chart", href: "/docs/components/violin-chart" },
  { text: "Candlestick Chart", href: "/docs/components/candlestick-chart" },
  { text: "Composed Chart", href: "/docs/components/composed-chart" },
  { text: "Radar Chart", href: "/docs/components/radar-chart" },
  { text: "Ring Chart", href: "/docs/components/ring-chart" },
  { text: "Scatter Chart", href: "/docs/components/scatter-chart" },
  { text: "Choropleth Chart", href: "/docs/components/choropleth-chart" },
  { text: "Funnel Chart", href: "/docs/components/funnel-chart" },
  { text: "Gantt Chart", href: "/docs/components/gantt-chart" },
  { text: "Globe Chart", href: "/docs/components/globe-chart" },
  { text: "Gauge Chart", href: "/docs/components/gauge-chart" },
  { text: "Heatmap Chart", href: "/docs/components/heatmap-chart" },
  { text: "Live Line Chart", href: "/docs/components/live-line-chart" },
  { text: "Profit/Loss Line", href: "/docs/components/profit-loss-line" },
  { text: "Radial Chart", href: "/docs/components/radial-chart" },
  { text: "Sankey Chart", href: "/docs/components/sankey-chart" },
  { text: "Sparkline", href: "/docs/components/sparkline" },
  { text: "Sunburst Chart", href: "/docs/components/sunburst-chart" },
  { text: "Treemap Chart", href: "/docs/components/treemap-chart" },
  { text: "Waterfall Chart", href: "/docs/components/waterfall-chart" },
];

const compareLinks: FooterLink[] = [
  { text: "All comparisons", href: "/compare" },
  { text: "vs shadcn/ui charts", href: "/compare/shadcn-charts" },
  ...compareIndex.map((library) => ({
    text: `vs ${library.name}`,
    href: `/compare/${library.slug}`,
  })),
];

const footerColumns: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { text: "Docs", href: "/docs" },
      { text: "Components", href: "/docs/components" },
      { text: "Chart Examples", href: "/charts" },
      { text: "Recipes", href: "/recipes" },
      { text: "Blocks", href: "/blocks" },
      { text: "Studio", href: "/studio" },
      { text: "Showcase", href: "/showcase" },
      { text: "Effects", href: "/effects" },
      { text: "Benchmarks", href: "/benchmarks" },
    ],
  },
  {
    title: "React Charts",
    links: chartLinks,
  },
  {
    title: "Compare",
    links: compareLinks,
  },
  {
    title: "Resources",
    links: [
      { text: "Installation", href: "/docs/installation" },
      { text: "React Native Charts", href: "/docs/react-native" },
      { text: "Theming", href: "/docs/theming" },
      { text: "Agent Skills", href: "/skills" },
      { text: "Migrate from Recharts", href: "/docs/migrating-from-recharts" },
      { text: "Migrate from Chart.js", href: "/docs/migrating-from-chartjs" },
      { text: "Migrate from visx", href: "/docs/upgrading-from-visx" },
      { text: "Changelog", href: "/changelog" },
      { text: "RSS Feed", href: "/changelog/rss.xml", external: true },
      { text: "llms.txt", href: "/llms.txt", external: true },
    ],
  },
  {
    title: "Community",
    links: [
      {
        text: "GitHub",
        href: "https://github.com/bklit/bklit-ui",
        external: true,
      },
      {
        text: "Discord",
        href: "https://discord.gg/75s4frfE8X",
        external: true,
      },
      { text: "X / Twitter", href: "https://x.com/uixmat", external: true },
      { text: "Sponsor", href: sponsorLink, external: true },
    ],
  },
];

/**
 * Site-wide footer: rendered by `SiteShell`, so every page except Studio
 * (which has its own app shell) gets the same crawlable link map.
 */
export function SiteFooter() {
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  const logoTheme = mounted && resolvedTheme === "dark" ? "dark" : "light";

  return (
    <footer className="relative w-full">
      <SiteEdgeLines />
      <SiteDivider />
      <div className={cn(siteContainerClassName, "pt-12 pb-10 md:pt-16")}>
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))]">
          <div className="flex flex-col gap-4">
            <Link
              className="inline-flex w-fit items-center gap-2.5 no-underline transition-opacity hover:opacity-80"
              href="/"
            >
              <BklitLogo size={28} theme={logoTheme} />
              <span className="font-bold font-heading text-foreground text-lg">
                Bklit UI
              </span>
            </Link>
            <p className="max-w-xs text-pretty text-muted-foreground text-sm">
              Open-source, animated charts for React and React Native (Expo,
              beta). Copy-paste components for shadcn/ui, built with d3, Motion
              and Tailwind CSS.
            </p>
            <a
              className="inline-flex w-fit max-w-full text-muted-foreground hover:text-foreground"
              href="https://vercel.com/oss"
              rel="noopener noreferrer"
              target="_blank"
            >
              <VercelOss className="h-auto w-44 max-w-full" />
            </a>
          </div>

          {footerColumns.map((column) => (
            <nav
              aria-label={column.title}
              className="flex flex-col gap-4"
              key={column.title}
            >
              <p className="font-medium text-foreground text-sm">
                {column.title}
              </p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {column.links.map((link) => (
                  <li className="flex items-center gap-2" key={link.href}>
                    <FooterNavLink
                      external={link.external}
                      href={link.href}
                      text={link.text}
                    />
                    <NavBadge kind={getNavBadge(link.href)} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <SiteDivider />
      <div
        className={cn(
          siteContainerClassName,
          "flex flex-col items-center justify-between gap-2 py-6 text-muted-foreground text-sm sm:flex-row"
        )}
      >
        <span>Chart components are MIT licensed and free to use.</span>
        <span>
          Built by{" "}
          <Link
            className="font-medium text-foreground underline-offset-4 hover:underline"
            external
            href="https://x.com/uixmat"
          >
            uixmat
          </Link>
        </span>
      </div>
    </footer>
  );
}
