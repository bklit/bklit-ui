"use client";

import {
  Fragment,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { PillPicker } from "../regression/lab-controls";
import { ControlsPanel, type SetConfig } from "./controls-panel";
import { DATASETS, type DatasetId, datasetById, withSeed } from "./datasets";
import {
  configQuery,
  DEFAULT_CONFIG,
  LAYOUTS,
  type LabConfig,
} from "./lab-config";
import { at } from "./layout/geometry";
import {
  buildHierarchy,
  type Hierarchy,
  pathTo,
  type TreemapNode,
} from "./layout/hierarchy";
import type { Scene } from "./scene";
import { groupTone, nodeTones } from "./tones";
import { TreemapStage } from "./treemap-stage";
import { VariantsGrid } from "./variants-grid";

const DATASET_OPTIONS = DATASETS.map(({ id, label }) => ({ value: id, label }));

/** Settings the variants keep to themselves when one is picked. */
const pickBase = {
  header: DEFAULT_CONFIG.header,
  boundary: DEFAULT_CONFIG.boundary,
  boundaryRadius: DEFAULT_CONFIG.boundaryRadius,
  groupGap: DEFAULT_CONFIG.groupGap,
  radius: DEFAULT_CONFIG.radius,
  fill: DEFAULT_CONFIG.fill,
} satisfies Partial<LabConfig>;

function Trail({
  hierarchy,
  focus,
  onFocus,
}: {
  hierarchy: Hierarchy;
  focus: TreemapNode;
  onFocus: (id: string) => void;
}) {
  const path = pathTo(hierarchy, focus);
  return (
    <nav aria-label="Drill-down path" className="flex min-h-7 items-center">
      <ol className="flex flex-wrap items-center gap-x-1.5 text-sm">
        {path.map((index, i) => {
          const node = at(hierarchy.nodes, index);
          const current = i === path.length - 1;
          return (
            <Fragment key={node.id}>
              {i > 0 ? (
                <li aria-hidden="true" className="text-muted-foreground/60">
                  /
                </li>
              ) : null}
              <li>
                {current ? (
                  <span aria-current="page" className="text-foreground/85">
                    {node.name}
                  </span>
                ) : (
                  <button
                    className="text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => onFocus(node.id)}
                    type="button"
                  >
                    {node.name}
                  </button>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/** Children of the focused node: colour key, totals and a way in. */
function Legend({
  hierarchy,
  focus,
  config,
  format,
  onFocus,
  onHighlight,
}: {
  hierarchy: Hierarchy;
  focus: TreemapNode;
  config: LabConfig;
  format: (value: number) => string;
  onFocus: (id: string) => void;
  onHighlight: (index: number | null) => void;
}) {
  const tones = useMemo(
    () => nodeTones(hierarchy, config.color, config.shade),
    [hierarchy, config.color, config.shade]
  );
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
      {focus.children.map((index) => {
        const node = at(hierarchy.nodes, index);
        const { tone, group } = at(tones, index);
        const swatch =
          node.height > 0 && focus.depth === 0 && config.color !== "value"
            ? groupTone(group, config.color)
            : tone;
        return (
          <li key={node.id}>
            <button
              className="flex items-center gap-1.5 rounded-sm py-0.5 text-muted-foreground transition-colors enabled:hover:text-foreground disabled:cursor-default"
              disabled={node.height === 0}
              onBlur={() => onHighlight(null)}
              onClick={() => onFocus(node.id)}
              onFocus={() => onHighlight(index)}
              onPointerEnter={() => onHighlight(index)}
              onPointerLeave={() => onHighlight(null)}
              type="button"
            >
              <span
                className="size-2 rounded-full"
                style={{ background: swatch }}
              />
              {node.name}
              <span className="text-muted-foreground/70 tabular-nums">
                {format(node.value)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const share = (value: number) => {
  const percent = value * 100;
  return percent < 0.01 ? "under 0.01%" : `${percent.toFixed(2)}%`;
};

export function TreemapLabClient({
  initialConfig,
}: {
  initialConfig: LabConfig;
}) {
  const [config, setConfig] = useState(initialConfig);
  const [replayCount, setReplayCount] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [scene, setScene] = useState<Scene | null>(null);

  const dataset = datasetById(config.data);
  const hierarchy = useMemo(
    () => buildHierarchy(withSeed(dataset.data, config.seed)),
    [dataset, config.seed]
  );
  const root = at(hierarchy.nodes, 0);
  const focus = hierarchy.byId.get(config.focus) ?? root;

  const patch = useCallback((next: Partial<LabConfig>) => {
    setScrub(null);
    setConfig((current) => ({ ...current, ...next }));
  }, []);
  const set: SetConfig = useCallback(
    (key, value) => patch({ [key]: value }),
    [patch]
  );
  const setFocus = useCallback(
    (id: string) => {
      setHighlight(null);
      patch({ focus: id === root.id ? "" : id });
    },
    [patch, root.id]
  );
  const replay = useCallback(() => {
    setScrub(null);
    setReplayCount((n) => n + 1);
  }, []);
  const shuffle = useCallback(
    () =>
      setConfig((current) => ({
        ...current,
        seed: 1 + Math.floor(Math.random() * 9998),
      })),
    []
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = configQuery(config);
      window.history.replaceState(
        window.history.state,
        "",
        query ? `?${query}` : window.location.pathname
      );
    }, 150);
    return () => window.clearTimeout(timer);
  }, [config]);

  // Keyboard: 1-3 = layout, N = new values, R = replay.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest("input, textarea, [role='slider']")
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      const layout = LAYOUTS[Number(key) - 1];
      if (key === "r") {
        replay();
      } else if (key === "n") {
        shuffle();
      } else if (layout) {
        set("layout", layout.value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [replay, set, shuffle]);

  // The small ones can lag behind while a slider is moving.
  const deferredConfig = useDeferredValue(config);
  const deferredHierarchy = useDeferredValue(hierarchy);
  const pickVariant = useCallback(
    (next: Partial<LabConfig>) => {
      patch({ ...pickBase, ...next });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [patch]
  );

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="font-medium text-base text-foreground/85">Treemap</h1>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <PillPicker
            label="Layout"
            onChange={(v) => set("layout", v)}
            options={LAYOUTS}
            value={config.layout}
          />
          <div className="flex gap-1.5">
            <Button onClick={shuffle} size="xs" variant="outline">
              New values
            </Button>
            <Button onClick={replay} size="xs" variant="outline">
              Replay
            </Button>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-3">
          <PillPicker
            label="Data"
            onChange={(data: DatasetId) => patch({ data, focus: "", seed: 0 })}
            options={DATASET_OPTIONS}
            value={config.data}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <Trail focus={focus} hierarchy={hierarchy} onFocus={setFocus} />
            <span className="text-muted-foreground text-xs">
              {dataset.note}
            </span>
          </div>
          <TreemapStage
            className="aspect-[4/5] w-full sm:aspect-[4/3] xl:aspect-[16/10]"
            config={config}
            focus={focus}
            format={dataset.format}
            hierarchy={hierarchy}
            highlight={highlight}
            key={dataset.id}
            label={`${dataset.label} treemap, ${focus.name}`}
            onFocus={setFocus}
            onScene={setScene}
            replay={replayCount}
            scrub={scrub}
          />
          <Legend
            config={config}
            focus={focus}
            format={dataset.format}
            hierarchy={hierarchy}
            onFocus={setFocus}
            onHighlight={setHighlight}
          />
          <p className="min-h-4 font-mono text-[11px] text-muted-foreground/80">
            {scene
              ? `${scene.cells.size} cells · area error ${share(scene.error.max)} max, ${share(scene.error.mean)} mean · layout ${scene.milliseconds.toFixed(0)} ms`
              : null}
          </p>
        </div>
        <ControlsPanel
          config={config}
          onReset={() =>
            patch({ ...DEFAULT_CONFIG, data: config.data, seed: config.seed })
          }
          onScrub={setScrub}
          scrub={scrub}
          set={set}
        />
      </div>

      <section className="flex flex-col gap-4 border-t pt-5">
        <h2 className="text-muted-foreground text-xs">
          Side by side, pick one to load it above
        </h2>
        <VariantsGrid
          config={deferredConfig}
          format={dataset.format}
          hierarchy={deferredHierarchy}
          key={dataset.id}
          onPick={pickVariant}
        />
      </section>
    </>
  );
}
