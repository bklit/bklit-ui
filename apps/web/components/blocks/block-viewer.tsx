"use client";

import { Icon } from "@bklitui/icons";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { CODE_PANEL_HEADER_CLASS } from "@/components/blocks/block-code-panel-header";
import { BlockFileTree } from "@/components/blocks/block-file-tree";
import { CopyButton } from "@/components/copy-button";
import { V0Icon } from "@/components/icons/v0";
import { Button } from "@/components/ui/button";
import { Frame, FramePanel } from "@/components/ui/frame";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getAnalyticsUrl, trackEvent } from "@/lib/analytics/track-client";
import {
  blockOpenInV0Href,
  blockShadcnAddCommand,
} from "@/lib/blocks/block-links";
import { getDefaultSelectedFile } from "@/lib/blocks/build-file-tree";
import type { BlockDefinition } from "@/lib/blocks/types";
import { cn } from "@/lib/utils";

const BlockCodeBlock = dynamic(
  () =>
    import("@/components/blocks/block-code-block").then(
      (mod) => mod.BlockCodeBlock
    ),
  {
    ssr: false,
    loading: () => (
      <div className="overflow-hidden rounded-lg border bg-muted/30 p-4 font-mono text-muted-foreground text-sm">
        Loading…
      </div>
    ),
  }
);

type BlockView = "preview" | "code";
type BlockViewport = "desktop" | "mobile";

const DEFAULT_PREVIEW_HEIGHT = 720;
const DEFAULT_MOBILE_WIDTH = 390;

function DeviceToggle({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex" />}>
        <Button
          aria-label={label}
          aria-pressed={active}
          className={cn("size-8", active && "bg-muted text-foreground")}
          onClick={onClick}
          size="icon"
          type="button"
          variant="ghost"
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  );
}

export function BlockViewer({
  name,
  description,
  registryName,
  files,
  preview,
  previewLayout = "center",
  previewHeight = DEFAULT_PREVIEW_HEIGHT,
  mobilePreviewWidth = DEFAULT_MOBILE_WIDTH,
  embedded = false,
}: BlockDefinition & { embedded?: boolean }) {
  const [view, setView] = useState<BlockView>("preview");
  const [viewport, setViewport] = useState<BlockViewport>("desktop");
  const [previewKey, setPreviewKey] = useState(0);
  const defaultFile = useMemo(() => getDefaultSelectedFile(files), [files]);
  const [selectedPath, setSelectedPath] = useState(
    () => defaultFile?.path ?? files[0]?.path ?? ""
  );

  const selectedFile =
    files.find((file) => file.path === selectedPath) ?? defaultFile ?? files[0];
  const installCommand = blockShadcnAddCommand(registryName);
  const fillsCanvas = previewLayout === "fill";

  return (
    <TooltipProvider>
      <Frame className={cn("min-w-0", embedded && "w-full")}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <Tabs
            className="shrink-0"
            onValueChange={(value) => setView(value as BlockView)}
            value={view}
          >
            <TabsList>
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="code">Code</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            {view === "preview" ? (
              <div className="hidden items-center gap-0.5 rounded-lg border bg-background p-0.5 shadow-xs/5 md:flex">
                <DeviceToggle
                  active={viewport === "desktop"}
                  label="Desktop"
                  onClick={() => setViewport("desktop")}
                >
                  <Icon className="size-4" name="IconImac" />
                </DeviceToggle>
                <DeviceToggle
                  active={viewport === "mobile"}
                  label="Mobile"
                  onClick={() => setViewport("mobile")}
                >
                  <Icon className="size-4" name="IconPhone" />
                </DeviceToggle>
              </div>
            ) : null}

            <Tooltip>
              <TooltipTrigger render={<span className="inline-flex" />}>
                <Button
                  aria-label="Restart animation"
                  className="size-8"
                  onClick={() => setPreviewKey((key) => key + 1)}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <Icon className="size-4" name="IconArrowRotateClockwise" />
                </Button>
              </TooltipTrigger>
              <TooltipPopup>Restart animation</TooltipPopup>
            </Tooltip>

            <Button
              className="gap-1.5 px-3 text-xs"
              render={
                // biome-ignore lint/a11y/useAnchorContent: Base UI merges Button children into this anchor
                <a
                  aria-label="Open in v0"
                  href={blockOpenInV0Href(registryName)}
                  onClick={() => {
                    trackEvent("blocks_open_v0", {
                      name,
                      description,
                      registry_name: registryName,
                      install_command: installCommand,
                      preview_height: previewHeight,
                      mobile_preview_width: mobilePreviewWidth,
                      url: getAnalyticsUrl(),
                    });
                  }}
                  rel="noreferrer"
                  target="_blank"
                />
              }
              size="sm"
              variant="default"
            >
              Open in <V0Icon className="size-4" />
            </Button>
          </div>
        </div>

        <FramePanel className="overflow-hidden p-0">
          {view === "preview" ? (
            <div
              className={cn(
                "studio-preview-canvas flex justify-center rounded-[calc(var(--radius-xl)-1px)]",
                fillsCanvas
                  ? "items-start p-2 sm:p-4 lg:p-6"
                  : "items-center overflow-auto px-6 py-[90px]"
              )}
              style={fillsCanvas ? undefined : { height: previewHeight }}
            >
              <div
                className={cn(
                  "flex w-full min-w-0 items-center justify-center transition-[max-width] duration-300 ease-out",
                  viewport === "mobile" && "mx-auto"
                )}
                key={previewKey}
                style={{
                  maxWidth:
                    viewport === "mobile" ? mobilePreviewWidth : undefined,
                }}
              >
                {preview}
              </div>
            </div>
          ) : (
            <div
              className="grid min-h-0 grid-cols-1 overflow-hidden lg:grid-cols-[240px_minmax(0,1fr)]"
              style={{ height: previewHeight }}
            >
              <BlockFileTree
                files={files}
                onSelect={setSelectedPath}
                selectedPath={selectedPath}
              />

              <div className="flex h-full min-h-0 min-w-0 flex-col">
                {selectedFile ? (
                  <>
                    <div
                      className={cn(
                        CODE_PANEL_HEADER_CLASS,
                        "justify-between gap-3"
                      )}
                    >
                      <p className="truncate font-mono text-muted-foreground text-xs">
                        {selectedFile.path}
                      </p>
                      <CopyButton
                        aria-label="Copy file"
                        text={selectedFile.content}
                      />
                    </div>

                    <div className="min-h-0 flex-1 overflow-auto">
                      <BlockCodeBlock
                        code={selectedFile.content}
                        lang={selectedFile.language ?? "tsx"}
                      />
                    </div>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-muted-foreground text-sm">
                    No files available.
                  </div>
                )}
              </div>
            </div>
          )}
        </FramePanel>
      </Frame>
    </TooltipProvider>
  );
}
