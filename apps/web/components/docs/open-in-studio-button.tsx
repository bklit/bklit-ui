"use client";

import { Icon } from "@bklitui/icons";
import { type ChartSlug, studioChartHref } from "@bklitui/studio";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getAnalyticsUrl, trackEvent } from "@/lib/analytics/track-client";

export function OpenInStudioButton({
  slug,
  href,
}: {
  slug: ChartSlug;
  /** Overrides the default Studio URL for this chart slug. */
  href?: string;
}) {
  const studioUrl = href ?? studioChartHref(slug);

  const handleClick = () => {
    trackEvent("docs_open_studio", {
      chart: slug,
      url: getAnalyticsUrl(),
      studio_url: studioUrl,
    });
  };

  return (
    <Button
      render={
        <Link
          href={studioUrl}
          onClick={handleClick}
          rel="noopener"
          target="_blank"
        />
      }
      size="compact"
      variant="ghost"
    >
      Studio
      <Icon
        className="text-muted-foreground"
        data-icon="inline-end"
        name="IconArrowUpRight"
      />
    </Button>
  );
}
