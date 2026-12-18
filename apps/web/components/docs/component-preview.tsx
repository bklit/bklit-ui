import type { ReactNode } from "react";
import { isStudioChartSlug } from "@/components/charts/chart-slugs";
import { CopyPreviewPrompt } from "@/components/docs/copy-preview-prompt";
import { CustomizeProvider } from "@/components/docs/customize/customize-context";
import { DocsChartPreviewShell } from "@/components/docs/docs-chart-preview-shell";
import { OpenInStudioButton } from "@/components/docs/open-in-studio-button";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/ui/frame";
import { cn } from "@/lib/utils";

/**
 * Primary docs preview with prompt and Studio actions.
 * Kept as a Server Component so heavy chart MDX pages do not pull this into the client bundle.
 */
export function ComponentPreview({
  children,
  className,
  registryName,
  flush,
  controls,
}: {
  children: ReactNode;
  className?: string;
  /** Registry item name for the primary preview actions. */
  registryName?: string;
  /** Edge to edge, no panel padding (charts that draw their own header). */
  flush?: boolean;
  /**
   * "Customize" panel under the preview (a `CustomizePanel`). The preview
   * and the panel share values through `useCustomize`.
   */
  controls?: ReactNode;
}) {
  // coss-style Frame: muted shell, optional header strip, chart on a white panel.
  const frame = (
    <Frame className={cn("not-prose my-6", className)}>
      {registryName ? (
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-1 py-1.5 ps-3 pe-1.5 sm:ps-4">
          <FrameTitle className="font-medium text-foreground">
            Preview
          </FrameTitle>
          <div className="ms-auto flex items-center gap-1">
            {isStudioChartSlug(registryName) ? (
              <OpenInStudioButton slug={registryName} />
            ) : null}
            <CopyPreviewPrompt name={registryName} />
          </div>
        </FrameHeader>
      ) : null}
      <FramePanel
        className={cn(
          "flex min-h-[200px] w-full shrink-0 items-center justify-center",
          flush ? "overflow-hidden p-0" : "p-6 sm:p-8"
        )}
      >
        <DocsChartPreviewShell>
          <div className="flex w-full items-center justify-center">
            {children}
          </div>
        </DocsChartPreviewShell>
      </FramePanel>
      {controls ? (
        <FramePanel className="p-4 sm:p-5">{controls}</FramePanel>
      ) : null}
    </Frame>
  );

  return controls ? <CustomizeProvider>{frame}</CustomizeProvider> : frame;
}
