"use client";

import {
  isChartInRegistry,
  openInV0Href,
  registryV0ExampleJsonUrl,
  StudioCodeSheetTrigger,
  type StudioUrlState,
  studioChartDocsHref,
} from "@bklitui/studio";
import Link from "next/link";
import { DocsCodeBlock } from "@/components/docs/docs-code-block";
import { PackageManagerTabs } from "@/components/docs/package-manager-tabs";
import { V0Icon } from "@/components/icons/v0";
import { Button } from "@/components/ui/button";
import { getAnalyticsUrl, trackEvent } from "@/lib/analytics/track-client";

/** Code card sunk below the drawer surface (darker than `--popover` in both themes). */
const sheetCodeCardClass =
  "my-0 rounded-xl border bg-[color-mix(in_srgb,var(--popover),var(--color-black)_3%)] dark:bg-[color-mix(in_srgb,var(--popover),var(--color-black)_32%)]";

const sheetCodeScrollClass = "max-h-80 overflow-auto overscroll-contain py-3";

export function WebStudioCodeSheet({ state }: { state: StudioUrlState }) {
  const registryUrl = isChartInRegistry(state.chart)
    ? registryV0ExampleJsonUrl(state.chart)
    : null;

  return (
    <StudioCodeSheetTrigger
      className="w-full"
      headerActions={
        <>
          <Button
            className="h-8 gap-1 px-3 text-xs"
            render={<Link href={studioChartDocsHref(state.chart)} />}
            variant="outline"
          >
            Documentation
          </Button>
          {registryUrl ? (
            <Button
              className="h-8 gap-1 px-3 text-xs"
              render={
                <a
                  aria-label="Open in v0"
                  href={openInV0Href(registryUrl)}
                  onClick={() =>
                    trackEvent("studio_open_v0", {
                      chart: state.chart,
                      url: getAnalyticsUrl(),
                      registry_json_url: registryUrl,
                    })
                  }
                  rel="noreferrer"
                  target="_blank"
                />
              }
              variant="white"
            >
              Open in <V0Icon className="size-5" />
            </Button>
          ) : null}
        </>
      }
      installSection={
        registryUrl ? (
          <PackageManagerTabs
            className={sheetCodeCardClass}
            name={state.chart}
          />
        ) : (
          <p className="rounded-xl border px-4 py-3 text-muted-foreground text-sm">
            Beta: not on the shadcn CLI yet. The code below is a reference for
            when it ships.
          </p>
        )
      }
      renderDataCode={(data) => (
        <DocsCodeBlock
          className={sheetCodeCardClass}
          code={data ?? "// Example data for this chart is not available yet."}
          lang="tsx"
          viewportClassName={sheetCodeScrollClass}
        />
      )}
      renderUsageCode={(code) => (
        <DocsCodeBlock
          className={sheetCodeCardClass}
          code={code}
          lang="tsx"
          viewportClassName={sheetCodeScrollClass}
        />
      )}
      state={state}
      triggerClassName="font-mono text-xs"
      triggerSize="sm"
    />
  );
}
