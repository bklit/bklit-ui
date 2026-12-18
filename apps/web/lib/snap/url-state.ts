"use client";

import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import {
  parseAsBoolean,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringLiteral,
  throttle,
  useQueryStates,
} from "nuqs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseSnapData, type SnapDataset } from "@/lib/snap/dataset";
import { SNAP_VIEWS } from "@/lib/snap/perspective";
import {
  SNAP_SAMPLE_CSV,
  SNAP_SAMPLE_NOTE,
  SNAP_SAMPLE_SUBTITLE,
  SNAP_SAMPLE_TITLE,
} from "@/lib/snap/sample";
import {
  DEFAULT_SNAP_THEME_ID,
  getSnapTheme,
  SNAP_THEMES,
  snapThemeDefaultGrid,
} from "@/lib/snap/themes";

export const SNAP_CHART_TYPES = ["line", "area", "bar"] as const;
export type SnapChartType = (typeof SNAP_CHART_TYPES)[number];

/** Canvas formats: layout size in CSS px; the PNG is 2× this. */
export const SNAP_FORMATS = {
  classic: { label: "Classic", ratio: "4:3", width: 800, height: 600 },
  wide: { label: "Wide", ratio: "16:9", width: 800, height: 450 },
  square: { label: "Square", ratio: "1:1", width: 640, height: 640 },
  portrait: { label: "Portrait", ratio: "4:5", width: 640, height: 800 },
} as const;
export type SnapFormat = keyof typeof SNAP_FORMATS;
const FORMAT_KEYS = Object.keys(SNAP_FORMATS) as SnapFormat[];

export const SNAP_PADDINGS = [16, 32, 64, 128] as const;

const THEME_IDS = SNAP_THEMES.map((theme) => theme.id);

/** A note pinned to one point: x value of the row, series index, text. */
export interface SnapCallout {
  x: string | number;
  s: number;
  t: string;
}

/**
 * Callouts ride in the query as a JSON string; parse with `useMemo` on the
 * string so the array keeps its identity between renders (a JSON parser in
 * nuqs hands back a fresh array each time, which loops render effects).
 */
export function parseSnapCallouts(raw: string): SnapCallout[] {
  if (!raw) {
    return [];
  }
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(
    (item): item is SnapCallout =>
      typeof item === "object" &&
      item !== null &&
      (typeof item.x === "string" || typeof item.x === "number") &&
      typeof item.s === "number" &&
      typeof item.t === "string"
  );
}

/**
 * Look and copy live in the query string (short, readable, nuqs-managed);
 * the dataset lives in the hash (see `useSnapDataset`) so big pastes never
 * hit server URL limits.
 */
const snapSettingsParsers = {
  theme: parseAsStringLiteral(THEME_IDS).withDefault(DEFAULT_SNAP_THEME_ID),
  chart: parseAsStringLiteral(SNAP_CHART_TYPES).withDefault("line"),
  title: parseAsString.withDefault(SNAP_SAMPLE_TITLE),
  sub: parseAsString.withDefault(SNAP_SAMPLE_SUBTITLE),
  note: parseAsString.withDefault(SNAP_SAMPLE_NOTE),
  format: parseAsStringLiteral(FORMAT_KEYS).withDefault("classic"),
  pad: parseAsNumberLiteral(SNAP_PADDINGS).withDefault(64),
  bg: parseAsBoolean.withDefault(true),
  /** `null` (absent): the theme's default (`snapThemeDefaultGrid`). */
  grid: parseAsBoolean,
  axis: parseAsBoolean.withDefault(true),
  legend: parseAsBoolean.withDefault(true),
  /** `null` (absent): the chart's default (`snapDefaultStacked`). */
  stacked: parseAsBoolean,
  mark: parseAsBoolean.withDefault(true),
  logo: parseAsBoolean.withDefault(true),
  stat: parseAsBoolean.withDefault(false),
  callouts: parseAsString.withDefault(""),
  view: parseAsStringLiteral(SNAP_VIEWS).withDefault("flat"),
};

export function serializeSnapCallouts(callouts: SnapCallout[]): string {
  return callouts.length > 0 ? JSON.stringify(callouts) : "";
}

/** Areas stack by default; lines and bars don't. */
export function snapDefaultStacked(chart: SnapChartType): boolean {
  return chart === "area";
}

type RawSnapSettings = ReturnType<
  typeof useQueryStates<typeof snapSettingsParsers>
>[0];

/** Settings with `grid` / `stacked` resolved against theme and chart. */
export type SnapSettings = Omit<RawSnapSettings, "grid" | "stacked"> & {
  grid: boolean;
  stacked: boolean;
};
export type SetSnapSettings = (
  patch: Partial<SnapSettings>
) => Promise<URLSearchParams>;

/**
 * `grid` and `stacked` default per theme / chart type, so they're only in
 * the URL once the user picks the other value: setting one to whatever the
 * (patched) theme or chart would default to clears it instead.
 */
export function useSnapSettings(): [SnapSettings, SetSnapSettings] {
  const [raw, setRaw] = useQueryStates(snapSettingsParsers, {
    history: "replace",
    // Typing in the title shouldn't spam history.replaceState.
    limitUrlUpdates: throttle(250),
  });
  const settings = useMemo<SnapSettings>(
    () => ({
      ...raw,
      grid: raw.grid ?? snapThemeDefaultGrid(getSnapTheme(raw.theme)),
      stacked: raw.stacked ?? snapDefaultStacked(raw.chart),
    }),
    [raw]
  );
  const rawRef = useRef(raw);
  rawRef.current = raw;
  const setSettings = useCallback<SetSnapSettings>(
    (patch) => {
      const current = rawRef.current;
      const theme = getSnapTheme(patch.theme ?? current.theme);
      const chart = patch.chart ?? current.chart;
      const next: Parameters<typeof setRaw>[0] = { ...patch };
      if (patch.grid !== undefined) {
        next.grid =
          patch.grid === snapThemeDefaultGrid(theme) ? null : patch.grid;
      }
      if (patch.stacked !== undefined) {
        next.stacked =
          patch.stacked === snapDefaultStacked(chart) ? null : patch.stacked;
      }
      return setRaw(next);
    },
    [setRaw]
  );
  return [settings, setSettings];
}

const HASH_KEY = "d=";
/** Past this the link still works, but some apps truncate long URLs. */
export const SNAP_LONG_URL_CHARS = 8000;

function encodeDataset(dataset: SnapDataset): string {
  return compressToEncodedURIComponent(JSON.stringify(dataset));
}

function decodeHash(hash: string): SnapDataset | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw.startsWith(HASH_KEY)) {
    return null;
  }
  const json = decompressFromEncodedURIComponent(raw.slice(HASH_KEY.length));
  if (!json) {
    return null;
  }
  const result = parseSnapData(json);
  return result.ok ? result.dataset : null;
}

function sampleDataset(): SnapDataset {
  const result = parseSnapData(SNAP_SAMPLE_CSV);
  if (!result.ok) {
    throw new Error(`Sample data failed to parse: ${result.message}`);
  }
  return result.dataset;
}

const HASH_WRITE_DELAY_MS = 300;

/**
 * The dataset, mirrored into `#d=<lz-string>`. Reads the hash once on mount
 * (so a shared link opens the same chart) and writes it back, debounced, on
 * every change. `null` until mounted so SSR and the first client render
 * agree.
 */
export function useSnapDataset() {
  const [dataset, setDatasetState] = useState<SnapDataset | null>(null);
  const [fromLink, setFromLink] = useState(false);
  const writeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const linked = decodeHash(window.location.hash);
    setFromLink(linked !== null);
    setDatasetState(linked ?? sampleDataset());
  }, []);

  useEffect(
    () => () => {
      if (writeTimer.current) {
        clearTimeout(writeTimer.current);
      }
    },
    []
  );

  const setDataset = useCallback((next: SnapDataset) => {
    setDatasetState(next);
    if (writeTimer.current) {
      clearTimeout(writeTimer.current);
    }
    writeTimer.current = setTimeout(() => {
      const url = new URL(window.location.href);
      url.hash = `${HASH_KEY}${encodeDataset(next)}`;
      window.history.replaceState(window.history.state, "", url);
    }, HASH_WRITE_DELAY_MS);
  }, []);

  return { dataset, setDataset, fromLink };
}
