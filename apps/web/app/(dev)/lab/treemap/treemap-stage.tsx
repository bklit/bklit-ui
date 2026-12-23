"use client";

import { renderPatternPreset, TooltipBox } from "@bklitui/ui/charts";
import { useElementSize } from "@bklitui/ui/charts/chart-parent-size";
import { useReducedMotion } from "motion/react";
import {
  type CSSProperties,
  type KeyboardEvent,
  memo,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import type { LabConfig } from "./lab-config";
import { at } from "./layout/geometry";
import {
  type Hierarchy,
  isWithin,
  pathTo,
  type TreemapNode,
} from "./layout/hierarchy";
import { createSceneBuilder, type Scene, type SceneConfig } from "./scene";
import { StageEngine, type Transition } from "./stage-engine";
import { GROUP_PATTERNS, groupTone, nodeTones, type Tone } from "./tones";
import "./treemap.css";

const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

interface HoverState {
  index: number;
  x: number;
  y: number;
}

/** Hover lives outside React state: only the tooltip subscribes to it. */
function createHoverStore() {
  let state: HoverState | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (next: HoverState | null) => {
      state = next;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

type HoverStore = ReturnType<typeof createHoverStore>;

/** The child of the focused node that contains `index`. */
function branchOf(hierarchy: Hierarchy, focus: number, index: number) {
  let current = index;
  while (current > 0 && at(hierarchy.nodes, current).parent !== focus) {
    current = at(hierarchy.nodes, current).parent;
  }
  return current;
}

const percent = (share: number) => {
  const value = share * 100;
  return `${value.toFixed(value < 10 ? 1 : 0)}%`;
};

function StageTooltip({
  store,
  hierarchy,
  focus,
  tones,
  format,
  containerRef,
  size,
}: {
  store: HoverStore;
  hierarchy: Hierarchy;
  focus: number;
  tones: Tone[];
  format: (value: number) => string;
  containerRef: RefObject<HTMLDivElement | null>;
  size: { width: number; height: number };
}) {
  const hover = useSyncExternalStore(store.subscribe, store.get, () => null);
  // The panel fades out, so it needs its last content for a moment longer.
  const [last, setLast] = useState<HoverState | null>(null);
  if (hover && hover !== last) {
    setLast(hover);
  }
  const shown = hover ?? last;
  const node = shown ? hierarchy.nodes[shown.index] : undefined;
  if (!(shown && node)) {
    return null;
  }
  const parent = hierarchy.nodes[node.parent];
  const root = at(hierarchy.nodes, 0);
  const trail = pathTo(hierarchy, node)
    .slice(1, -1)
    .map((index) => at(hierarchy.nodes, index).name);
  const rows = [
    { label: "Value", value: format(node.value) },
    ...(parent && parent !== root
      ? [
          {
            label: `Share of ${parent.name}`,
            value: percent(node.value / parent.value),
          },
        ]
      : []),
    {
      label: node.parent === focus && parent === root ? "Share" : "Of total",
      value: percent(node.value / root.value),
    },
  ];
  return (
    <TooltipBox
      containerHeight={size.height}
      containerRef={containerRef}
      containerWidth={size.width}
      visible={hover !== null}
      x={shown.x}
      y={shown.y}
    >
      <div className="flex items-center gap-2 border-b px-3.5 py-2.5 text-sm">
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ background: at(tones, node.index).tone }}
        />
        <span className="font-medium text-chart-tooltip-foreground">
          {node.name}
        </span>
        {trail.length > 0 ? (
          <span className="text-chart-tooltip-muted">{trail.join(" / ")}</span>
        ) : null}
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 px-3.5 py-3 text-sm">
        {rows.map((row) => (
          <div className="contents" key={row.label}>
            <dt className="text-chart-tooltip-muted">{row.label}</dt>
            <dd className="text-right text-chart-tooltip-foreground tabular-nums">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </TooltipBox>
  );
}

/** Longest wait for web fonts before drawing with whatever is there. */
const FONT_PATIENCE_MS = 1000;

/** Text widths in the stage's own font, or null until fonts have loaded. */
function useTextMeasure(ref: RefObject<HTMLElement | null>, ready: boolean) {
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    const done = () => setFonts(true);
    document.fonts.ready.then(done);
    const timer = window.setTimeout(done, FONT_PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return useMemo(() => {
    if (!(ready && fonts)) {
      return null;
    }
    const context = document.createElement("canvas").getContext("2d");
    const family = ref.current
      ? getComputedStyle(ref.current).fontFamily
      : "sans-serif";
    const cache = new Map<string, number>();
    return (text: string, size: number, strong: boolean) => {
      // At the real size: the font has an optical size axis, so widths do not scale.
      const font = `${strong ? 560 : 450} ${size}px ${family}`;
      const key = `${font} ${text}`;
      let width = cache.get(key);
      if (width === undefined) {
        if (context) {
          context.font = font;
        }
        width = context?.measureText(text).width ?? text.length * size * 0.55;
        cache.set(key, width);
      }
      return width;
    };
  }, [ref, ready, fonts]);
}

const SCENE_KEYS = [
  "layout",
  "contour",
  "levels",
  "gap",
  "groupGap",
  "padding",
  "radius",
  "header",
  "boundary",
  "boundaryRadius",
  "relax",
  "bubblePadding",
  "smooth",
  "rings",
  "ringBy",
  "labels",
] as const satisfies readonly (keyof SceneConfig)[];

/** Settings that change the picture's structure morph; sliders apply at once. */
const MORPH_KEYS = [
  "layout",
  "contour",
  "levels",
  "header",
  "boundary",
  "ringBy",
] as const satisfies readonly (keyof SceneConfig)[];

interface Shown {
  scene: Scene;
  hierarchy: Hierarchy;
  morphKey: string;
  replay: number;
  width: number;
  height: number;
}

export interface StageProps {
  hierarchy: Hierarchy;
  config: LabConfig;
  focus: TreemapNode;
  format: (value: number) => string;
  label: string;
  onFocus?: (id: string) => void;
  onScene?: (scene: Scene) => void;
  /** Bump to play the entrance again. */
  replay?: number;
  /** Holds the last transition at this point (0 to 1). */
  scrub?: number | null;
  /** Group to highlight from outside, e.g. from the legend. */
  highlight?: number | null;
  className?: string;
}

const EDGE = 1;

export const TreemapStage = memo(function TreemapStage({
  hierarchy,
  config,
  focus,
  format,
  label,
  onFocus,
  onScene,
  replay = 0,
  scrub = null,
  highlight = null,
  className,
}: StageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const engineRef = useRef<StageEngine | null>(null);
  const shownRef = useRef<Shown | null>(null);
  const pointerRef = useRef("mouse");
  const [store] = useState(createHoverStore);
  const size = useElementSize(containerRef, 60);
  const measure = useTextMeasure(containerRef, size.width > 0);
  const reducedMotion = useReducedMotion() === true;
  const patternId = `treemap${useId().replaceAll(":", "")}`;

  // The layout part of the settings: everything else redraws without a layout.
  const sceneKey = JSON.stringify(
    Object.fromEntries(SCENE_KEYS.map((key) => [key, config[key]]))
  );
  const morphKey = JSON.stringify(MORPH_KEYS.map((key) => config[key]));
  const build = useMemo(
    () => measure && createSceneBuilder({ hierarchy, format, measure }),
    [hierarchy, format, measure]
  );
  const scene = useMemo(
    () =>
      build && size.width > 0 && size.height > 0
        ? build(focus, JSON.parse(sceneKey) as SceneConfig, {
            x: EDGE,
            y: EDGE,
            width: size.width - EDGE * 2,
            height: size.height - EDGE * 2,
          })
        : null,
    [build, focus, sceneKey, size.width, size.height]
  );

  const tones = useMemo(
    () => nodeTones(hierarchy, config.color, config.shade),
    [hierarchy, config.color, config.shade]
  );

  useBrowserLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    engineRef.current = new StageEngine(svg);
    return () => {
      engineRef.current?.stop();
      engineRef.current = null;
      shownRef.current = null;
    };
  }, []);

  useBrowserLayoutEffect(() => {
    const engine = engineRef.current;
    if (!(engine && scene)) {
      return;
    }
    const previous = shownRef.current;
    shownRef.current = {
      scene,
      hierarchy,
      morphKey,
      replay,
      width: size.width,
      height: size.height,
    };
    if (previous?.scene === scene && previous.replay === replay) {
      return;
    }
    let transition: Transition = { kind: "cut" };
    if (!previous || previous.replay !== replay) {
      transition = { kind: "enter", enter: config.enter };
    } else if (previous.scene.focus !== scene.focus) {
      transition = {
        kind: "zoom",
        from: previous.scene.focus,
        into: isWithin(hierarchy, scene.focus, previous.scene.focus),
      };
    } else if (
      previous.morphKey !== morphKey ||
      previous.hierarchy !== hierarchy
    ) {
      transition = { kind: "morph" };
    }
    if (transition.kind !== "cut") {
      store.set(null);
      clearHighlight(svgRef.current);
      engine.outline(-1);
    }
    engine.show(scene, transition, {
      duration: reducedMotion ? 0 : config.duration,
      stagger: config.stagger,
    });
    markCells(svgRef.current, hierarchy, scene);
    onScene?.(scene);
  }, [
    scene,
    replay,
    hierarchy,
    morphKey,
    reducedMotion,
    config.enter,
    config.duration,
    config.stagger,
    onScene,
    size.width,
    size.height,
    store,
  ]);

  useEffect(() => {
    if (scrub === null) {
      return;
    }
    const engine = engineRef.current;
    engine?.seek(scrub);
    return () => engine?.finish();
  }, [scrub]);

  const setHover = (next: HoverState | null) => {
    if (next?.index !== store.get()?.index) {
      highlightBranch(svgRef.current, hierarchy, focus.index, next?.index);
      engineRef.current?.outline(next?.index ?? -1);
    }
    store.set(next);
  };

  useEffect(() => {
    if (highlight === null) {
      return;
    }
    const svg = svgRef.current;
    highlightBranch(svg, hierarchy, focus.index, highlight);
    return () => clearHighlight(svg);
  }, [highlight, hierarchy, focus]);

  // Touch has no "leave": a tap anywhere else puts the chart back.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const inside = containerRef.current?.contains(event.target as Node);
      if (!inside && store.get()) {
        setHover(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [store, hierarchy, focus]);

  const cellAt = (target: EventTarget): number | null => {
    const cell = (target as Element).closest?.("[data-cell]");
    return cell ? Number(cell.getAttribute("data-cell")) : null;
  };

  const hoverAt = (index: number | null, clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (index === null || !rect) {
      setHover(null);
      return;
    }
    setHover({ index, x: clientX - rect.left, y: clientY - rect.top });
  };

  const drill = (index: number) => {
    const branch = at(hierarchy.nodes, branchOf(hierarchy, focus.index, index));
    if (branch.height > 0) {
      onFocus?.(branch.id);
    }
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const index = cellAt(event.target);
    if (event.key === "Escape" || event.key === "Backspace") {
      const parent = hierarchy.nodes[focus.parent];
      if (parent) {
        event.preventDefault();
        onFocus?.(parent.id);
      }
      return;
    }
    if (index === null || !scene) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      drill(index);
      return;
    }
    const step = ARROWS[event.key];
    if (step) {
      event.preventDefault();
      const next = nextInDirection(scene, index, step);
      const node = svgRef.current?.querySelector<SVGGElement>(
        `[data-cell="${next}"]`
      );
      node?.focus();
    }
  };

  const topographic =
    config.layout === "contour" && config.contour === "topographic";
  const bubbles = config.layout === "contour" && !topographic;
  const groupCount = Math.max(...tones.map((tone) => tone.group)) + 1;

  return (
    <div className={cn("relative", className)} ref={containerRef}>
      {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveElementInteractions: SVG cannot be a fieldset; handlers are delegated from the focusable cells */}
      <svg
        aria-label={label}
        className="treemap-stage"
        data-contours={bubbles ? "" : undefined}
        data-fill={config.fill}
        data-plates={config.plate ? "" : undefined}
        data-rings={topographic ? "" : undefined}
        onBlur={() => setHover(null)}
        onClick={(event) => {
          const index = cellAt(event.target);
          if (index === null) {
            return;
          }
          // First tap reads a cell, a second one on it opens the group.
          if (pointerRef.current === "touch" && store.get()?.index !== index) {
            hoverAt(index, event.clientX, event.clientY);
            return;
          }
          drill(index);
        }}
        onFocus={(event) => {
          const index = cellAt(event.target);
          const target = event.target as Element;
          if (index !== null && target.matches(":focus-visible")) {
            const box = target.getBoundingClientRect();
            hoverAt(index, box.x + box.width / 2, box.y + box.height / 2);
          }
        }}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          pointerRef.current = event.pointerType;
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") {
            setHover(null);
          }
        }}
        onPointerMove={(event) => {
          if (event.pointerType !== "touch") {
            hoverAt(cellAt(event.target), event.clientX, event.clientY);
          }
        }}
        ref={svgRef}
        role="group"
      >
        {config.fill === "pattern"
          ? Array.from({ length: groupCount }, (_, group) => {
              const color = groupTone(group, config.color);
              return (
                <g key={at(GROUP_PATTERNS, group % GROUP_PATTERNS.length)}>
                  {renderPatternPreset(
                    at(GROUP_PATTERNS, group % GROUP_PATTERNS.length),
                    `${patternId}-${group}`,
                    {
                      color,
                      opacity: 0.75,
                      tileBackground: ground(color),
                    }
                  )}
                </g>
              );
            })
          : null}
        <g>
          {hierarchy.nodes.map((node) =>
            node.height > 0 ? (
              <path
                className="treemap-group"
                data-group={node.index}
                key={node.id}
                style={
                  {
                    "--tone": groupTone(
                      at(tones, node.index).group,
                      config.color
                    ),
                  } as CSSProperties
                }
              />
            ) : null
          )}
        </g>
        <g>
          {hierarchy.nodes.map((node) =>
            node.parent < 0 ? null : (
              // biome-ignore lint/a11y/useSemanticElements: SVG has no native button
              <g
                aria-label={describe(hierarchy, node, format)}
                className="treemap-cell"
                data-cell={node.index}
                data-parent={node.parent}
                key={node.id}
                role="button"
                style={
                  {
                    display: "none",
                    "--tone": at(tones, node.index).tone,
                    "--texture": `url(#${patternId}-${at(tones, node.index).group})`,
                    "--texture-ground": ground(
                      groupTone(at(tones, node.index).group, config.color)
                    ),
                  } as CSSProperties
                }
                tabIndex={-1}
              >
                <path />
                <g />
                <CellText index={node.index} />
              </g>
            )
          )}
        </g>
        <g>
          {hierarchy.nodes.map((node) =>
            node.height > 0 && node.parent >= 0 ? (
              <CellText index={node.index} key={node.id} onStage />
            ) : null
          )}
        </g>
        <path className="treemap-hot" data-hot-outline="" />
      </svg>
      <StageTooltip
        containerRef={containerRef}
        focus={focus.index}
        format={format}
        hierarchy={hierarchy}
        size={size}
        store={store}
        tones={tones}
      />
    </div>
  );
});

/** Text slots the engine fills. A cell owns its text, so cells on top hide it. */
function CellText({ index, onStage }: { index: number; onStage?: boolean }) {
  return (
    <g
      className="treemap-label"
      data-header={onStage ? index : undefined}
      data-label={onStage ? undefined : index}
      style={{ display: "none" }}
    >
      <text />
      <text />
      <text />
    </g>
  );
}

const ground = (color: string) =>
  `color-mix(in oklab, ${color} 20%, var(--background))`;

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Closest cell in a direction, with sideways distance counting double. */
function nextInDirection(
  scene: Scene,
  index: number,
  [dx, dy]: readonly [number, number]
): number {
  const centre = (i: number) => {
    const box = scene.bounds.get(i);
    return box
      ? { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      : { x: 0, y: 0 };
  };
  const from = centre(index);
  let best = index;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const candidate of scene.cells.keys()) {
    const to = centre(candidate);
    const along = (to.x - from.x) * dx + (to.y - from.y) * dy;
    const across = Math.abs((to.x - from.x) * dy + (to.y - from.y) * dx);
    const score = along + across * 2;
    if (candidate !== index && along > 1 && score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

function describe(
  hierarchy: Hierarchy,
  node: TreemapNode,
  format: (value: number) => string
) {
  const parent = at(hierarchy.nodes, node.parent);
  return `${node.name}, ${format(node.value)}, ${percent(node.value / parent.value)} of ${parent.name}`;
}

/** Marks which cells open a group, and makes one of them the tab stop. */
function markCells(
  svg: SVGSVGElement | null,
  hierarchy: Hierarchy,
  scene: Scene
) {
  let stop = false;
  for (const cell of svg?.querySelectorAll("[data-cell]") ?? []) {
    const index = Number(cell.getAttribute("data-cell"));
    const visible = scene.cells.has(index);
    const branch = visible ? branchOf(hierarchy, scene.focus, index) : 0;
    cell.toggleAttribute(
      "data-drills",
      visible && at(hierarchy.nodes, branch).height > 0
    );
    cell.setAttribute("tabindex", visible && !stop ? "0" : "-1");
    stop ||= visible;
  }
}

function highlightBranch(
  svg: SVGSVGElement | null,
  hierarchy: Hierarchy,
  focus: number,
  index: number | undefined
) {
  if (index === undefined) {
    clearHighlight(svg);
    return;
  }
  const branch = branchOf(hierarchy, focus, index);
  for (const node of svg?.querySelectorAll("[data-cell], [data-header]") ??
    []) {
    const own = Number(
      node.getAttribute("data-cell") ?? node.getAttribute("data-header")
    );
    node.toggleAttribute("data-dim", !isWithin(hierarchy, own, branch));
  }
}

function clearHighlight(svg: SVGSVGElement | null) {
  for (const node of svg?.querySelectorAll("[data-dim]") ?? []) {
    node.removeAttribute("data-dim");
  }
}
