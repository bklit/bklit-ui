"use client";

import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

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

export function PlatformBadges({ slugs }: { slugs: string[] }) {
  const [section, name] = slugs;
  if (section !== "components" || !name) {
    return null;
  }

  return (
    <ul aria-label="Available on" className="m-0 flex list-none gap-1.5 p-0">
      <li className="flex items-center text-muted-foreground">
        <Icon ariaHidden={false} name="IconReact" size={18} />
      </li>
      {NATIVE_COMPONENTS.has(name) && (
        <li className="flex">
          <Badge
            aria-label="React Native (beta)"
            render={<Link href="/docs/react-native" />}
            title="React Native (beta)"
            variant="secondary"
          >
            <Icon name="IconPhoneDynamicIsland" />
            Native β
          </Badge>
        </li>
      )}
    </ul>
  );
}
