"use client";

import {
  CHART_SCALE_VARS,
  defaultChoroplethColors,
  renderPatternPreset,
} from "@bklitui/ui/charts";
import {
  type GeoPermissibleObjects,
  geoArea,
  geoCentroid,
  geoDistance,
  geoGraticule10,
  geoPath,
} from "d3-geo";
import type { Feature, Geometry, Polygon } from "geojson";
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  bucketIndex,
  GLOBE_SAMPLE_CITIES as CITIES,
  type GlobeSampleCity as City,
  countryVisitors,
  quantileThresholds,
} from "@/components/docs/globe-sample-data";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";
import { Button } from "@/components/ui/button";

import { ControlsPanel, SliderRow } from "./controls-panel";
import { buildDotField, drawDotField } from "./dot-globe";
import { DEFAULT_CONFIG, DOT_COLOR_VARS, type LabConfig } from "./lab-config";
import {
  angleDelta,
  buildProjection,
  type Camera,
  EASINGS,
  frameClipAngle,
  frameRotation,
  frameScale,
  IDLE_CAMERA,
  lerp,
  type MorphFrame,
} from "./projections";
import { surfaceGeometry, surfaceLattice } from "./surface-pattern";

const PADDING = 16;
const INITIAL_ROTATE: [number, number] = [-10, -25];
const SPHERE: GeoPermissibleObjects = { type: "Sphere" };
const GRATICULE = geoGraticule10();
const CLICK_SLOP_PX = 4;
const HORIZON_FADE_DEG = 6;
const PATTERN_PREFIX = "globe-lab-pattern";

type Focus = { kind: "country"; index: number } | { kind: "city"; id: string };

type HoverState =
  | { kind: "country"; index: number; x: number; y: number }
  | { kind: "city"; id: string; x: number; y: number };

interface ProgressTween {
  from: number;
  to: number;
  start: number;
  duration: number;
}

interface CameraTween {
  from: Camera;
  to: Camera;
  start: number;
  duration: number;
  /** How far the zoom dips mid-flight (0 = none). */
  dip: number;
}

interface CountryItem {
  feature: Feature<Geometry>;
  name: string;
  visitors: number | null;
  /** Largest polygon — what click-to-zoom centres and fits (mainland USA, not Alaska). */
  focusShape: GeoPermissibleObjects;
  centroid: [number, number];
}

function largestPolygon(feature: Feature<Geometry>): GeoPermissibleObjects {
  const { geometry } = feature;
  if (geometry.type !== "MultiPolygon") {
    return feature;
  }
  let best: Polygon | null = null;
  let bestArea = -1;
  for (const coordinates of geometry.coordinates) {
    const polygon: Polygon = { type: "Polygon", coordinates };
    const area = geoArea(polygon);
    if (area > bestArea) {
      bestArea = area;
      best = polygon;
    }
  }
  return best ?? feature;
}

/** Bucket colours: interpolate along the 5-step chart scale, or one hue. */
function bucketColors(config: LabConfig): string[] {
  const n = config.buckets;
  return Array.from({ length: n }, (_, b) => {
    const t = n === 1 ? 1 : b / (n - 1);
    if (config.palette === "single") {
      const pct = Math.round(lerp(22, 100, t));
      return `color-mix(in oklch, var(--chart-1) ${pct}%, var(--muted))`;
    }
    const pos = t * (CHART_SCALE_VARS.length - 1);
    const lo = Math.floor(pos);
    const frac = pos - lo;
    const loVar = CHART_SCALE_VARS[lo] ?? CHART_SCALE_VARS[0];
    if (frac < 0.01) {
      return loVar;
    }
    const hiVar = CHART_SCALE_VARS[lo + 1] ?? loVar;
    return `color-mix(in oklch, ${loVar} ${Math.round((1 - frac) * 100)}%, ${hiVar})`;
  });
}

function dotRadius(config: LabConfig, users: number): number {
  if (config.dotSizing === "fixed") {
    return config.dotRadius;
  }
  return Math.max(
    config.dotRadius * 0.7,
    Math.min(config.dotRadius * 3, config.dotRadius * Math.sqrt(users / 3))
  );
}

const compact = new Intl.NumberFormat("en", { notation: "compact" });

function easeCamera(tween: CameraTween, e: number): Camera {
  const { from, to } = tween;
  const zoom =
    Math.exp(lerp(Math.log(from.zoom), Math.log(to.zoom), e)) *
    (1 - tween.dip * 4 * e * (1 - e));
  return {
    lon: from.lon + angleDelta(from.lon, to.lon) * e,
    lat: lerp(from.lat, to.lat, e),
    zoom,
    weight: lerp(from.weight, to.weight, e),
  };
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: the lab page holds every control's state
export function GlobeUnrollLabClient() {
  const { worldData, isLoading } = useWorldDataStandalone();
  const [config, setConfig] = useState<LabConfig>(DEFAULT_CONFIG);
  const set = useCallback(
    <K extends keyof LabConfig>(key: K, value: LabConfig[K]) =>
      setConfig((c) => ({ ...c, [key]: value })),
    []
  );

  // `target` is what the toggle asks for; `progress` is where the frame is.
  const [target, setTarget] = useState<0 | 1>(0);
  const [progress, setProgress] = useState(0);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [cities, setCities] = useState<City[]>(() => [...CITIES]);
  const [pings, setPings] = useState<Record<string, number>>({});
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const sphereRef = useRef<SVGPathElement>(null);
  const outlineRef = useRef<SVGPathElement>(null);
  const graticuleRef = useRef<SVGPathElement>(null);
  const hatchRef = useRef<SVGPathElement>(null);
  const hatchCacheRef = useRef<{
    key: string;
    geometry: GeoPermissibleObjects;
  } | null>(null);
  const featureRefs = useRef<(SVGPathElement | null)[]>([]);
  const gridCanvasRef = useRef<HTMLCanvasElement>(null);
  const colorProbeRef = useRef<HTMLSpanElement>(null);
  const colorCacheRef = useRef(new Map<string, string>());
  // Dot grid colour/alpha per country, refreshed every render for the rAF loop.
  const gridPaintRef = useRef<{
    color: (index: number) => string;
    alpha: (index: number) => number;
    oceanAlpha: number;
  }>({ color: () => "var(--chart-1)", alpha: () => 1, oceanAlpha: 0 });
  const cityRefs = useRef(new Map<string, SVGGElement>());

  // Mutable frame state the rAF loop reads, so animation never re-renders React.
  const progressRef = useRef(0);
  const rotateRef = useRef<[number, number]>(INITIAL_ROTATE);
  const panRef = useRef(0);
  const cameraRef = useRef<Camera>(IDLE_CAMERA);
  const progressTweenRef = useRef<ProgressTween | null>(null);
  const cameraTweenRef = useRef<CameraTween | null>(null);
  const dragRef = useRef<{
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
    target: EventTarget | null;
  } | null>(null);
  const focusRef = useRef<Focus | null>(null);
  const configRef = useRef(config);
  const sizeRef = useRef(size);
  const citiesRef = useRef(cities);
  const dirtyRef = useRef(true);
  configRef.current = config;
  sizeRef.current = size;
  citiesRef.current = cities;
  focusRef.current = focus;

  const countries = useMemo<CountryItem[]>(
    () =>
      (worldData?.features ?? []).map((feature) => {
        const name = String(feature.properties?.name ?? "");
        const focusShape = largestPolygon(feature);
        return {
          feature,
          name,
          visitors: countryVisitors(name),
          focusShape,
          centroid: geoCentroid(focusShape) as [number, number],
        };
      }),
    [worldData]
  );
  const countriesRef = useRef(countries);
  countriesRef.current = countries;

  // Dot grid lattice on the sphere; rebuilt only when its shape changes.
  const dotField = useMemo(
    () =>
      config.render === "dots"
        ? buildDotField(
            countries.map((c) => c.feature),
            config.gridGap,
            config.gridLattice
          )
        : null,
    [countries, config.render, config.gridGap, config.gridLattice]
  );
  const dotFieldRef = useRef(dotField);
  dotFieldRef.current = dotField;

  const thresholds = useMemo(
    () =>
      quantileThresholds(
        countries.flatMap((c) => (c.visitors === null ? [] : [c.visitors])),
        config.buckets
      ),
    [countries, config.buckets]
  );
  const colors = useMemo(() => bucketColors(config), [config]);

  /** Which pattern group a value falls in ("nodata" or a bucket), if any. */
  const patternGroup = (visitors: number | null): string | null => {
    const { patternTarget } = config;
    if (visitors === null) {
      return patternTarget === "noData" || patternTarget === "all"
        ? "nodata"
        : null;
    }
    const b = bucketIndex(visitors, thresholds);
    const patterned =
      patternTarget === "all" ||
      (patternTarget === "topBucket" && b === config.buckets - 1);
    return patterned ? String(b) : null;
  };

  const groupColor = (group: string): string =>
    group === "nodata"
      ? "var(--muted-foreground)"
      : (colors[Number(group)] ?? "var(--muted)");

  const solidFill = (visitors: number | null): string =>
    visitors === null
      ? "var(--muted)"
      : (colors[bucketIndex(visitors, thresholds)] ?? "var(--muted)");

  /**
   * Country fill. Without `index` (the legend) patterned groups always use
   * the screen-space tile, which stands in for every anchor.
   */
  const fillFor = (visitors: number | null, index?: number): string => {
    const group = patternGroup(visitors);
    if (group === null) {
      return solidFill(visitors);
    }
    if (index === undefined || config.patternAnchor === "screen") {
      return `url(#${PATTERN_PREFIX}-${group})`;
    }
    if (config.patternAnchor === "follow") {
      return `url(#${PATTERN_PREFIX}-c${index})`;
    }
    // Surface: a tint under the projected hatch overlay.
    if (!config.patternTint) {
      return "var(--background)";
    }
    return group === "nodata"
      ? "var(--muted)"
      : `color-mix(in oklch, ${groupColor(group)} 30%, var(--background))`;
  };

  /** Patterned countries by group, for follow tiles and surface clips. */
  const patternGroups = useMemo(() => {
    const groups = new Map<string, number[]>();
    countries.forEach((item, index) => {
      const group = patternGroup(item.visitors);
      if (group !== null) {
        groups.set(group, [...(groups.get(group) ?? []), index]);
      }
    });
    return groups;
  }, [countries, thresholds, config.patternTarget, config.buckets]);
  const patternGroupsRef = useRef(patternGroups);
  patternGroupsRef.current = patternGroups;

  const liveByCountry = useMemo(() => {
    const map = new Map<string, number>();
    for (const city of cities) {
      map.set(city.country, (map.get(city.country) ?? 0) + city.users);
    }
    return map;
  }, [cities]);

  const labelledCities = useMemo(() => {
    if (config.dotLabels !== "top") {
      return new Set<string>();
    }
    return new Set(
      [...cities]
        .sort((a, b) => b.users - a.users)
        .slice(0, config.topLabels)
        .map((c) => c.id)
    );
  }, [cities, config.dotLabels, config.topLabels]);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) {
        return;
      }
      const { width, height } = entry.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const frameFor = useCallback(
    (p: number, camera: Camera = cameraRef.current): MorphFrame => ({
      mode: configRef.current.mode,
      flat: configRef.current.flat,
      progress: p,
      rotate: rotateRef.current,
      pan: panRef.current,
      camera,
      recentre: configRef.current.recentre,
      straightenFirst: configRef.current.straightenFirst,
      width: sizeRef.current.width,
      height: sizeRef.current.height,
      globeSize: configRef.current.globeSize,
      padding: PADDING,
    }),
    []
  );

  /** CSS colour (vars, color-mix) → a string canvas can paint, cached. */
  const resolveColor = useCallback((css: string): string => {
    const cache = colorCacheRef.current;
    const hit = cache.get(css);
    if (hit) {
      return hit;
    }
    const probe = colorProbeRef.current;
    if (!probe) {
      return "#888";
    }
    probe.style.color = css;
    const resolved = getComputedStyle(probe).color || "#888";
    cache.set(css, resolved);
    return resolved;
  }, []);

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one imperative pass over sphere, countries and dots
  const draw = useCallback(() => {
    const { width, height } = sizeRef.current;
    if (width === 0 || height === 0) {
      return;
    }
    const moving =
      progressTweenRef.current !== null ||
      cameraTweenRef.current !== null ||
      dragRef.current !== null;
    const frame = frameFor(progressRef.current);
    const projection = buildProjection(frame);
    // Coarser resampling while moving; full detail at rest.
    projection.precision(moving ? 0.8 : 0.3);
    const path = geoPath(projection).digits(1);
    const sphere = path(SPHERE) ?? "";
    sphereRef.current?.setAttribute("d", sphere);
    outlineRef.current?.setAttribute("d", sphere);
    graticuleRef.current?.setAttribute("d", path(GRATICULE) ?? "");
    const list = countriesRef.current;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const el = featureRefs.current[i];
      if (item && el) {
        el.setAttribute("d", path(item.feature) ?? "");
      }
    }

    const cfg = configRef.current;
    const field = dotFieldRef.current;
    if (cfg.render === "dots" && field) {
      const canvas = gridCanvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(width * dpr)) {
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const paint = gridPaintRef.current;
        drawDotField(
          ctx,
          field,
          projection,
          frame,
          {
            dotSize: cfg.gridDotSize,
            zoomDotSize: cfg.gridZoomDotSize,
            maxZoom: Math.max(cfg.maxZoom, cfg.cityZoom),
            ocean: cfg.gridOcean,
            oceanScale: cfg.gridOceanScale,
            foreshorten: cfg.gridForeshorten,
          },
          {
            colorFor: (index) => resolveColor(paint.color(index)),
            alphaFor: paint.alpha,
            oceanColor: resolveColor("var(--chart-scale-01)"),
            oceanAlpha: paint.oceanAlpha,
          }
        );
      }
    }
    if (
      cfg.render === "fill" &&
      cfg.patternTarget !== "none" &&
      cfg.patternAnchor === "surface"
    ) {
      // On-surface hatching: lon/lat lattice through the same projection.
      const cam = cameraRef.current;
      const { spacing, window } = surfaceLattice(
        cfg.surfaceSpacing,
        cam.zoom,
        cfg.surfaceRefine,
        [cam.lon, cam.lat]
      );
      const key = `${cfg.surfaceStyle}|${spacing}|${window.lon0}|${window.lon1}|${window.lat0}|${window.lat1}`;
      if (hatchCacheRef.current?.key !== key) {
        hatchCacheRef.current = {
          key,
          geometry: surfaceGeometry(cfg.surfaceStyle, spacing, window),
        };
      }
      const hatchPath =
        cfg.surfaceStyle === "dots"
          ? geoPath(projection).digits(1).pointRadius(cfg.surfaceStroke)
          : path;
      hatchRef.current?.setAttribute(
        "d",
        hatchPath(hatchCacheRef.current.geometry) ?? ""
      );
    } else if (
      cfg.render === "fill" &&
      cfg.patternTarget !== "none" &&
      cfg.patternAnchor === "follow"
    ) {
      // Follow: pin each country's tile origin to its projected centre.
      const scale = cfg.followScale ? cameraRef.current.zoom : 1;
      for (const indices of patternGroupsRef.current.values()) {
        for (const index of indices) {
          const item = list[index];
          const tile = document.getElementById(`${PATTERN_PREFIX}-c${index}`);
          const point = item ? projection(item.centroid) : null;
          if (tile && point) {
            tile.setAttribute(
              "patternTransform",
              `translate(${point[0].toFixed(1)} ${point[1].toFixed(1)}) scale(${scale.toFixed(3)})`
            );
          }
        }
      }
    }

    // Dots: place, and fade out as they cross the globe's horizon.
    const cap = frameClipAngle(frame);
    const [rl, rp] = frameRotation(frame);
    const centre: [number, number] = [-rl, -rp];
    for (const city of citiesRef.current) {
      const el = cityRefs.current.get(city.id);
      if (!el) {
        continue;
      }
      let opacity = 1;
      if (cap !== null) {
        const distance =
          (geoDistance(city.coordinates, centre) * 180) / Math.PI;
        opacity = Math.max(0, Math.min(1, (cap - distance) / HORIZON_FADE_DEG));
      }
      const point = projection(city.coordinates);
      if (!point || opacity <= 0) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("opacity", opacity.toFixed(3));
      el.setAttribute(
        "transform",
        `translate(${point[0].toFixed(1)},${point[1].toFixed(1)})`
      );
    }
  }, [frameFor, resolveColor]);

  // Config / size / data changes re-draw on the next frame.
  useEffect(() => {
    if (config && size && countries && cities) {
      dirtyRef.current = true;
    }
  }, [config, size, countries, cities, hover, focus]);

  // Theme or palette changes: re-resolve canvas colours.
  useEffect(() => {
    if (config) {
      colorCacheRef.current.clear();
    }
  }, [config]);

  // One rAF loop: tween progress + camera, auto-spin, draw when something moved.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastReported = -1;
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one rAF step: progress, camera, spin, draw
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const cfg = configRef.current;

      const tween = progressTweenRef.current;
      if (tween) {
        const t = Math.min(1, (now - tween.start) / tween.duration);
        progressRef.current =
          tween.from + (tween.to - tween.from) * EASINGS[cfg.easing](t);
        if (t >= 1) {
          progressRef.current = tween.to;
          progressTweenRef.current = null;
        }
        dirtyRef.current = true;
      }

      const camTween = cameraTweenRef.current;
      if (camTween) {
        const t = Math.min(1, (now - camTween.start) / camTween.duration);
        cameraRef.current = easeCamera(camTween, EASINGS[cfg.zoomEasing](t));
        if (t >= 1) {
          cameraRef.current = camTween.to;
          cameraTweenRef.current = null;
        }
        dirtyRef.current = true;
      }

      // Spin only on the free globe: not zoomed, not dragging.
      if (
        cfg.spin &&
        !dragRef.current &&
        cameraRef.current.weight === 0 &&
        progressRef.current < 0.5
      ) {
        const [lambda, phi] = rotateRef.current;
        rotateRef.current = [lambda + (cfg.spinDegPerSec * dt) / 1000, phi];
        dirtyRef.current = true;
      }

      if (dirtyRef.current) {
        dirtyRef.current = false;
        draw();
        // Mirror progress into React at a coarse step for the readout/slider.
        const rounded = Math.round(progressRef.current * 100) / 100;
        if (rounded !== lastReported) {
          lastReported = rounded;
          setProgress(rounded);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  // Simulated live traffic: a few cities gain or lose a user every beat.
  useEffect(() => {
    if (!config.liveJitter) {
      return;
    }
    const id = window.setInterval(() => {
      const bumped: string[] = [];
      const next = citiesRef.current.map((city) => {
        if (Math.random() > 0.08) {
          return city;
        }
        const up = Math.random() < 0.6;
        if (up) {
          bumped.push(city.id);
        }
        return { ...city, users: Math.max(1, city.users + (up ? 1 : -1)) };
      });
      setCities(next);
      if (bumped.length > 0) {
        setPings((prev) => {
          const counts = { ...prev };
          for (const cityId of bumped) {
            counts[cityId] = (counts[cityId] ?? 0) + 1;
          }
          return counts;
        });
      }
    }, 1200);
    return () => window.clearInterval(id);
  }, [config.liveJitter]);

  /** Zoom that fits `shape` in the frame once the morph reaches `atProgress`. */
  const fitZoom = useCallback(
    (
      shape: GeoPermissibleObjects,
      centroid: [number, number],
      atProgress: number
    ) => {
      const cfg = configRef.current;
      const { width, height } = sizeRef.current;
      const projection = buildProjection(
        frameFor(atProgress, {
          lon: centroid[0],
          lat: centroid[1],
          zoom: 1,
          weight: 1,
        })
      );
      const [[x0, y0], [x1, y1]] = geoPath(projection).bounds(shape);
      const w = Math.max(1, x1 - x0);
      const h = Math.max(1, y1 - y0);
      const k = Math.min(
        (width * (1 - 2 * cfg.zoomPadding)) / w,
        (height * (1 - 2 * cfg.zoomPadding)) / h
      );
      return Math.max(1, Math.min(cfg.maxZoom, k));
    },
    [frameFor]
  );

  const cameraFor = useCallback(
    (next: Focus, atProgress: number): Camera | null => {
      if (next.kind === "city") {
        const city = citiesRef.current.find((c) => c.id === next.id);
        if (!city) {
          return null;
        }
        const [lon, lat] = city.coordinates;
        return { lon, lat, zoom: configRef.current.cityZoom, weight: 1 };
      }
      const item = countriesRef.current[next.index];
      if (!item) {
        return null;
      }
      const [lon, lat] = item.centroid;
      return {
        lon,
        lat,
        zoom: fitZoom(item.focusShape, item.centroid, atProgress),
        weight: 1,
      };
    },
    [fitZoom]
  );

  const flyCamera = useCallback((to: Camera, duration: number) => {
    const current = cameraRef.current;
    // From the free view, start at the destination so only weight + zoom move.
    const from =
      current.weight === 0 ? { ...to, zoom: current.zoom, weight: 0 } : current;
    const travel =
      from.weight > 0 && to.weight > 0
        ? Math.min(
            1,
            (geoDistance([from.lon, from.lat], [to.lon, to.lat]) * 180) /
              Math.PI /
              60
          )
        : 0;
    cameraTweenRef.current = {
      from,
      to,
      start: performance.now(),
      duration,
      dip: configRef.current.flyArc * 0.75 * travel,
    };
  }, []);

  const unfocus = useCallback(() => {
    if (!focusRef.current) {
      return;
    }
    // Keep looking where the camera is now, then zoom back out from there.
    const cam = cameraRef.current;
    const [r0, r1] = rotateRef.current;
    const lambda = r0 + angleDelta(r0, -cam.lon) * cam.weight;
    const phi = lerp(r1, -cam.lat, cam.weight);
    rotateRef.current = [lambda, phi];
    panRef.current = configRef.current.recentre ? lambda : 0;
    // The free view now equals the focus view, so weight can ease to 0
    // (which also releases the flat map's latitude shift) without a jump.
    cameraTweenRef.current = {
      from: cam,
      to: { ...cam, zoom: 1, weight: 0 },
      start: performance.now(),
      duration: configRef.current.zoomDurationMs,
      dip: 0,
    };
    focusRef.current = null;
    setFocus(null);
  }, []);

  const focusOn = useCallback(
    (next: Focus) => {
      const current = focusRef.current;
      const same =
        current !== null &&
        ((current.kind === "city" &&
          next.kind === "city" &&
          current.id === next.id) ||
          (current.kind === "country" &&
            next.kind === "country" &&
            current.index === next.index));
      if (same) {
        unfocus();
        return;
      }
      const atProgress = progressTweenRef.current?.to ?? progressRef.current;
      const camera = cameraFor(next, atProgress);
      if (!camera) {
        return;
      }
      focusRef.current = next;
      setFocus(next);
      flyCamera(camera, configRef.current.zoomDurationMs);
    },
    [cameraFor, flyCamera, unfocus]
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        unfocus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unfocus]);

  // Turning click-to-zoom off releases any focus.
  useEffect(() => {
    if (!config.clickToZoom) {
      unfocus();
    }
  }, [config.clickToZoom, unfocus]);

  const animateTo = useCallback(
    (to: 0 | 1) => {
      setTarget(to);
      const from = progressRef.current;
      if (from === to) {
        return;
      }
      // Interruptible: a reversal mid-flight runs for the remaining distance.
      const duration = configRef.current.durationMs * Math.abs(to - from);
      progressTweenRef.current = {
        from,
        to,
        start: performance.now(),
        duration,
      };
      // Zoomed in? Re-fit the focus for the view we're heading to.
      const current = focusRef.current;
      if (current) {
        const camera = cameraFor(current, to);
        if (camera) {
          cameraTweenRef.current = {
            from: cameraRef.current,
            to: camera,
            start: performance.now(),
            duration,
            dip: 0,
          };
        }
      }
    },
    [cameraFor]
  );

  const scrub = useCallback((value: number) => {
    progressTweenRef.current = null;
    progressRef.current = value;
    setTarget(value >= 0.5 ? 1 : 0);
    dirtyRef.current = true;
  }, []);

  const replay = useCallback(() => {
    const to = target === 1 ? 0 : 1;
    progressRef.current = target;
    animateTo(to);
  }, [animateTo, target]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const downTarget = event.target;
    // Overlay controls (reset zoom) keep their own clicks.
    if (downTarget instanceof Element && downTarget.closest("button")) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      target: downTarget,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    if (
      !drag.moved &&
      Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) <
        CLICK_SLOP_PX
    ) {
      return;
    }
    if (!drag.moved) {
      drag.moved = true;
      setDragging(true);
      setHover(null);
    }
    const degPerPx = 180 / Math.PI / frameScale(frameFor(progressRef.current));
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;

    if (cameraRef.current.weight > 0.5) {
      // Zoomed in: drag moves the camera's focus.
      cameraTweenRef.current = null;
      const cam = cameraRef.current;
      cameraRef.current = {
        ...cam,
        lon: cam.lon - dx * degPerPx,
        lat: Math.max(-80, Math.min(80, cam.lat + dy * degPerPx)),
      };
    } else if (progressRef.current >= 0.5) {
      // Flat side: scroll longitude (wraps forever).
      panRef.current += dx * degPerPx;
    } else {
      const [lambda, phi] = rotateRef.current;
      rotateRef.current = [
        lambda + dx * degPerPx,
        Math.max(-80, Math.min(80, phi - dy * degPerPx)),
      ];
    }
    dirtyRef.current = true;
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    dirtyRef.current = true;
    if (!drag || drag.moved || !configRef.current.clickToZoom) {
      return;
    }
    const el = drag.target instanceof Element ? drag.target : null;
    const cityEl = el?.closest("[data-city]");
    const countryEl = el?.closest("[data-country]");
    if (cityEl) {
      focusOn({ kind: "city", id: cityEl.getAttribute("data-city") ?? "" });
    } else if (countryEl) {
      focusOn({
        kind: "country",
        index: Number(countryEl.getAttribute("data-country")),
      });
    } else {
      unfocus();
    }
  };

  const hoverCountry = (event: ReactPointerEvent<Element>, index: number) => {
    const stage = stageRef.current?.getBoundingClientRect();
    if (dragRef.current?.moved || !stage) {
      return;
    }
    setHover({
      kind: "country",
      index,
      x: event.clientX - stage.left,
      y: event.clientY - stage.top,
    });
  };

  const hoverCity = (event: ReactPointerEvent<Element>, id: string) => {
    const stage = stageRef.current?.getBoundingClientRect();
    if (dragRef.current?.moved || !stage) {
      return;
    }
    setHover({
      kind: "city",
      id,
      x: event.clientX - stage.left,
      y: event.clientY - stage.top,
    });
  };

  const copyConfig = () => {
    navigator.clipboard
      ?.writeText(JSON.stringify(config, null, 2))
      .catch(() => undefined);
  };

  const focusedCountry =
    focus?.kind === "country" ? (countries[focus.index]?.name ?? null) : null;
  const focusedCityCountry =
    focus?.kind === "city"
      ? (cities.find((c) => c.id === focus.id)?.country ?? null)
      : null;
  const hoveredCountry =
    hover?.kind === "country" ? countries[hover.index] : undefined;
  const hoveredCity =
    hover?.kind === "city" ? cities.find((c) => c.id === hover.id) : undefined;
  const dotColor = DOT_COLOR_VARS[config.dotColor];
  const spotlight = focusedCountry ?? focusedCityCountry;

  const countryOpacity = (name: string): number => {
    if (config.dimOthers && spotlight) {
      return name === spotlight ? 1 : config.fadedOpacity;
    }
    if (hoveredCountry) {
      return hoveredCountry.name === name ? 1 : config.fadedOpacity;
    }
    return 1;
  };

  const gridColor = (index: number): string => {
    if (config.gridColor === "single") {
      return "var(--chart-1)";
    }
    if (config.gridColor === "regions") {
      return (
        defaultChoroplethColors[index % defaultChoroplethColors.length] ??
        "var(--chart-1)"
      );
    }
    return solidFill(countries[index]?.visitors ?? null);
  };

  const edgeFade = Math.min(45, Math.max(0, config.gridEdgeFade));

  gridPaintRef.current = {
    color: gridColor,
    alpha: (index) => countryOpacity(countries[index]?.name ?? ""),
    oceanAlpha:
      config.gridHideOceanOnFocus && focus ? 0 : config.gridOceanOpacity,
  };

  const edgeMask =
    edgeFade > 0
      ? `linear-gradient(to right, transparent, black ${edgeFade}%, black ${100 - edgeFade}%, transparent), linear-gradient(to bottom, transparent, black ${edgeFade}%, black ${100 - edgeFade}%, transparent)`
      : undefined;

  const patternDefs = useMemo(() => {
    if (config.patternTarget === "none") {
      return null;
    }
    const options = {
      scale: config.patternScale,
      strokeWidth: config.patternStroke,
    };
    const tileFor = (group: string, id: string) =>
      group === "nodata"
        ? renderPatternPreset(config.patternPreset, id, {
            ...options,
            color: "var(--muted-foreground)",
            opacity: 0.45,
            tileBackground: config.patternTint ? "var(--muted)" : undefined,
          })
        : renderPatternPreset(config.patternPreset, id, {
            ...options,
            color: colors[Number(group)],
            tileBackground: config.patternTint
              ? `color-mix(in oklch, ${colors[Number(group)]} 30%, transparent)`
              : undefined,
          });
    const groups = ["nodata", ...colors.map((_, b) => String(b))];
    return (
      <>
        {/* Screen-space tiles: the "screen" anchor, and the legend swatches. */}
        {groups.map((group) => (
          <g key={group}>{tileFor(group, `${PATTERN_PREFIX}-${group}`)}</g>
        ))}
        {config.patternAnchor === "follow" &&
          [...patternGroups].flatMap(([group, indices]) =>
            indices.map((index) => (
              <g key={index}>{tileFor(group, `${PATTERN_PREFIX}-c${index}`)}</g>
            ))
          )}
        {config.patternAnchor === "surface" && (
          <defs>
            <path id={`${PATTERN_PREFIX}-hatch`} ref={hatchRef} />
            {[...patternGroups].map(([group, indices]) => (
              <clipPath id={`${PATTERN_PREFIX}-clip-${group}`} key={group}>
                {indices.map((index) => (
                  <use
                    href={`#${PATTERN_PREFIX}-country-${index}`}
                    key={index}
                  />
                ))}
              </clipPath>
            ))}
          </defs>
        )}
      </>
    );
  }, [colors, config, patternGroups]);

  const surfaceOverlay =
    config.render === "fill" &&
    config.patternTarget !== "none" &&
    config.patternAnchor === "surface"
      ? [...patternGroups.keys()].map((group) => {
          const color = groupColor(group);
          const dotsStyle = config.surfaceStyle === "dots";
          return (
            <g
              clipPath={`url(#${PATTERN_PREFIX}-clip-${group})`}
              key={group}
              opacity={
                (group === "nodata" ? 0.45 : 1) *
                (config.dimOthers && spotlight ? 0.4 : 1)
              }
              pointerEvents="none"
            >
              <use
                fill={dotsStyle ? color : "none"}
                href={`#${PATTERN_PREFIX}-hatch`}
                stroke={dotsStyle ? "none" : color}
                strokeLinecap="round"
                strokeWidth={config.surfaceStroke}
              />
            </g>
          );
        })
      : null;

  const showTooltip =
    hover !== null && !dragging && (hoveredCountry || hoveredCity);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-xl">Globe unroll lab</h1>
        <p className="max-w-2xl text-muted-foreground text-sm">
          Toggle between an orthographic globe and a flat choropleth. Each frame
          is a custom d3 raw projection between the two. Drag to rotate (or
          scroll longitude on the map); click a country or city to zoom.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-3 lg:sticky lg:top-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* biome-ignore lint/a11y/useSemanticElements: toggle pair, not a fieldset */}
            <div
              aria-label="View"
              className="inline-flex rounded-lg border p-0.5"
              role="group"
            >
              <Button
                aria-pressed={target === 0}
                onClick={() => animateTo(0)}
                size="sm"
                variant={target === 0 ? "secondary" : "ghost"}
              >
                Globe
              </Button>
              <Button
                aria-pressed={target === 1}
                onClick={() => animateTo(1)}
                size="sm"
                variant={target === 1 ? "secondary" : "ghost"}
              >
                Map
              </Button>
            </div>
            <Button onClick={replay} size="sm" variant="outline">
              Replay
            </Button>
            <span className="ml-auto font-mono text-muted-foreground text-xs tabular-nums">
              progress {progress.toFixed(2)}
            </span>
          </div>

          <div
            className="relative aspect-[16/9] w-full touch-none select-none overflow-hidden rounded-xl border bg-background"
            onPointerCancel={onPointerUp}
            onPointerDown={onPointerDown}
            onPointerLeave={() => setHover(null)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            ref={stageRef}
            style={{ cursor: dragging ? "grabbing" : "grab" }}
          >
            <span aria-hidden="true" className="hidden" ref={colorProbeRef} />
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
                Loading map data…
              </div>
            )}
            {!(isLoading || worldData) && (
              <div className="absolute inset-0 flex items-center justify-center text-destructive text-sm">
                Failed to load map data
              </div>
            )}
            <svg
              aria-label="World map"
              className="absolute inset-0 size-full"
              height={size.height}
              role="img"
              width={size.width}
            >
              {patternDefs}
              <path
                fill={config.sphereFill ? "var(--muted)" : "transparent"}
                fillOpacity={0.5}
                ref={sphereRef}
              />
              {config.graticule && (
                <path
                  fill="none"
                  pointerEvents="none"
                  ref={graticuleRef}
                  stroke="var(--border)"
                  strokeWidth={0.5}
                />
              )}
              <g
                stroke="var(--background)"
                strokeWidth={config.render === "dots" ? 0 : config.borderWidth}
              >
                {countries.map((item, index) => (
                  <path
                    className="transition-[fill-opacity] duration-200"
                    data-country={index}
                    fill={
                      config.render === "dots"
                        ? "transparent"
                        : fillFor(item.visitors, index)
                    }
                    fillOpacity={countryOpacity(item.name)}
                    id={`${PATTERN_PREFIX}-country-${index}`}
                    key={item.name || index}
                    onPointerMove={(event) => hoverCountry(event, index)}
                    ref={(el) => {
                      featureRefs.current[index] = el;
                      if (el) {
                        dirtyRef.current = true;
                      }
                    }}
                  />
                ))}
              </g>
              {surfaceOverlay}
              {config.outline && (
                <path
                  fill="none"
                  pointerEvents="none"
                  ref={outlineRef}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
              )}
            </svg>
            {config.render === "dots" && (
              <canvas
                className="pointer-events-none absolute inset-0 size-full"
                ref={(el) => {
                  gridCanvasRef.current = el;
                  if (el) {
                    dirtyRef.current = true;
                  }
                }}
                style={{
                  maskImage: edgeMask,
                  maskComposite: "intersect",
                  WebkitMaskImage: edgeMask,
                  WebkitMaskComposite: "source-in",
                }}
              />
            )}
            {/* Top layer: city dots above the dot grid canvas. */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 size-full"
              height={size.height}
              width={size.width}
            >
              {config.dots &&
                cities.map((city) => {
                  const r = dotRadius(config, city.users);
                  const showLabel =
                    config.dotLabels === "top"
                      ? labelledCities.has(city.id)
                      : config.dotLabels === "hover" &&
                        hoveredCity?.id === city.id;
                  const ping = pings[city.id] ?? 0;
                  return (
                    <g
                      className="pointer-events-auto cursor-pointer"
                      data-city={city.id}
                      key={city.id}
                      onPointerMove={(event) => {
                        event.stopPropagation();
                        hoverCity(event, city.id);
                      }}
                      ref={(el) => {
                        if (el) {
                          cityRefs.current.set(city.id, el);
                          dirtyRef.current = true;
                        } else {
                          cityRefs.current.delete(city.id);
                        }
                      }}
                      visibility="hidden"
                    >
                      {config.dotPulse === "always" && (
                        <circle
                          className="origin-center animate-ping [transform-box:fill-box]"
                          fill={dotColor}
                          opacity={0.35}
                          r={r}
                          style={{
                            animationDelay: `${(city.id.length * 173) % 1000}ms`,
                          }}
                        />
                      )}
                      {config.dotPulse === "onChange" && ping > 0 && (
                        <circle
                          className="origin-center animate-[ping_1s_cubic-bezier(0,0,0.2,1)_1_forwards] [transform-box:fill-box]"
                          fill={dotColor}
                          key={ping}
                          opacity={0.45}
                          r={r}
                        />
                      )}
                      {/* Larger invisible hit target */}
                      <circle fill="transparent" r={Math.max(8, r + 4)} />
                      <circle
                        fill={dotColor}
                        r={r}
                        stroke="var(--background)"
                        strokeWidth={1}
                      />
                      {showLabel && (
                        <text
                          className="font-medium"
                          fill="var(--foreground)"
                          fontSize={11}
                          paintOrder="stroke"
                          pointerEvents="none"
                          stroke="var(--background)"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          x={r + 5}
                          y={4}
                        >
                          {city.name} · {city.users}
                        </text>
                      )}
                    </g>
                  );
                })}
            </svg>

            {focus && (
              <Button
                className="absolute top-3 right-3"
                onClick={unfocus}
                size="xs"
                variant="secondary"
              >
                Reset zoom · Esc
              </Button>
            )}

            {config.legend && countries.length > 0 && (
              <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 rounded-md border bg-background/80 px-2 py-1.5 text-[11px] backdrop-blur-sm">
                <span className="text-muted-foreground">Visitors (30d)</span>
                {colors.map((_, b) => {
                  const lo = b === 0 ? 0 : (thresholds[b - 1] ?? 0);
                  const hi = thresholds[b];
                  return (
                    <span className="flex items-center gap-1.5" key={b}>
                      <svg aria-hidden="true" height={10} width={14}>
                        <rect
                          fill={
                            config.render === "dots"
                              ? solidFill(Math.max(1, lo))
                              : fillFor(Math.max(1, lo))
                          }
                          height={10}
                          rx={2}
                          width={14}
                        />
                      </svg>
                      <span className="font-mono tabular-nums">
                        {hi === undefined
                          ? `${compact.format(lo)}+`
                          : `${compact.format(lo)}–${compact.format(hi)}`}
                      </span>
                    </span>
                  );
                })}
                <span className="flex items-center gap-1.5">
                  <svg aria-hidden="true" height={10} width={14}>
                    <rect
                      fill={
                        config.render === "dots"
                          ? solidFill(null)
                          : fillFor(null)
                      }
                      height={10}
                      rx={2}
                      width={14}
                    />
                  </svg>
                  <span>No data</span>
                </span>
              </div>
            )}

            {showTooltip && (
              <div
                className="pointer-events-none absolute z-10 rounded-md border bg-popover px-2 py-1 text-popover-foreground text-xs shadow-sm"
                style={{ left: hover.x + 12, top: hover.y + 12 }}
              >
                {hoveredCity ? (
                  <>
                    <div className="font-medium">{hoveredCity.name}</div>
                    <div className="text-muted-foreground">
                      <span className="font-mono text-foreground tabular-nums">
                        {hoveredCity.users}
                      </span>{" "}
                      users online · {hoveredCity.country}
                    </div>
                  </>
                ) : (
                  hoveredCountry && (
                    <>
                      <div className="font-medium">{hoveredCountry.name}</div>
                      <div className="font-mono text-muted-foreground tabular-nums">
                        {hoveredCountry.visitors === null
                          ? "No data"
                          : `${hoveredCountry.visitors.toLocaleString()} visitors`}
                      </div>
                      {(liveByCountry.get(hoveredCountry.name) ?? 0) > 0 && (
                        <div className="text-muted-foreground">
                          <span className="font-mono text-foreground tabular-nums">
                            {liveByCountry.get(hoveredCountry.name)}
                          </span>{" "}
                          online now
                        </div>
                      )}
                    </>
                  )
                )}
              </div>
            )}
          </div>

          <SliderRow
            format={(v) => v.toFixed(2)}
            label="Scrub (0 globe → 1 map)"
            max={1}
            min={0}
            onChange={scrub}
            step={0.01}
            value={progress}
          />
        </div>

        <ControlsPanel
          config={config}
          onCopy={copyConfig}
          onReset={() => setConfig(DEFAULT_CONFIG)}
          set={set}
        />
      </div>
    </>
  );
}
