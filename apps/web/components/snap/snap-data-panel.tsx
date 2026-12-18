"use client";

import { Icon } from "@bklitui/icons";
import { useEffect, useRef, useState } from "react";
import { SnapGithubImportForm } from "@/components/snap/snap-github-import";
import { Button } from "@/components/ui/button";
import {
  datasetToCsv,
  type ParseResult,
  parseSnapData,
  type SnapDataset,
} from "@/lib/snap/dataset";
import type { SnapGithubImport } from "@/lib/snap/github";
import { SNAP_SAMPLE_CSV } from "@/lib/snap/sample";
import { cn } from "@/lib/utils";

const PARSE_DELAY_MS = 150;

const FORMAT_LABEL = { csv: "CSV", tsv: "Sheet", json: "JSON" } as const;

function summary(result: Extract<ParseResult, { ok: true }>): string {
  const { dataset, format } = result;
  const rows = dataset.rows.length;
  const series = dataset.series.length;
  return [
    FORMAT_LABEL[format],
    `${rows} row${rows === 1 ? "" : "s"}`,
    `${series} series`,
    dataset.xType === "date" ? "dates" : "categories",
  ].join(" · ");
}

/**
 * Data editor docked on the right: paste from Sheets/Excel (TSV), CSV, or
 * JSON rows. Parses as you type; the chart only takes a dataset that parsed.
 */
export function SnapDataPanel({
  open,
  onClose,
  dataset,
  onDatasetChange,
  onGithubImport,
  seedKey,
}: {
  open: boolean;
  onClose: () => void;
  dataset: SnapDataset;
  onDatasetChange: (dataset: SnapDataset) => void;
  /** A repo's history replaces the data and the card's copy. */
  onGithubImport: (result: SnapGithubImport) => void;
  /** Changes when the dataset was replaced from outside (paste, link). */
  seedKey: number;
}) {
  const [text, setText] = useState(() => datasetToCsv(dataset));
  const [result, setResult] = useState<ParseResult>(() =>
    parseSnapData(datasetToCsv(dataset))
  );
  const [dragging, setDragging] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const datasetRef = useRef(dataset);
  datasetRef.current = dataset;

  // Re-seed the editor when the dataset is replaced elsewhere.
  useEffect(() => {
    const csv = datasetToCsv(datasetRef.current);
    setText(csv);
    setResult(parseSnapData(csv));
  }, [seedKey]);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    []
  );

  const apply = (next: string) => {
    setText(next);
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      const parsed = parseSnapData(next);
      setResult(parsed);
      if (parsed.ok) {
        onDatasetChange(parsed.dataset);
      }
    }, PARSE_DELAY_MS);
  };

  const readFile = async (file: File) => {
    apply(await file.text());
  };

  return (
    <aside
      aria-hidden={!open}
      className={cn(
        "fixed inset-y-3 right-3 z-30 flex w-[min(380px,calc(100vw-24px))] flex-col overflow-hidden rounded-xl border bg-popover/95 text-popover-foreground shadow-[0_8px_24px_-12px_rgb(0_0_0/0.35)] backdrop-blur-md transition-[translate,opacity] duration-200 ease-out motion-reduce:transition-none",
        open
          ? "translate-x-0 opacity-100"
          : "pointer-events-none translate-x-[calc(100%+24px)] opacity-0"
      )}
      inert={!open}
    >
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <h2 className="font-medium text-sm">Data</h2>
          <p className="text-muted-foreground text-xs">
            Paste from a sheet, a CSV, or JSON rows.
          </p>
        </div>
        <Button
          aria-label="Close data"
          className="size-8"
          onClick={onClose}
          size="icon"
          type="button"
          variant="ghost"
        >
          <Icon className="size-4" name="IconCrossSmall" />
        </Button>
      </div>

      <div className="border-b px-4 py-3">
        <SnapGithubImportForm onImport={onGithubImport} />
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <textarea
          aria-label="Chart data"
          className={cn(
            "min-h-0 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-[12px] leading-5 outline-none",
            dragging && "bg-accent/40"
          )}
          onChange={(event) => apply(event.target.value)}
          onDragLeave={() => setDragging(false)}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (file) {
              readFile(file);
            }
          }}
          placeholder={"date,revenue,costs\n2026-01-01,120,80\n…"}
          spellCheck={false}
          value={text}
          wrap="off"
        />
      </div>

      <div className="flex flex-col gap-2 border-t px-4 py-3">
        <p
          aria-live="polite"
          className={cn(
            "font-mono text-[11px]",
            result.ok ? "text-muted-foreground" : "text-destructive-foreground"
          )}
        >
          {result.ok ? summary(result) : result.message}
        </p>
        <p className="text-[11px] text-muted-foreground/80 leading-4">
          First column is x (dates or labels); each numeric column after it is a
          series. Units like % and $ carry to the axis. Drop a .csv file here,
          or paste anywhere on the page.
        </p>
        <div className="flex gap-2">
          <Button
            onClick={() => apply(SNAP_SAMPLE_CSV)}
            size="sm"
            type="button"
            variant="outline"
          >
            Sample data
          </Button>
        </div>
      </div>
    </aside>
  );
}
