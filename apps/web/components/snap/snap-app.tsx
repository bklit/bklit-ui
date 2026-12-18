"use client";

import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { BklitLogo } from "@/components/icons/bklit";
import {
  SnapCalloutEditor,
  type SnapCalloutTarget,
} from "@/components/snap/snap-callouts";
import {
  SnapCanvas,
  type SnapCanvasCopy,
  snapEffectivePadding,
} from "@/components/snap/snap-canvas";
import { formatSnapValue } from "@/components/snap/snap-chart";
import { SnapDataPanel } from "@/components/snap/snap-data-panel";
import {
  SNAP_DRAWER_BOTTOM_VH,
  SNAP_DRAWER_RESERVE,
  SnapDrawer,
} from "@/components/snap/snap-drawer";
import { SnapEditorDrawer } from "@/components/snap/snap-editor-drawer";
import { SnapMenuBar, type SnapPanel } from "@/components/snap/snap-menu-bar";
import { SnapShortcutHints } from "@/components/snap/snap-shortcut-hints";
import { SnapStageGuides } from "@/components/snap/snap-stage-guides";
import { SNAP_NAME } from "@/lib/snap/brand";
import { parseSnapData, type SnapDataset } from "@/lib/snap/dataset";
import {
  copySnapPng,
  downloadSnapPng,
  downloadSnapSvg,
  snapFilename,
} from "@/lib/snap/export";
import { getSnapTheme } from "@/lib/snap/themes";
import {
  parseSnapCallouts,
  SNAP_FORMATS,
  SNAP_LONG_URL_CHARS,
  serializeSnapCallouts,
  snapSettingsPose,
  snapShareUrl,
  useSnapDataset,
  useSnapSettings,
} from "@/lib/snap/url-state";
import { cn } from "@/lib/utils";

/** Chart entrance length: exports wait for it so the PNG isn't mid-draw. */
const ENTRANCE_SETTLE_MS = 1600;
/** From this width the drawers sit on the right; below, a bottom sheet. */
const SIDE_DRAWER_MIN_WIDTH = 768;

/** Stage insets: room for the header and floating bar, tighter on phones. */
function stageInsets(viewportWidth: number) {
  const narrow = viewportWidth < 640;
  return {
    x: narrow ? 12 : 48,
    top: narrow ? 56 : 72,
    bottom: narrow ? 128 : 112,
  };
}
const MAX_FIT_SCALE = 1.35;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select, [role='slider']") !== null)
  );
}

const PANEL_KEYS: Record<string, SnapPanel> = { e: "editor", d: "data" };

/** E / D toggle the Editor / Data drawers (bare keys, outside fields). */
function panelShortcut(event: KeyboardEvent): SnapPanel | null {
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    event.repeat ||
    isTypingTarget(event.target)
  ) {
    return null;
  }
  return PANEL_KEYS[event.key.toLowerCase()] ?? null;
}

const CALLOUT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "Sep 14, 2026 · Pull requests 177" for the callout editor. */
function calloutHeading(dataset: SnapDataset, target: SnapCalloutTarget) {
  const row = dataset.rows[target.index];
  const x = row?.[0];
  const when =
    dataset.xType === "date" && typeof x === "string"
      ? CALLOUT_DATE.format(new Date(`${x}T00:00:00`))
      : String(x ?? "");
  const value = row?.[target.series + 1];
  const name = dataset.series[target.series] ?? "";
  return [
    when,
    `${name} ${typeof value === "number" ? formatSnapValue(value, dataset) : ""}`.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
}

function useViewportSize() {
  const [size, setSize] = useState({ width: 1280, height: 800 });
  useEffect(() => {
    const update = () =>
      setSize({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : undefined;
}

function datasetSummary(dataset: SnapDataset) {
  const rows = dataset.rows.length;
  const series = dataset.series.length;
  return `${series} series · ${rows} row${rows === 1 ? "" : "s"}`;
}

/**
 * Loading → success / error toast for an export. One id per action, so
 * mashing ⌘S updates the toast instead of stacking new ones.
 */
function toastAction(
  id: string,
  work: () => Promise<void>,
  copy: {
    loading: string;
    success: string;
    description?: string;
    error: string;
  }
) {
  toast.promise(work, {
    id,
    loading: copy.loading,
    success: { message: copy.success, description: copy.description },
    error: (error: unknown) => {
      console.error(error);
      return { message: copy.error, description: errorMessage(error) };
    },
  });
}

export function SnapApp() {
  const [settings, setSettings] = useSnapSettings();
  const { dataset, setDataset } = useSnapDataset();
  const [panel, setPanel] = useState<SnapPanel | null>(null);
  /** A view slider / the focus dot is being dragged: no card transition. */
  const [liveView, setLiveView] = useState(false);
  const [calloutEditor, setCalloutEditor] = useState<{
    target: SnapCalloutTarget;
    at: { x: number; y: number };
  } | null>(null);
  const [seedKey, setSeedKey] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [hashLength, setHashLength] = useState(0);
  const canvasRef = useRef<HTMLDivElement>(null);
  const mountedAt = useRef(0);
  const reducedMotion = useReducedMotion() === true;
  const viewport = useViewportSize();

  const theme = getSnapTheme(settings.theme);
  const callouts = useMemo(
    () => parseSnapCallouts(settings.callouts),
    [settings.callouts]
  );
  const format = SNAP_FORMATS[settings.format];
  const size = useMemo(
    () => ({ width: format.width, height: format.height }),
    [format]
  );

  const pose = snapSettingsPose(settings);
  const pad = snapEffectivePadding(settings.pad, size.width, size.height);
  const cardAspect = (size.width - pad * 2) / (size.height - pad * 2);

  const insets = stageInsets(viewport.width);
  const drawerSide =
    viewport.width >= SIDE_DRAWER_MIN_WIDTH ? "right" : "bottom";
  // The open drawer takes its side of the stage, so the whole card stays in
  // view and previews every edit.
  const reserveRight =
    panel && drawerSide === "right" ? SNAP_DRAWER_RESERVE : 0;
  const reserveBottom =
    panel && drawerSide === "bottom"
      ? Math.round(viewport.height * SNAP_DRAWER_BOTTOM_VH) + 12
      : 0;
  const stageBottom = reserveBottom || insets.bottom;
  const availWidth = viewport.width - insets.x * 2 - reserveRight;
  const availHeight = viewport.height - insets.top - stageBottom;
  const scale = Math.max(
    0.2,
    Math.min(MAX_FIT_SCALE, availWidth / size.width, availHeight / size.height)
  );

  // Remount (replay the entrance) on chart type / format / replay; data and
  // theme changes animate in place.
  const chartKey = `${settings.chart}:${settings.format}:${settings.stacked}:${replayKey}`;
  useEffect(() => {
    mountedAt.current = performance.now();
  }, [chartKey]);

  useEffect(() => {
    setHashLength(window.location.href.length);
  }, [dataset, settings]);

  const replaceDataset = useCallback(
    (next: SnapDataset) => {
      setDataset(next);
      setSeedKey((key) => key + 1);
    },
    [setDataset]
  );

  const settle = useCallback(async () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    const left = reducedMotion
      ? 0
      : ENTRANCE_SETTLE_MS - (performance.now() - mountedAt.current);
    if (left > 0) {
      await wait(left);
    }
  }, [reducedMotion]);

  const copyImage = useCallback(() => {
    const el = canvasRef.current;
    if (!el) {
      return;
    }
    toastAction(
      "snap-copy-image",
      async () => {
        await settle();
        await copySnapPng(el, size);
      },
      {
        loading: "Copying image…",
        success: "Image copied",
        description: "Paste it into a post, doc or chat.",
        error: "Couldn't copy the image",
      }
    );
  }, [settle, size]);

  const downloadImage = useCallback(
    (ext: "png" | "svg") => {
      const el = canvasRef.current;
      if (!el) {
        return;
      }
      const filename = snapFilename(settings.title, ext);
      const label = ext.toUpperCase();
      toastAction(
        `snap-download-${ext}`,
        async () => {
          await settle();
          await (ext === "png" ? downloadSnapPng : downloadSnapSvg)(
            el,
            size,
            filename
          );
        },
        {
          loading: `Rendering ${label}…`,
          success: `${label} saved`,
          description: filename,
          error: `Couldn't save the ${label}`,
        }
      );
    },
    [settle, size, settings.title]
  );
  const downloadPng = useCallback(() => downloadImage("png"), [downloadImage]);

  const copyLink = useCallback(async () => {
    if (!dataset) {
      return;
    }
    const url = snapShareUrl(settings, dataset);
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied", {
        id: "snap-copy-link",
        description:
          url.length > SNAP_LONG_URL_CHARS
            ? "It's long (the data rides along); some apps may cut it."
            : "The chart and its data live in the link.",
      });
    } catch (error) {
      console.error(error);
      toast.error("Couldn't copy the link", {
        id: "snap-copy-link",
        description: errorMessage(error),
      });
    }
  }, [dataset, settings]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const next = panelShortcut(event);
      if (next) {
        event.preventDefault();
        setPanel((open) => (open === next ? null : next));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // ⌘C copies the image (unless text is selected or a field is focused),
  // ⌘S downloads the PNG, and pasting data anywhere loads it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod || event.altKey || isTypingTarget(event.target)) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "c" && !event.shiftKey) {
        // Real text selected outside the card: let the browser copy it.
        // A stray selection inside the card (dragging over the chart) is not
        // a reason to skip the image.
        const selection = window.getSelection();
        const anchor = selection?.anchorNode ?? null;
        if (selection?.toString() && !canvasRef.current?.contains(anchor)) {
          return;
        }
        event.preventDefault();
        copyImage();
      } else if (key === "s") {
        event.preventDefault();
        downloadPng();
      }
    };
    const onPaste = (event: ClipboardEvent) => {
      if (isTypingTarget(event.target)) {
        return;
      }
      const text = event.clipboardData?.getData("text/plain") ?? "";
      if (!text.trim()) {
        return;
      }
      event.preventDefault();
      const parsed = parseSnapData(text);
      if (parsed.ok) {
        replaceDataset(parsed.dataset);
        toast.success("Data pasted", {
          id: "snap-paste",
          description: datasetSummary(parsed.dataset),
        });
      } else {
        toast.error("Couldn't read that data", {
          id: "snap-paste",
          description: parsed.message,
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("paste", onPaste);
    };
  }, [copyImage, downloadPng, replaceDataset]);

  const copy: SnapCanvasCopy = {
    title: settings.title,
    sub: settings.sub,
    note: settings.note,
  };

  return (
    <div className="dark fixed inset-0 overflow-hidden bg-[#0a0a0a] text-foreground">
      <header
        className="absolute inset-x-0 top-0 z-20 flex h-14 items-center justify-between px-5"
        style={{ paddingRight: 20 + reserveRight }}
      >
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm"
        >
          <Link
            className="flex items-center gap-2 font-medium transition-opacity hover:opacity-80"
            href="/"
          >
            <BklitLogo className="min-h-0 min-w-0" size={18} />
            Bklit
          </Link>
          <span aria-hidden className="text-muted-foreground/50">
            /
          </span>
          <span aria-current="page" className="text-muted-foreground">
            {SNAP_NAME}
          </span>
        </nav>
        <SnapShortcutHints className="hidden md:flex" />
      </header>

      <main
        className="absolute inset-0 flex items-center justify-center transition-[padding] duration-200 ease-out"
        style={{
          paddingTop: insets.top,
          paddingBottom: stageBottom,
          paddingRight: reserveRight,
        }}
      >
        <div
          className={cn(
            "relative shrink-0",
            // Checkerboard shows through when the background is off.
            !settings.bg &&
              "bg-[conic-gradient(#1c1c1c_25%,#141414_0_50%,#1c1c1c_0_75%,#141414_0)] bg-[length:16px_16px]"
          )}
          style={{ width: size.width * scale, height: size.height * scale }}
        >
          <SnapStageGuides />
          {dataset ? (
            <SnapCanvas
              background={settings.bg}
              callouts={callouts}
              canvasRef={canvasRef}
              chartKey={chartKey}
              copy={copy}
              dataset={dataset}
              height={size.height}
              liveView={liveView}
              onCalloutRequest={(target, at) =>
                setCalloutEditor({ target, at })
              }
              onCopyChange={(patch) => setSettings(patch)}
              options={{
                grid: settings.grid,
                axis: settings.axis,
                stacked: settings.stacked,
              }}
              padding={settings.pad}
              pose={pose}
              scale={scale}
              showLegend={settings.legend}
              showLogo={settings.logo}
              showMark={settings.mark}
              showStat={settings.stat}
              theme={theme}
              type={settings.chart}
              view={settings.view}
              width={size.width}
            />
          ) : null}
        </div>
      </main>

      <div
        className="absolute inset-x-3 bottom-4 z-20 flex justify-center transition-[padding] duration-200 ease-out sm:bottom-6"
        style={{ paddingRight: reserveRight }}
      >
        <SnapMenuBar
          longLink={hashLength > SNAP_LONG_URL_CHARS}
          onCopyImage={copyImage}
          onCopyLink={copyLink}
          onDownloadPng={downloadPng}
          onDownloadSvg={() => downloadImage("svg")}
          onPanelChange={setPanel}
          panel={panel}
          setSettings={setSettings}
          settings={settings}
        />
      </div>

      {calloutEditor && dataset ? (
        <SnapCalloutEditor
          at={calloutEditor.at}
          editing={calloutEditor.target.existing !== undefined}
          heading={calloutHeading(dataset, calloutEditor.target)}
          initialText={
            calloutEditor.target.existing === undefined
              ? ""
              : (callouts[calloutEditor.target.existing]?.t ?? "")
          }
          key={`${calloutEditor.target.index}-${calloutEditor.target.series}`}
          onClose={() => setCalloutEditor(null)}
          onRemove={() => {
            const { existing } = calloutEditor.target;
            setSettings({
              callouts: serializeSnapCallouts(
                callouts.filter((_, i) => i !== existing)
              ),
            });
            setCalloutEditor(null);
          }}
          onSave={(text) => {
            const { target } = calloutEditor;
            const x = dataset.rows[target.index]?.[0];
            if (x === undefined || x === null) {
              return;
            }
            const next = { x, s: target.series, t: text };
            setSettings({
              callouts: serializeSnapCallouts(
                target.existing === undefined
                  ? [...callouts, next]
                  : callouts.map((c, i) => (i === target.existing ? next : c))
              ),
            });
            setCalloutEditor(null);
          }}
        />
      ) : null}

      <SnapEditorDrawer
        cardAspect={cardAspect}
        dataset={dataset}
        onLiveChange={setLiveView}
        onOpenChange={(open) => setPanel(open ? "editor" : null)}
        onReplay={() => setReplayKey((key) => key + 1)}
        open={panel === "editor"}
        pose={pose}
        seriesCount={dataset?.series.length ?? 0}
        setSettings={setSettings}
        settings={settings}
        side={drawerSide}
        theme={theme}
      />

      <SnapDrawer
        description="Paste from a sheet, a CSV, or JSON rows."
        fill
        onOpenChange={(open) => setPanel(open ? "data" : null)}
        open={panel === "data"}
        side={drawerSide}
        title="Data"
      >
        {dataset ? (
          <SnapDataPanel
            dataset={dataset}
            onDatasetChange={setDataset}
            onGithubImport={({ dataset: next, title, sub, note }) => {
              replaceDataset(next);
              setSettings({ title, sub, note });
              toast.success("Imported from GitHub", {
                id: "snap-github",
                description: datasetSummary(next),
              });
            }}
            seedKey={seedKey}
          />
        ) : null}
      </SnapDrawer>
    </div>
  );
}
