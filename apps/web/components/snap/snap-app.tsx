"use client";

import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BklitLogo } from "@/components/icons/bklit";
import {
  SnapCalloutEditor,
  type SnapCalloutTarget,
} from "@/components/snap/snap-callouts";
import { SnapCanvas, type SnapCanvasCopy } from "@/components/snap/snap-canvas";
import { formatSnapValue } from "@/components/snap/snap-chart";
import { SnapDataPanel } from "@/components/snap/snap-data-panel";
import {
  type SnapActionStatus,
  SnapMenuBar,
} from "@/components/snap/snap-menu-bar";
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
  useSnapDataset,
  useSnapSettings,
} from "@/lib/snap/url-state";
import { cn } from "@/lib/utils";

/** Chart entrance length: exports wait for it so the PNG isn't mid-draw. */
const ENTRANCE_SETTLE_MS = 1600;
const STATUS_RESET_MS = 1600;
/** Below this the data panel overlays the stage instead of docking. */
const DOCK_MIN_WIDTH = 960;
const DATA_PANEL_RESERVE = 380 + 24;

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

function useActionStatus() {
  const [status, setStatus] = useState<SnapActionStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    []
  );
  const run = useCallback(async (action: () => Promise<void>) => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    setStatus("busy");
    try {
      await action();
      setStatus("done");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
    timer.current = setTimeout(() => setStatus("idle"), STATUS_RESET_MS);
  }, []);
  return [status, run] as const;
}

export function SnapApp() {
  const [settings, setSettings] = useSnapSettings();
  const { dataset, setDataset } = useSnapDataset();
  const [dataOpen, setDataOpen] = useState(false);
  const [calloutEditor, setCalloutEditor] = useState<{
    target: SnapCalloutTarget;
    at: { x: number; y: number };
  } | null>(null);
  const [seedKey, setSeedKey] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [copyStatus, runCopy] = useActionStatus();
  const [linkStatus, runLink] = useActionStatus();
  const [, runDownload] = useActionStatus();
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

  const insets = stageInsets(viewport.width);
  const docked = dataOpen && viewport.width >= DOCK_MIN_WIDTH;
  const availWidth =
    viewport.width - insets.x * 2 - (docked ? DATA_PANEL_RESERVE : 0);
  const availHeight = viewport.height - insets.top - insets.bottom;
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
    runCopy(async () => {
      await settle();
      await copySnapPng(el, size);
    });
  }, [runCopy, settle, size]);

  const downloadPng = useCallback(() => {
    const el = canvasRef.current;
    if (!el) {
      return;
    }
    const filename = snapFilename(settings.title, "png");
    runDownload(async () => {
      await settle();
      await downloadSnapPng(el, size, filename);
    });
  }, [runDownload, settle, size, settings.title]);

  const downloadSvg = useCallback(() => {
    const el = canvasRef.current;
    if (!el) {
      return;
    }
    const filename = snapFilename(settings.title, "svg");
    runDownload(async () => {
      await settle();
      await downloadSnapSvg(el, size, filename);
    });
  }, [runDownload, settle, size, settings.title]);

  const copyLink = useCallback(() => {
    runLink(async () => {
      // The hash write is debounced; give it a beat to land.
      await wait(350);
      await navigator.clipboard.writeText(window.location.href);
    });
  }, [runLink]);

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
      const parsed = parseSnapData(text);
      if (parsed.ok) {
        event.preventDefault();
        replaceDataset(parsed.dataset);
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
      <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center justify-between px-5">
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
          paddingBottom: insets.bottom,
          paddingRight: docked ? DATA_PANEL_RESERVE : 0,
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
        style={{ paddingRight: docked ? DATA_PANEL_RESERVE : 0 }}
      >
        <SnapMenuBar
          copyStatus={copyStatus}
          dataOpen={dataOpen}
          linkStatus={linkStatus}
          longLink={hashLength > SNAP_LONG_URL_CHARS}
          onCopyImage={copyImage}
          onCopyLink={copyLink}
          onDataOpenChange={setDataOpen}
          onDownloadPng={downloadPng}
          onDownloadSvg={downloadSvg}
          onReplay={() => setReplayKey((key) => key + 1)}
          seriesCount={dataset?.series.length ?? 0}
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

      {dataset ? (
        <SnapDataPanel
          dataset={dataset}
          onClose={() => setDataOpen(false)}
          onDatasetChange={setDataset}
          onGithubImport={({ dataset: next, title, sub, note }) => {
            replaceDataset(next);
            setSettings({ title, sub, note });
          }}
          open={dataOpen}
          seedKey={seedKey}
        />
      ) : null}
    </div>
  );
}
