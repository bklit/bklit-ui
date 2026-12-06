"use client";

import { Icon, type IconName } from "@bklitui/icons";
import Link from "next/link";
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Component docs pages with a `@bklitui/native` counterpart. Keep in sync with
 * `packages/native/src/charts/index.ts`.
 */
const NATIVE_COMPONENTS = new Set([
  "area-chart",
  "bar-chart",
  "candlestick-chart",
  "composed-chart",
  "gauge-chart",
  "heatmap-chart",
  "line-chart",
  "live-line-chart",
  "profit-loss-line",
  "radar-chart",
  "radial-chart",
  "ring-chart",
  "scatter-chart",
]);

interface Platform {
  icon: IconName;
  label: string;
  href?: string;
}

const REACT: Platform = { icon: "IconReact", label: "React" };
const REACT_NATIVE: Platform = {
  icon: "IconPhoneDynamicIsland",
  label: "React Native (beta)",
  href: "/docs/react-native",
};

const ICON_CLASS =
  "inline-flex size-8 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:text-foreground";

/**
 * Platform icons beside "Copy Markdown" on component pages: React always,
 * React Native when the chart ships in `@bklitui/native`.
 */
export function PlatformBadges({ slugs }: { slugs: string[] }) {
  const [section, name] = slugs;
  if (section !== "components" || !name) {
    return null;
  }
  const platforms = NATIVE_COMPONENTS.has(name)
    ? [REACT, REACT_NATIVE]
    : [REACT];

  return (
    <TooltipProvider delay={0}>
      <ul aria-label="Available on" className="m-0 flex list-none gap-1.5 p-0">
        {platforms.map((p) => (
          <li key={p.label}>
            <Tooltip>
              <TooltipTrigger
                render={
                  p.href ? (
                    <Link
                      aria-label={`Available on ${p.label}`}
                      className={ICON_CLASS}
                      href={p.href}
                    />
                  ) : (
                    <span
                      aria-label={`Available on ${p.label}`}
                      className={ICON_CLASS}
                      role="img"
                    />
                  )
                }
              >
                <Icon name={p.icon} size={16} />
              </TooltipTrigger>
              <TooltipPopup>{p.label}</TooltipPopup>
            </Tooltip>
          </li>
        ))}
      </ul>
    </TooltipProvider>
  );
}
