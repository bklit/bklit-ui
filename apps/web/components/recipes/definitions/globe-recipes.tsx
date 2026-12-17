"use client";

import {
  GlobeChart,
  GlobeFeature,
  type GlobeFeatureData,
  GlobeGraticule,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
  type GlobeView,
  useGlobe,
} from "@bklitui/ui/charts";
import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  countryVisitors,
  GLOBE_SAMPLE_CITIES,
  type GlobeSampleCity,
  visitorScale,
} from "@/components/docs/globe-sample-data";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";
import type { Recipe } from "@/lib/recipes/types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Shared                                                                     */
/* -------------------------------------------------------------------------- */

const nameOf = (feature: GlobeFeatureData) =>
  String(feature.properties?.name ?? "");

const count = new Intl.NumberFormat("en-US");

/** Choropleth accessors: quantile scale by visitors, hatch where no data. */
function useVisitorLayer(names: readonly string[]) {
  const scale = useMemo(() => visitorScale(names), [names]);
  const getFeatureColor = useCallback(
    (feature: GlobeFeatureData) =>
      scale.colorFor(countryVisitors(nameOf(feature))),
    [scale]
  );
  const getFeaturePattern = useCallback(
    (feature: GlobeFeatureData) => countryVisitors(nameOf(feature)) === null,
    []
  );
  const getFeatureValue = useCallback(
    (feature: GlobeFeatureData) =>
      countryVisitors(nameOf(feature)) ?? undefined,
    []
  );
  return { getFeatureColor, getFeaturePattern, getFeatureValue };
}

function useGlobeWorld() {
  const { worldData } = useWorldDataStandalone();
  const names = useMemo(
    () => worldData?.features.map(nameOf) ?? [],
    [worldData]
  );
  return { worldData, names };
}

/**
 * Simulated live traffic: a few cities gain or lose a user every beat. Ticks
 * only while `ref` is on screen and the tab is visible.
 */
function useLiveCities(ref: RefObject<HTMLElement | null>) {
  const [cities, setCities] =
    useState<readonly GlobeSampleCity[]>(GLOBE_SAMPLE_CITIES);
  const onScreenRef = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      onScreenRef.current = entries.at(-1)?.isIntersecting ?? true;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!onScreenRef.current || document.hidden) {
        return;
      }
      setCities((prev) =>
        prev.map((city) => {
          if (Math.random() > 0.08) {
            return city;
          }
          const delta = Math.random() < 0.6 ? 1 : -1;
          return { ...city, users: Math.max(1, city.users + delta) };
        })
      );
    }, 1200);
    return () => window.clearInterval(id);
  }, []);
  return cities;
}

function GlobeLoading({ aspectRatio }: { aspectRatio: string }) {
  return (
    <div
      className="flex w-full items-center justify-center text-muted-foreground text-sm"
      style={{ aspectRatio }}
    >
      Loading map…
    </div>
  );
}

const SEGMENT_GROUP_CLASS =
  "inline-flex shrink-0 rounded-full border border-border bg-background/80 p-0.5 backdrop-blur-sm";

const SEGMENT_BUTTON_CLASS =
  "inline-flex h-7 min-w-7 cursor-pointer touch-manipulation items-center justify-center rounded-full px-2.5 font-medium text-xs outline-none transition-[color,background-color,scale] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-foreground/40 focus-visible:outline-offset-2 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none pointer-coarse:h-9 pointer-coarse:min-w-9";

function ViewSwitch({
  view,
  onViewChange,
}: {
  view: GlobeView;
  onViewChange: (view: GlobeView) => void;
}) {
  const options: { value: GlobeView; label: string }[] = [
    { value: "globe", label: "Globe" },
    { value: "flat", label: "Map" },
  ];
  return (
    <fieldset aria-label="Map view" className={SEGMENT_GROUP_CLASS}>
      {options.map((option) => {
        const pressed = option.value === view;
        return (
          <button
            aria-pressed={pressed}
            className={cn(
              SEGMENT_BUTTON_CLASS,
              pressed
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            key={option.value}
            onClick={() => onViewChange(option.value)}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </fieldset>
  );
}

function globeChart(
  Preview: Recipe["charts"][number]["Preview"],
  steps: string[],
  code: string
): Recipe["charts"][number] {
  return {
    id: "globe",
    label: "Globe",
    rootComponent: "GlobeChart",
    Preview,
    install: ["globe-chart"],
    steps,
    code,
  };
}

const DATA_SOURCE = `// 30-day visitors per country; countries left out are drawn hatched
const visitors: Record<string, number> = {
  "United States of America": 18_400,
  "United Kingdom": 5_500,
  Germany: 4_200,
  India: 5_000,
  Japan: 3_800,
  France: 2_600,
  Brazil: 2_100,
  Australia: 3_700,
  // …one entry per country you have data for
};

const nameOf = (feature: GlobeFeatureData) =>
  String(feature.properties?.name ?? "");

function visitorColor(feature: GlobeFeatureData) {
  const value = visitors[nameOf(feature)];
  if (value === undefined) return "var(--muted)";
  if (value >= 10_000) return "var(--chart-scale-05)";
  if (value >= 4_000) return "var(--chart-scale-04)";
  if (value >= 2_000) return "var(--chart-scale-03)";
  if (value >= 500) return "var(--chart-scale-02)";
  return "var(--chart-scale-01)";
}

const hasNoData = (feature: GlobeFeatureData) =>
  visitors[nameOf(feature)] === undefined;`;

const CITIES_SOURCE = `interface City {
  id: string;
  name: string;
  country: string;
  coordinates: [number, number]; // [longitude, latitude]
  users: number; // online right now
}

const initialCities: City[] = [
  { id: "new-york", name: "New York", country: "United States", coordinates: [-74.01, 40.71], users: 14 },
  { id: "san-francisco", name: "San Francisco", country: "United States", coordinates: [-122.42, 37.77], users: 12 },
  { id: "london", name: "London", country: "United Kingdom", coordinates: [-0.13, 51.51], users: 10 },
  { id: "tokyo", name: "Tokyo", country: "Japan", coordinates: [139.69, 35.69], users: 9 },
  { id: "bangalore", name: "Bangalore", country: "India", coordinates: [77.59, 12.97], users: 8 },
  { id: "berlin", name: "Berlin", country: "Germany", coordinates: [13.4, 52.52], users: 7 },
  { id: "sydney", name: "Sydney", country: "Australia", coordinates: [151.21, -33.87], users: 6 },
  { id: "sao-paulo", name: "São Paulo", country: "Brazil", coordinates: [-46.63, -23.55], users: 5 },
];

// Swap for your realtime feed: here a few cities gain or lose a user each beat.
function useLiveCities() {
  const [cities, setCities] = useState(initialCities);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return; // skip beats in a background tab
      setCities((prev) =>
        prev.map((city) => {
          if (Math.random() > 0.08) return city;
          const delta = Math.random() < 0.6 ? 1 : -1;
          return { ...city, users: Math.max(1, city.users + delta) };
        })
      );
    }, 1200);
    return () => window.clearInterval(id);
  }, []);
  return cities;
}`;

/* -------------------------------------------------------------------------- */
/* Live visitors card                                                         */
/* -------------------------------------------------------------------------- */

/** Card width (px) where the top-countries list moves beside the globe. */
const WIDE_CARD = 576;
const BASELINE_USERS = GLOBE_SAMPLE_CITIES.reduce((s, c) => s + c.users, 0);
/** Users online an hour ago, for the delta under the big number. */
const LAST_HOUR_USERS = Math.round(BASELINE_USERS * 0.88);

/** Resting globe placement: left of the list when wide, under the header when narrow. */
const CARD_LAYOUT = {
  wide: { aspectRatio: "16 / 10", globeSize: 0.78, offset: [-0.16, 0.08] },
  narrow: { aspectRatio: "1 / 1", globeSize: 0.72, offset: [0, 0.11] },
} as const satisfies Record<
  string,
  { aspectRatio: string; globeSize: number; offset: [number, number] }
>;

function useIsWide(ref: RefObject<HTMLElement | null>, minWidth: number) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const width = entries.at(-1)?.contentRect.width ?? 0;
      setWide(width >= minWidth);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, minWidth]);
  return wide;
}

/** −, + and reset, overlaid on the chart and driven by `useGlobe`. */
function ZoomButtons() {
  const { zoom, zoomMin, zoomMax, zoomIn, zoomOut, resetZoom, isZoomed } =
    useGlobe();
  const iconButton = cn(
    SEGMENT_BUTTON_CLASS,
    "px-0 text-muted-foreground hover:text-foreground"
  );
  return (
    <fieldset
      aria-label="Zoom"
      className={cn(SEGMENT_GROUP_CLASS, "items-center")}
    >
      <button
        aria-label="Zoom out"
        className={iconButton}
        disabled={zoom <= zoomMin + 0.001 && !isZoomed}
        onClick={() => zoomOut()}
        type="button"
      >
        <ToolbarIcon kind="out" />
      </button>
      <button
        aria-label="Zoom in"
        className={iconButton}
        disabled={zoom >= zoomMax - 0.001}
        onClick={() => zoomIn()}
        type="button"
      >
        <ToolbarIcon kind="in" />
      </button>
      <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
      <button
        aria-label="Reset zoom"
        className={iconButton}
        disabled={!isZoomed}
        onClick={resetZoom}
        type="button"
      >
        <ToolbarIcon kind="reset" />
      </button>
    </fieldset>
  );
}

function LiveVisitorsCard() {
  const { worldData, names } = useGlobeWorld();
  const layer = useVisitorLayer(names);
  const cardRef = useRef<HTMLDivElement>(null);
  const cities = useLiveCities(cardRef);
  const wide = useIsWide(cardRef, WIDE_CARD);
  const layout = wide ? CARD_LAYOUT.wide : CARD_LAYOUT.narrow;
  const [view, setView] = useState<GlobeView>("globe");

  const total = cities.reduce((sum, city) => sum + city.users, 0);
  const delta = ((total - LAST_HOUR_USERS) / LAST_HOUR_USERS) * 100;
  const topCountries = useMemo(() => {
    const byCountry = new Map<string, number>();
    for (const city of cities) {
      byCountry.set(
        city.country,
        (byCountry.get(city.country) ?? 0) + city.users
      );
    }
    return [...byCountry.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([country, users]) => ({ country, users }));
  }, [cities]);

  return (
    <div
      className="@container relative mx-auto w-full max-w-3xl overflow-hidden rounded-xl border bg-card"
      ref={cardRef}
    >
      <div className="relative">
        {worldData ? (
          <GlobeChart
            aspectRatio={layout.aspectRatio}
            autoRotate={4}
            clickToZoom
            data={worldData}
            globeOffset={[...layout.offset]}
            globeSize={layout.globeSize}
            onViewChange={setView}
            view={view}
            zoomEnabled
          >
            <GlobeSphere />
            <GlobeFeature
              getFeatureColor={layer.getFeatureColor}
              getFeaturePattern={layer.getFeaturePattern}
              patternSpacing={1}
            />
            {cities.map((city) => (
              <GlobeMarker
                coordinates={city.coordinates}
                id={city.id}
                key={city.id}
                label={city.name}
                pulse="onChange"
                value={city.users}
              />
            ))}
            <GlobeTooltip
              getFeatureValue={layer.getFeatureValue}
              markerValueLabel="Online now"
              valueLabel="Visitors (30d)"
            />
            <div className="absolute bottom-3 left-3 z-10 sm:bottom-4 sm:left-4">
              <ZoomButtons />
            </div>
          </GlobeChart>
        ) : (
          <GlobeLoading aspectRatio={layout.aspectRatio} />
        )}

        {/* Header floats over the chart; only the switch takes pointer events */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-3 bg-linear-to-b from-card via-card/80 to-transparent p-4 pb-8 sm:p-5 sm:pb-10">
          <div className="flex min-w-0 flex-col gap-1">
            <h4 className="flex items-center gap-2 font-medium text-sm">
              <span aria-hidden className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/50 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Live visitors
            </h4>
            <div className="flex items-baseline gap-2">
              <span className="font-semibold text-3xl tabular-nums tracking-tight">
                {count.format(total)}
              </span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  delta >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
                )}
              >
                {delta >= 0 ? "+" : "−"}
                {Math.abs(delta).toFixed(1)}%
              </span>
              <span className="text-muted-foreground text-xs">
                vs last hour
              </span>
            </div>
          </div>
          <div className="pointer-events-auto">
            <ViewSwitch onViewChange={setView} view={view} />
          </div>
        </div>
      </div>

      {/* Under the chart when narrow; a panel floating on its right when wide */}
      <div className="@xl:absolute @xl:top-1/2 @xl:right-5 @xl:z-10 flex @xl:w-52 @xl:-translate-y-1/2 flex-col gap-2.5 @xl:rounded-lg @xl:border border-t @xl:bg-card/85 @xl:p-3.5 p-4 @xl:backdrop-blur-sm sm:p-5">
        <p className="text-muted-foreground text-xs">Top countries</p>
        <ul className="flex flex-col gap-2.5">
          {topCountries.map((row) => (
            <li className="flex flex-col gap-1" key={row.country}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate">{row.country}</span>
                <span className="font-medium tabular-nums">
                  {count.format(row.users)}
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-[var(--chart-scale-04)] transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${(row.users / total) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const LIVE_VISITORS_SOURCE = `"use client";

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import {
  GlobeChart,
  GlobeFeature,
  type GlobeFeatureData,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
  type GlobeView,
  useGlobe,
} from "@/components/charts/globe";
import { cn } from "@/lib/utils";

${DATA_SOURCE}

${CITIES_SOURCE}

const count = new Intl.NumberFormat("en-US");

// Resting globe placement: left of the list when wide, under the header when
// narrow. globeOffset slides back to the centre as you zoom in, so a zoomed
// globe fills the whole card.
const layouts = {
  wide: { aspectRatio: "16 / 10", globeSize: 0.78, offset: [-0.16, 0.08] },
  narrow: { aspectRatio: "1 / 1", globeSize: 0.72, offset: [0, 0.11] },
} satisfies Record<string, { aspectRatio: string; globeSize: number; offset: [number, number] }>;

function useIsWide(ref: RefObject<HTMLElement | null>, minWidth: number) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      setWide((entries.at(-1)?.contentRect.width ?? 0) >= minWidth);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, minWidth]);
  return wide;
}

const group = "inline-flex items-center rounded-full border bg-background/80 p-0.5 backdrop-blur-sm";
const button =
  "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2.5 font-medium text-xs transition-colors disabled:pointer-events-none disabled:opacity-40 pointer-coarse:h-9 pointer-coarse:min-w-9";

function ViewSwitch({
  view,
  onViewChange,
}: {
  view: GlobeView;
  onViewChange: (view: GlobeView) => void;
}) {
  return (
    <fieldset aria-label="Map view" className={group}>
      {(["globe", "flat"] as const).map((option) => (
        <button
          aria-pressed={option === view}
          className={cn(
            button,
            option === view ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
          key={option}
          onClick={() => onViewChange(option)}
          type="button"
        >
          {option === "globe" ? "Globe" : "Map"}
        </button>
      ))}
    </fieldset>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={1.75} viewBox="0 0 16 16">
      <path d={d} />
    </svg>
  );
}

/** Any child of GlobeChart can drive it through useGlobe(). */
function ZoomButtons() {
  const { zoom, zoomMin, zoomMax, zoomIn, zoomOut, resetZoom, isZoomed } = useGlobe();
  const iconButton = cn(button, "px-0 text-muted-foreground hover:text-foreground");
  return (
    <fieldset aria-label="Zoom" className={group}>
      <button aria-label="Zoom out" className={iconButton} disabled={zoom <= zoomMin + 0.001 && !isZoomed} onClick={() => zoomOut()} type="button">
        <Icon d="M3 8h10" />
      </button>
      <button aria-label="Zoom in" className={iconButton} disabled={zoom >= zoomMax - 0.001} onClick={() => zoomIn()} type="button">
        <Icon d="M3 8h10M8 3v10" />
      </button>
      <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
      <button aria-label="Reset zoom" className={iconButton} disabled={!isZoomed} onClick={resetZoom} type="button">
        <Icon d="M3 8a5 5 0 1 0 1.5-3.5M3 2.5v2.5h2.5" />
      </button>
    </fieldset>
  );
}

export function LiveVisitorsCard({
  geojson,
  usersLastHour = 120,
}: {
  geojson: GeoJSON.FeatureCollection;
  usersLastHour?: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const layout = useIsWide(cardRef, 576) ? layouts.wide : layouts.narrow;
  const cities = useLiveCities();
  const [view, setView] = useState<GlobeView>("globe");

  const total = cities.reduce((sum, city) => sum + city.users, 0);
  const delta = ((total - usersLastHour) / usersLastHour) * 100;
  const topCountries = useMemo(() => {
    const byCountry = new Map<string, number>();
    for (const city of cities) {
      byCountry.set(city.country, (byCountry.get(city.country) ?? 0) + city.users);
    }
    return [...byCountry.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [cities]);

  return (
    // The chart fills the card; header, zoom buttons and (when wide) the list float over it
    <div className="@container relative w-full max-w-3xl overflow-hidden rounded-xl border bg-card" ref={cardRef}>
      <div className="relative">
        <GlobeChart
          aspectRatio={layout.aspectRatio}
          autoRotate={4}
          clickToZoom
          data={geojson}
          globeOffset={layout.offset}
          globeSize={layout.globeSize}
          onViewChange={setView}
          view={view}
          zoomEnabled
        >
          <GlobeSphere />
          <GlobeFeature
            getFeatureColor={visitorColor}
            getFeaturePattern={hasNoData}
            patternSpacing={1}
          />
          {cities.map((city) => (
            <GlobeMarker
              coordinates={city.coordinates}
              id={city.id}
              key={city.id}
              label={city.name}
              // Ripples once each time this city's count changes
              pulse="onChange"
              value={city.users}
            />
          ))}
          <GlobeTooltip
            getFeatureValue={(feature) => visitors[nameOf(feature)]}
            markerValueLabel="Online now"
            valueLabel="Visitors (30d)"
          />
          <div className="absolute bottom-3 left-3 z-10 sm:bottom-4 sm:left-4">
            <ZoomButtons />
          </div>
        </GlobeChart>

        {/* Only the switch takes pointer events, so the globe drags under the header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-3 bg-linear-to-b from-card via-card/80 to-transparent p-4 pb-8 sm:p-5 sm:pb-10">
          <div className="flex flex-col gap-1">
            <h4 className="flex items-center gap-2 font-medium text-sm">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/50 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Live visitors
            </h4>
            <div className="flex items-baseline gap-2">
              <span className="font-semibold text-3xl tabular-nums tracking-tight">
                {count.format(total)}
              </span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  delta >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
                )}
              >
                {delta >= 0 ? "+" : "−"}
                {Math.abs(delta).toFixed(1)}%
              </span>
              <span className="text-muted-foreground text-xs">vs last hour</span>
            </div>
          </div>
          <div className="pointer-events-auto">
            <ViewSwitch onViewChange={setView} view={view} />
          </div>
        </div>
      </div>

      {/* Under the chart when narrow; a panel floating on its right when wide */}
      <div className="flex flex-col gap-2.5 border-t p-4 sm:p-5 @xl:absolute @xl:top-1/2 @xl:right-5 @xl:z-10 @xl:w-52 @xl:-translate-y-1/2 @xl:rounded-lg @xl:border @xl:bg-card/85 @xl:p-3.5 @xl:backdrop-blur-sm">
        <p className="text-muted-foreground text-xs">Top countries</p>
        <ul className="flex flex-col gap-2.5">
          {topCountries.map(([country, users]) => (
            <li className="flex flex-col gap-1" key={country}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate">{country}</span>
                <span className="font-medium tabular-nums">{count.format(users)}</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-[var(--chart-scale-04)] transition-[width] duration-500 ease-out"
                  style={{ width: \`\${(users / total) * 100}%\` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
`;

export const globeLiveVisitorsCard: Recipe = {
  id: "globe-live-visitors-card",
  title: "Live visitors card",
  category: "maps",
  description:
    "An analytics card: live user count, a slowly turning globe with pulsing city markers and zoom buttons, and the top countries underneath — or floating beside it on wide screens. Zooming in fills the whole card with the map.",
  look: "a bordered dashboard card. The header has a small green live dot and the title “Live visitors”, a large tabular number of users online now with a small green “+x.x%” and muted “vs last hour” beside it, and a compact Globe / Map segmented pill on the right. The globe fills the card edge to edge behind everything: the header floats over it on a soft fade of the card colour, and at rest the globe sits off-centre (left of the list on wide cards, below the header on narrow ones) and turns slowly on its own: countries are filled with a 5-step sequential scale by 30-day visitors, countries without data are hatched with fine diagonal lines over the muted tone, and there's no graticule or outline. Small foreground-coloured dots mark cities; every second or so a few cities gain or lose a user and those dots ripple once. The Globe / Map pill unrolls the globe into a flat map and back. A small −  / + / reset pill sits bottom-left; zooming in slides the globe to the centre and grows it to fill the whole card, under the floating header and list. Underneath the globe on narrow cards — or as a small bordered, slightly translucent panel floating on the right when the card is wider than ~576px — is a “Top countries” list: country name, live users, and a thin bar in the scale colour showing its share. No glows, no coloured background.",
  charts: [
    globeChart(
      LiveVisitorsCard,
      [
        "Wrap everything in an `@container relative overflow-hidden` card (`rounded-xl border bg-card`). The chart is the card's background; the header (live dot + title, a `text-3xl tabular-nums` count, a coloured delta and a Globe / Map segmented control) floats over its top edge on a `from-card` fade, with `pointer-events-none` except the control so the globe still drags underneath.",
        "Control the view from the header: keep `view` in state and pass `view` and `onViewChange` to `GlobeChart`, so the segmented control can live outside the chart.",
        'Use `GlobeChart` with `autoRotate={4}`, `clickToZoom` and `zoomEnabled`. Measure the card (a `ResizeObserver`) and pick a layout: wide = `aspectRatio="16 / 10"`, `globeSize={0.78}`, `globeOffset={[-0.16, 0.08]}`; narrow = `"1 / 1"`, `0.72`, `[0, 0.11]`. `globeOffset` parks the resting globe clear of the overlays and slides it back to the centre as you zoom, so by 1.5× (one zoom step) it fills the card.',
        "Add `<GlobeSphere />` and `<GlobeFeature getFeatureColor={…} getFeaturePattern={hasNoData} patternSpacing={1} />` — the pattern hatches countries without data.",
        'Render one `GlobeMarker` per city with `value={city.users}` and `pulse="onChange"` so a marker ripples whenever its live count changes; feed the cities from your realtime source (the sample jitters a few every 1.2 s).',
        'Add `GlobeTooltip` with `getFeatureValue`, `valueLabel="Visitors (30d)"` and `markerValueLabel="Online now"`, plus a `ZoomButtons` child (−, +, reset from `useGlobe()`) pinned bottom-left.',
        "Put the top-countries list (name, count, thin `--chart-scale-04` share bar) after the chart: in flow with a top border when narrow, and `@xl:absolute @xl:right-5 @xl:top-1/2` as a small `bg-card/85` bordered panel when wide.",
      ],
      LIVE_VISITORS_SOURCE
    ),
  ],
};

/* -------------------------------------------------------------------------- */
/* Unroll to map                                                              */
/* -------------------------------------------------------------------------- */

function ToolbarIcon({ kind }: { kind: "in" | "out" | "reset" }) {
  return (
    <svg
      aria-hidden="true"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={1.75}
      viewBox="0 0 16 16"
    >
      {kind === "reset" ? (
        <path d="M3 8a5 5 0 1 0 1.5-3.5M3 2.5v2.5h2.5" />
      ) : (
        <path d={kind === "in" ? "M3 8h10M8 3v10" : "M3 8h10"} />
      )}
    </svg>
  );
}

/** Custom toolbar overlaid on the chart, driven by `useGlobe`. */
function GlobeToolbar() {
  const {
    view,
    setView,
    zoom,
    zoomMin,
    zoomMax,
    zoomIn,
    zoomOut,
    resetZoom,
    isZoomed,
  } = useGlobe();
  const iconButton = cn(
    SEGMENT_BUTTON_CLASS,
    "px-0 text-muted-foreground hover:text-foreground"
  );
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex flex-wrap items-end justify-between gap-2 sm:inset-x-3 sm:bottom-3">
      <div className="pointer-events-auto">
        <ViewSwitch onViewChange={setView} view={view} />
      </div>
      <fieldset
        aria-label="Zoom"
        className={cn(SEGMENT_GROUP_CLASS, "pointer-events-auto items-center")}
      >
        <button
          aria-label="Zoom out"
          className={iconButton}
          disabled={zoom <= zoomMin + 0.001}
          onClick={() => zoomOut()}
          type="button"
        >
          <ToolbarIcon kind="out" />
        </button>
        <output
          aria-live="polite"
          className="min-w-10 text-center font-medium text-foreground text-xs tabular-nums"
        >
          {zoom.toFixed(1)}×
        </output>
        <button
          aria-label="Zoom in"
          className={iconButton}
          disabled={zoom >= zoomMax - 0.001}
          onClick={() => zoomIn()}
          type="button"
        >
          <ToolbarIcon kind="in" />
        </button>
        <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
        <button
          aria-label="Reset zoom"
          className={iconButton}
          disabled={!isZoomed}
          onClick={resetZoom}
          type="button"
        >
          <ToolbarIcon kind="reset" />
        </button>
      </fieldset>
    </div>
  );
}

function UnrollToMap() {
  const { worldData, names } = useGlobeWorld();
  const layer = useVisitorLayer(names);
  if (!worldData) {
    return <GlobeLoading aspectRatio="16 / 9" />;
  }
  return (
    <GlobeChart
      autoRotate={4}
      clickToZoom
      data={worldData}
      morph="unroll"
      zoomMax={8}
    >
      <GlobeSphere />
      <GlobeFeature
        getFeatureColor={layer.getFeatureColor}
        getFeaturePattern={layer.getFeaturePattern}
        patternSpacing={1}
      />
      {GLOBE_SAMPLE_CITIES.map((city) => (
        <GlobeMarker
          coordinates={city.coordinates}
          id={city.id}
          key={city.id}
          label={city.name}
          value={city.users}
        />
      ))}
      <GlobeTooltip
        getFeatureValue={layer.getFeatureValue}
        markerValueLabel="Online now"
        valueLabel="Visitors (30d)"
      />
      <GlobeToolbar />
    </GlobeChart>
  );
}

const UNROLL_SOURCE = `"use client";

import {
  GlobeChart,
  GlobeFeature,
  type GlobeFeatureData,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
  useGlobe,
} from "@/components/charts/globe";
import { cn } from "@/lib/utils";

${DATA_SOURCE}

const cities: { id: string; name: string; coordinates: [number, number]; users: number }[] = [
  { id: "new-york", name: "New York", coordinates: [-74.01, 40.71], users: 14 },
  { id: "london", name: "London", coordinates: [-0.13, 51.51], users: 10 },
  { id: "tokyo", name: "Tokyo", coordinates: [139.69, 35.69], users: 9 },
  { id: "bangalore", name: "Bangalore", coordinates: [77.59, 12.97], users: 8 },
  { id: "sydney", name: "Sydney", coordinates: [151.21, -33.87], users: 6 },
  { id: "sao-paulo", name: "São Paulo", coordinates: [-46.63, -23.55], users: 5 },
];

const group =
  "pointer-events-auto inline-flex items-center rounded-full border bg-background/80 p-0.5 backdrop-blur-sm";
const button =
  "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2.5 font-medium text-xs transition-colors disabled:pointer-events-none disabled:opacity-40 pointer-coarse:h-9 pointer-coarse:min-w-9";

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={1.75} viewBox="0 0 16 16">
      <path d={d} />
    </svg>
  );
}

/** Any child of GlobeChart can drive it through useGlobe(). */
function GlobeToolbar() {
  const { view, setView, zoom, zoomMin, zoomMax, zoomIn, zoomOut, resetZoom, isZoomed } =
    useGlobe();
  const iconButton = cn(button, "px-0 text-muted-foreground hover:text-foreground");
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex flex-wrap items-end justify-between gap-2 sm:inset-x-3 sm:bottom-3">
      <fieldset aria-label="Map view" className={group}>
        {(["globe", "flat"] as const).map((option) => (
          <button
            aria-pressed={option === view}
            className={cn(
              button,
              option === view ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            key={option}
            onClick={() => setView(option)}
            type="button"
          >
            {option === "globe" ? "Globe" : "Map"}
          </button>
        ))}
      </fieldset>
      {/* zoomIn / zoomOut / resetZoom work on the globe and on the flat map */}
      <fieldset aria-label="Zoom" className={group}>
        <button aria-label="Zoom out" className={iconButton} disabled={zoom <= zoomMin + 0.001} onClick={() => zoomOut()} type="button">
          <Icon d="M3 8h10" />
        </button>
        <output aria-live="polite" className="min-w-10 text-center font-medium text-xs tabular-nums">
          {zoom.toFixed(1)}×
        </output>
        <button aria-label="Zoom in" className={iconButton} disabled={zoom >= zoomMax - 0.001} onClick={() => zoomIn()} type="button">
          <Icon d="M3 8h10M8 3v10" />
        </button>
        <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
        <button aria-label="Reset zoom" className={iconButton} disabled={!isZoomed} onClick={resetZoom} type="button">
          <Icon d="M3 8a5 5 0 1 0 1.5-3.5M3 2.5v2.5h2.5" />
        </button>
      </fieldset>
    </div>
  );
}

export function UnrollToMap({ geojson }: { geojson: GeoJSON.FeatureCollection }) {
  return (
    <GlobeChart
      autoRotate={4}
      clickToZoom
      data={geojson}
      // Peel the sphere open from the back instead of cross-fading shapes
      morph="unroll"
      zoomMax={8}
    >
      <GlobeSphere />
      <GlobeFeature getFeatureColor={visitorColor} getFeaturePattern={hasNoData} patternSpacing={1} />
      {cities.map((city) => (
        <GlobeMarker
          coordinates={city.coordinates}
          id={city.id}
          key={city.id}
          label={city.name}
          value={city.users}
        />
      ))}
      <GlobeTooltip
        getFeatureValue={(feature) => visitors[nameOf(feature)]}
        markerValueLabel="Online now"
        valueLabel="Visitors (30d)"
      />
      <GlobeToolbar />
    </GlobeChart>
  );
}
`;

export const globeUnrollToMap: Recipe = {
  id: "globe-unroll-to-map",
  title: "Unroll to map",
  category: "maps",
  description:
    "A full-width globe that peels open into a flat map, with a custom toolbar built on useGlobe — view switch, zoom in and out, live zoom level and reset.",
  look: "a wide 16:9 globe on a soft muted sphere, turning slowly, countries filled with a 5-step sequential visitor scale and no-data countries hatched with fine diagonal lines. Small foreground dots mark cities. Along the bottom edge sits a toolbar of two small translucent pills: on the left a Globe / Map segmented switch; on the right zoom out, the current zoom level as “1.0×” in tabular figures, zoom in, a thin divider, and a reset button that's disabled until you zoom. Choosing Map unrolls the sphere from the back into a flat equirectangular map over ~1.4 s; the zoom buttons fly the camera in and out on either view and the readout updates. Clicking a country or city flies to it.",
  charts: [
    globeChart(
      UnrollToMap,
      [
        'Set `morph="unroll"` on `GlobeChart` so the globe peels open into the flat map instead of blending; keep `autoRotate={4}` and `clickToZoom`.',
        "Write a `GlobeToolbar` component and render it as the last child of `GlobeChart` — non-SVG children are overlaid on the chart and can call `useGlobe()`.",
        "In it, read `view`/`setView` for a Globe / Map segmented switch, and `zoom`, `zoomMin`, `zoomMax`, `zoomIn()`, `zoomOut()`, `resetZoom()` and `isZoomed` for the zoom group. Show `zoom.toFixed(1)` with `×` in `tabular-nums` between the buttons, and disable reset until `isZoomed`.",
        "Position the toolbar `absolute inset-x-2 bottom-2` with `pointer-events-none` on the row and `pointer-events-auto` on each pill, so drags between them still reach the globe; let it `flex-wrap` on narrow screens.",
        "Leave out `GlobeViewToggle` and `GlobeZoomControls` — the toolbar replaces both.",
      ],
      UNROLL_SOURCE
    ),
  ],
};

/* -------------------------------------------------------------------------- */
/* Where our customers are                                                    */
/* -------------------------------------------------------------------------- */

const CUSTOMER_HUBS: {
  id: string;
  label: string;
  coordinates: [number, number];
  customers: number;
}[] = [
  {
    id: "sf",
    label: "San Francisco",
    coordinates: [-122.42, 37.77],
    customers: 412,
  },
  {
    id: "nyc",
    label: "New York",
    coordinates: [-74.01, 40.71],
    customers: 368,
  },
  {
    id: "sao-paulo",
    label: "São Paulo",
    coordinates: [-46.63, -23.55],
    customers: 96,
  },
  {
    id: "london",
    label: "London",
    coordinates: [-0.13, 51.51],
    customers: 287,
  },
  { id: "lagos", label: "Lagos", coordinates: [3.38, 6.52], customers: 54 },
  {
    id: "bangalore",
    label: "Bangalore",
    coordinates: [77.59, 12.97],
    customers: 173,
  },
  { id: "tokyo", label: "Tokyo", coordinates: [139.69, 35.69], customers: 141 },
  {
    id: "sydney",
    label: "Sydney",
    coordinates: [151.21, -33.87],
    customers: 88,
  },
];

const LAND_FILL =
  "color-mix(in oklch, var(--muted-foreground) 30%, transparent)";

function CustomerGlobe() {
  const { worldData } = useGlobeWorld();
  if (!worldData) {
    return <GlobeLoading aspectRatio="16 / 9" />;
  }
  return (
    <GlobeChart
      ariaLabel="Customer locations"
      autoRotate={4}
      data={worldData}
      rotate={[20, -20]}
    >
      <GlobeSphere fill="transparent" stroke="var(--border)" />
      <GlobeGraticule step={[15, 15]} />
      <GlobeFeature fill={LAND_FILL} />
      {CUSTOMER_HUBS.map((hub) => (
        <GlobeMarker
          coordinates={hub.coordinates}
          id={hub.id}
          key={hub.id}
          label={hub.label}
          showLabel
          size={7}
          value={hub.customers}
        />
      ))}
      <GlobeTooltip markerValueLabel="Customers" />
    </GlobeChart>
  );
}

const CUSTOMER_SOURCE = `"use client";

import {
  GlobeChart,
  GlobeFeature,
  GlobeGraticule,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
} from "@/components/charts/globe";

const hubs: { id: string; label: string; coordinates: [number, number]; customers: number }[] = [
  { id: "sf", label: "San Francisco", coordinates: [-122.42, 37.77], customers: 412 },
  { id: "nyc", label: "New York", coordinates: [-74.01, 40.71], customers: 368 },
  { id: "sao-paulo", label: "São Paulo", coordinates: [-46.63, -23.55], customers: 96 },
  { id: "london", label: "London", coordinates: [-0.13, 51.51], customers: 287 },
  { id: "lagos", label: "Lagos", coordinates: [3.38, 6.52], customers: 54 },
  { id: "bangalore", label: "Bangalore", coordinates: [77.59, 12.97], customers: 173 },
  { id: "tokyo", label: "Tokyo", coordinates: [139.69, 35.69], customers: 141 },
  { id: "sydney", label: "Sydney", coordinates: [151.21, -33.87], customers: 88 },
];

export function CustomerGlobe({ geojson }: { geojson: GeoJSON.FeatureCollection }) {
  return (
    <GlobeChart ariaLabel="Customer locations" autoRotate={4} data={geojson} rotate={[20, -20]}>
      {/* Outline only: the page shows through the ocean */}
      <GlobeSphere fill="transparent" stroke="var(--border)" />
      <GlobeGraticule step={[15, 15]} />
      <GlobeFeature
        fill="color-mix(in oklch, var(--muted-foreground) 30%, transparent)"
      />
      {hubs.map((hub) => (
        <GlobeMarker
          coordinates={hub.coordinates}
          id={hub.id}
          key={hub.id}
          label={hub.label}
          // Name + count beside the dot; fades out over the horizon
          showLabel
          size={7}
          value={hub.customers}
        />
      ))}
      <GlobeTooltip markerValueLabel="Customers" />
    </GlobeChart>
  );
}
`;

export const globeCustomerLocations: Recipe = {
  id: "globe-customer-locations",
  title: "Where our customers are",
  category: "maps",
  description:
    "A quiet monochrome globe for a landing page — one land tone, a fine graticule and labelled markers that fade over the horizon.",
  look: "a monochrome globe with no colour scale: the sphere is just a thin border-coloured outline with the page showing through, a faint 15° graticule, and every country in one soft muted-foreground tone at about 30% with hairline borders in the background colour. Eight foreground dots mark customer hubs, each with its name and customer count written beside it (e.g. “London · 287”) in small medium-weight text with a background-coloured halo. The globe turns slowly on its own and can be dragged; markers and labels fade out as they rotate over the horizon. Hovering a marker shows a tooltip with its customer count. No hatch, no glow, no legend.",
  charts: [
    globeChart(
      CustomerGlobe,
      [
        'Make the sphere an outline: `<GlobeSphere fill="transparent" stroke="var(--border)" />`, then `<GlobeGraticule step={[15, 15]} />`.',
        'Fill every country the same: `<GlobeFeature fill="color-mix(in oklch, var(--muted-foreground) 30%, transparent)" />` — no `getFeatureColor`.',
        "Add one `GlobeMarker` per location with `showLabel`, `size={7}` and `value` set to the customer count, so each label reads “Name · count”.",
        'Keep `autoRotate={4}`, start at `rotate={[20, -20]}`, and add `GlobeTooltip` with `markerValueLabel="Customers"`. Leave out the view toggle and zoom controls.',
      ],
      CUSTOMER_SOURCE
    ),
  ],
};
