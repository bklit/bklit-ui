"use client";

import {
  type KeyboardEvent,
  memo,
  type ReactNode,
  type RefObject,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { useChartConfig } from "./chart-config-context";
import type { ChartDescription, ChartText } from "./chart-description";
import { useStaticChartPreview } from "./static-chart-preview-context";

export interface ChartAccessibilityOptions {
  /** Names the chart. Default: what it plots, e.g. "Bar chart of Revenue". */
  label?: string;
  /** Replaces the generated summary. */
  summary?: string;
  /**
   * `"hidden"` keeps the data table for screen readers and agents. `"toggle"`
   * adds a "View as table" button under the chart. Default: `"hidden"`
   */
  table?: "hidden" | "toggle";
  /** Let the keyboard step through the points. Default: true, sparklines false */
  explorer?: boolean;
  /** Series names by `dataKey`. Default: the key, spelled out. */
  names?: Record<string, string>;
  /** Field that names each row, when it isn't the chart's own axis key. */
  rowKey?: string;
  /** Heading of the first table column. */
  rowLabel?: string;
  /** Heading of the value column, on charts with a single one. */
  valueLabel?: string;
  formatValue?: (value: number) => string;
  /** Formats what names a row, e.g. its date. */
  formatRow?: (value: unknown) => string;
  /** Most rows to put in the page. Default: 100 */
  maxRows?: number;
}

export type ChartAccessibility = boolean | ChartAccessibilityOptions;

/** Extended by the props of every chart root. */
export interface ChartAccessibilityProps {
  /**
   * What screen readers and agents get: a name, a summary, a keyboard explorer
   * and the data as a table. On by default; `false` removes it.
   */
  accessibility?: ChartAccessibility;
}

/** Moves the chart's own hover to a point, or clears it with `null`. */
export type ChartPointAt = (index: number | null) => void;
export type ChartPointAtRef = RefObject<ChartPointAt | null>;

// Before any other effect of the same commit, so the explorer never calls the
// one from the render before. The server runs neither.
const useEarlyEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Offers a chart's hover to its explorer. */
export function useChartPointAt(
  pointAtRef: ChartPointAtRef | undefined,
  pointAt: ChartPointAt
) {
  useEarlyEffect(() => {
    if (!pointAtRef) {
      return;
    }
    pointAtRef.current = pointAt;
    return () => {
      pointAtRef.current = null;
    };
  }, [pointAtRef, pointAt]);
}

const numberFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const formatNumber = (value: number) => numberFmt.format(value);
const DEFAULT_MAX_ROWS = 100;

const subscribeNever = () => () => undefined;
const viewerTimeZone = () => undefined;
const serverTimeZone = () => "UTC";

/** The chart's own option wins over `ChartConfigProvider`'s, field by field. */
function useOptions(
  own: ChartAccessibility | undefined
): ChartAccessibilityOptions | null {
  const shared = useChartConfig().accessibility ?? true;
  const isStatic = useStaticChartPreview();
  if (isStatic || own === false || (own === undefined && shared === false)) {
    return null;
  }
  return {
    ...(typeof shared === "object" ? shared : null),
    ...(typeof own === "object" ? own : null),
  };
}

interface UseChartAccessibilityInput {
  accessibility: ChartAccessibility | undefined;
  /** Memoised by the chart: the table is rebuilt when it changes. */
  describe: (text: ChartText) => ChartDescription;
  /** The chart's own `aria-label`, used unless the options bring a label. */
  label?: string;
  /** The chart's own value format, used unless the options bring one. */
  formatValue?: (value: number) => string;
  /** Nothing to describe yet. */
  isLoading?: boolean;
  /** The chart already moves through its marks by keyboard. */
  hasOwnExplorer?: boolean;
  /** Whether the keyboard steps are there without being asked for. */
  exploresByDefault?: boolean;
  /** The drawing has no hover to move. */
  isStill?: boolean;
  /**
   * Points to move per arrow key, where the layout isn't left to right. A
   * calendar steps a week sideways and a day down.
   */
  arrowSteps?: Record<string, number>;
  /** Start on the newest point instead of the first. */
  startsAtEnd?: boolean;
  onFocusChange?: (isFocused: boolean) => void;
}

/**
 * The accessible half of a chart. Spread `rootProps` on the root, render
 * `layer` inside a `relative` box and `table` after the root. None of it takes
 * up space unless the visible table is asked for, and all of it renders on the
 * server, where the drawing still waits for a measured width.
 */
export function useChartAccessibility({
  accessibility,
  describe,
  label: chartLabel,
  formatValue: chartFormat,
  isLoading = false,
  hasOwnExplorer = false,
  exploresByDefault = true,
  isStill = false,
  arrowSteps,
  startsAtEnd,
  onFocusChange,
}: UseChartAccessibilityInput): {
  rootProps: {
    "aria-busy"?: true;
    "aria-describedby"?: string;
    "aria-label"?: string;
    role?: "figure" | "group";
  };
  layer: ReactNode;
  table: ReactNode;
  pointAtRef: ChartPointAtRef;
  isOn: boolean;
} {
  const id = useId();
  const pointAtRef = useRef<ChartPointAt | null>(null);
  const options = useOptions(accessibility);
  // Axis labels use the viewer's time zone, so the table does too. The server
  // doesn't know it, so it and the first render after it write UTC.
  const timeZone = useSyncExternalStore(
    subscribeNever,
    viewerTimeZone,
    serverTimeZone
  );

  const isHydrated = timeZone === undefined;

  const isOn = options !== null;
  const isDescribed = isOn && !isLoading;
  // Keyed on the fields, so an inline `accessibility={{ … }}` is as good as a
  // stable one.
  const names = options?.names ? JSON.stringify(options.names) : undefined;
  const {
    formatRow,
    formatValue = chartFormat ?? formatNumber,
    maxRows = DEFAULT_MAX_ROWS,
    rowKey,
    rowLabel,
    valueLabel,
  } = options ?? {};
  const description = useMemo(
    () =>
      isDescribed
        ? describe({
            formatRow,
            formatValue,
            maxRows,
            names: names ? JSON.parse(names) : undefined,
            rowKey,
            rowLabel,
            timeZone,
            valueLabel,
          })
        : null,
    [
      describe,
      formatRow,
      formatValue,
      isDescribed,
      maxRows,
      names,
      rowKey,
      rowLabel,
      timeZone,
      valueLabel,
    ]
  );

  const shared = {
    isOn,
    layer: null,
    pointAtRef,
    table: null,
  };
  if (!options) {
    return { ...shared, rootProps: {} };
  }
  const label = options.label ?? chartLabel ?? description?.title;
  if (!(description && label)) {
    return {
      ...shared,
      rootProps: { "aria-busy": true, "aria-label": label, role: "figure" },
    };
  }

  const isToggled = options.table === "toggle";
  const canExplore =
    (options.explorer ?? exploresByDefault) &&
    !hasOwnExplorer &&
    !isStill &&
    description.pointCount > 1;
  const table = <DataTable description={description} label={label} />;
  return {
    ...shared,
    rootProps: {
      "aria-describedby": `${id}-summary`,
      "aria-label": label,
      role: hasOwnExplorer ? "group" : "figure",
    },
    layer: (
      <HydrationSafe isHydrated={isHydrated}>
        {canExplore ? (
          <PointExplorer
            arrowSteps={arrowSteps}
            description={description}
            label={label}
            onFocusChange={onFocusChange}
            pointAtRef={pointAtRef}
            startsAtEnd={startsAtEnd}
          />
        ) : null}
        <div className="sr-only top-0 left-0" data-slot="chart-description">
          <p id={`${id}-summary`}>{options.summary ?? description.summary}</p>
          {isToggled ? null : table}
        </div>
      </HydrationSafe>
    ),
    table: isToggled ? (
      <HydrationSafe isHydrated={isHydrated}>
        <TableToggle id={`${id}-table`} label={label}>
          {table}
        </TableToggle>
      </HydrationSafe>
    ) : null,
  };
}

const KEEP_SERVER_HTML = { __html: "" };

/**
 * Chart data often depends on the clock, so the server's text and the browser's
 * can differ. React would throw the page away over that. Here it leaves the
 * server's text alone while hydrating, then swaps in the browser's.
 */
function HydrationSafe({
  children,
  isHydrated,
}: {
  children: ReactNode;
  isHydrated: boolean;
}) {
  if (isHydrated || typeof window === "undefined") {
    return (
      <div className="contents" key="text">
        {children}
      </div>
    );
  }
  return (
    <div
      className="contents"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: always empty; with the warning off, React keeps what the server sent
      dangerouslySetInnerHTML={KEEP_SERVER_HTML}
      key="hydrating"
      suppressHydrationWarning
    />
  );
}

/**
 * A slider with nothing to see: screen readers, arrow keys and touch gestures
 * already know how to step one, and it reads out the point it lands on.
 */
function PointExplorer({
  arrowSteps,
  description,
  label,
  onFocusChange,
  pointAtRef,
  startsAtEnd = false,
}: {
  description: ChartDescription;
  label: string;
  pointAtRef: ChartPointAtRef;
} & Pick<
  UseChartAccessibilityInput,
  "arrowSteps" | "onFocusChange" | "startsAtEnd"
>) {
  const [index, setIndex] = useState<number | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const last = description.pointCount - 1;
  const current = Math.min(index ?? (startsAtEnd ? last : 0), last);
  const text = description.describePoint(current);

  // Follows the text too: live data can change under a point that stays put.
  useEffect(() => {
    if (isFocused) {
      pointAtRef.current?.(current);
    }
  }, [isFocused, current, text, pointAtRef]);

  const changeFocus = (next: boolean) => {
    setIsFocused(next);
    onFocusChange?.(next);
    if (!next) {
      pointAtRef.current?.(null);
    }
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      pointAtRef.current?.(null);
      return;
    }
    const step = arrowSteps?.[event.key];
    if (step !== undefined) {
      event.preventDefault();
      setIndex(Math.max(0, Math.min(last, current + step)));
    }
  };

  return (
    <>
      <input
        aria-label={`Explore ${label}`}
        aria-valuetext={text}
        className="sr-only top-0 left-0"
        data-slot="chart-explorer"
        max={last}
        min={0}
        onBlur={() => changeFocus(false)}
        onChange={(event) => setIndex(Number(event.target.value))}
        onFocus={() => changeFocus(true)}
        onKeyDown={handleKeyDown}
        step={1}
        type="range"
        value={current}
      />
      {isFocused ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-ring/60"
        />
      ) : null}
    </>
  );
}

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring/60";

/**
 * A collapsed table stays in the accessibility tree, so the button only changes
 * what sighted people see.
 */
function TableToggle({
  children,
  id,
  label,
}: {
  children: ReactNode;
  id: string;
  label: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  // A scrollable region has to be focusable to scroll it by keyboard.
  const regionProps = isOpen
    ? { "aria-label": `${label}, data table`, role: "region", tabIndex: 0 }
    : undefined;
  return (
    <div className="relative mt-3" data-slot="chart-table">
      <button
        aria-controls={id}
        aria-expanded={isOpen}
        className={cn(
          "rounded-md text-muted-foreground text-sm underline-offset-4 hover:text-foreground hover:underline",
          FOCUS_RING
        )}
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        {isOpen ? "Hide table" : "View as table"}
      </button>
      <div
        className={
          isOpen
            ? cn("mt-3 max-h-80 overflow-auto rounded-lg border", FOCUS_RING)
            : "sr-only"
        }
        id={id}
        {...regionProps}
      >
        {children}
      </div>
    </div>
  );
}

const DataTable = memo(function DataTable({
  description,
  label,
}: {
  description: ChartDescription;
  label: string;
}) {
  // Rows can wait: streaming data shouldn't cost the drawing its frames.
  const { columns, note, rowLabel, rows } = useDeferredValue(description);
  return (
    <table className="w-full border-collapse text-sm tabular-nums">
      <caption
        className={
          note
            ? "border-b px-3 py-2 text-left text-muted-foreground text-xs"
            : "sr-only"
        }
      >
        <span className="sr-only">{label}. </span>
        {note}
      </caption>
      <thead>
        <tr className="border-b text-muted-foreground">
          <th className="px-3 py-2 text-left font-normal" scope="col">
            {rowLabel}
          </th>
          {columns.map((column) => (
            <th
              className="px-3 py-2 text-right font-normal"
              key={column.key}
              scope="col"
            >
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr className="border-b last:border-0" key={row.index}>
            <th className="px-3 py-1.5 text-left font-normal" scope="row">
              {row.header}
            </th>
            {row.cells.map((cell, at) => (
              <td className="px-3 py-1.5 text-right" key={columns[at]?.key}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
});
