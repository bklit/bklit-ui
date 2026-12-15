"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { loadBenchAdapter } from "./adapters";
import {
  BENCH_KIND_LABELS,
  BENCH_LIBRARY_COLORS,
  BENCH_LIBRARY_TAGLINES,
  formatMs,
} from "./benchmark-format";
import { BenchFrame, BenchPanel } from "./benchmark-frame";
import { generateBenchDataset } from "./data";
import { BENCH_LIBRARIES, benchLibrarySupports } from "./libraries";
import type {
  BenchChartKind,
  BenchLibraryAdapter,
  BenchLibraryId,
} from "./types";
import { BENCH_SIZES, resolveInitialAnimationMs } from "./types";

const PREVIEW_HEIGHT = 200;
const PREVIEW_SEED = 7;

/** Loads a library's chart code once the preview is on screen. */
function useBenchAdapter(library: BenchLibraryId, enabled: boolean) {
  const [adapter, setAdapter] = useState<BenchLibraryAdapter | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    loadBenchAdapter(library).then(
      (loaded) => {
        if (!cancelled) {
          setAdapter(loaded);
        }
      },
      (reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [library, enabled]);
  return { adapter, error };
}

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setWidth(Math.floor(entry.contentRect.width));
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function PreviewCell({
  library,
  kind,
  seriesCount,
}: {
  library: BenchLibraryId;
  kind: BenchChartKind;
  seriesCount: number;
}) {
  const meta = BENCH_LIBRARIES[library];
  const supported = benchLibrarySupports(library, kind);
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const { adapter, error } = useBenchAdapter(library, supported && width > 0);
  const Chart = adapter?.charts[kind];
  const data = useMemo(
    () =>
      generateBenchDataset(
        kind,
        BENCH_SIZES[kind][0] ?? 12,
        seriesCount,
        PREVIEW_SEED
      ).rows,
    [kind, seriesCount]
  );

  const enterMs = resolveInitialAnimationMs(meta, kind);

  return (
    <BenchFrame
      description={BENCH_LIBRARY_TAGLINES[library]}
      footer={
        enterMs == null
          ? "No fixed-duration enter animation by default."
          : `Default enter animation: ${formatMs(enterMs)} (${BENCH_KIND_LABELS[kind].toLowerCase()} chart).`
      }
      title={
        <span className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-2.5 rounded-full"
            style={{ background: BENCH_LIBRARY_COLORS[library] }}
          />
          {meta.name}
          <span className="font-mono font-normal text-muted-foreground text-xs">
            v{meta.version}
          </span>
        </span>
      }
    >
      <BenchPanel className="p-3 sm:p-4">
        <div ref={ref} style={{ height: PREVIEW_HEIGHT }}>
          {Chart && width > 0 ? (
            <Chart
              animate
              data={data}
              height={PREVIEW_HEIGHT}
              key={`${kind}-${seriesCount}`}
              seriesCount={seriesCount}
              width={width}
            />
          ) : null}
          {supported ? null : (
            <p className="flex h-full items-center justify-center text-muted-foreground text-sm">
              No {BENCH_KIND_LABELS[kind].toLowerCase()} chart for this library.
            </p>
          )}
          {error ? (
            <p className="flex h-full items-center justify-center text-destructive-foreground text-sm">
              Couldn't load {meta.name}: {error}
            </p>
          ) : null}
        </div>
      </BenchPanel>
    </BenchFrame>
  );
}

/** Side-by-side previews so readers can see the charts being compared match. */
export function BenchmarkPreview({
  kind,
  seriesCount,
  libraries,
}: {
  kind: BenchChartKind;
  seriesCount: number;
  /** Selected libraries; each one's code loads only when it's shown. */
  libraries: readonly BenchLibraryId[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {libraries.map((library) => (
        <PreviewCell
          key={library}
          kind={kind}
          library={library}
          seriesCount={seriesCount}
        />
      ))}
    </div>
  );
}
