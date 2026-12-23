"use client";

import {
  PARTICLE_REVEAL_PRESETS,
  ParticleReveal,
  type ParticleRevealKind,
  type ParticleRevealSettings,
} from "@bklitui/ui/charts";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ChoiceControl, PillPicker } from "../regression/lab-controls";
import {
  cleanSettings,
  KINDS,
  pruneEdits,
  SETTING_KEYS,
  type SettingsEdits,
  sameValue,
} from "./controls";
import { PARTICLE_SCENES } from "./scenes";
import type { ParticleScene } from "./scenes/types";
import { SettingsPanel } from "./settings-panel";
import { StressView } from "./stress-view";

type View = ParticleRevealKind | "all" | "stress";
type KindEdits = Record<ParticleRevealKind, SettingsEdits>;

const VIEWS: readonly { value: View; label: string }[] = [
  { value: "all", label: "All" },
  ...KINDS,
  { value: "stress", label: "Stress" },
];

const REPLAY_DEBOUNCE_MS = 250;
/** The longest chart entry plus a pause to look at the finished chart. */
const LOOP_REST_MS = 3200;
/** The number changes when old edits no longer make sense on the presets. */
const STORAGE_KEY = "bklit:lab:particle-reveals:2";
const JSX_WIDTH = 80;

const MIN_SIZE = 120;
const MAX_SIZE = 1000;
const DEFAULT_SIZE = 448;
/** Scenes name a Tailwind max width; the size slider needs its pixels. */
const MAX_WIDTH_PX: Record<string, number> = {
  "max-w-xs": 320,
  "max-w-sm": 384,
  "max-w-md": 448,
  "max-w-lg": 512,
  "max-w-xl": 576,
  "max-w-2xl": 672,
  "max-w-3xl": 768,
  "max-w-4xl": 896,
};
const SPACING_WIDTH = /^max-w-(\d+)$/;

function sceneSize({ width = "max-w-md" }: ParticleScene): number {
  const spacing = SPACING_WIDTH.exec(width)?.[1];
  return spacing ? Number(spacing) * 4 : (MAX_WIDTH_PX[width] ?? DEFAULT_SIZE);
}

interface Stored {
  edits: KindEdits;
  /** Preview width per scene, `kind/scene`. */
  sizes: Record<string, number>;
}

function mapKinds(map: (kind: ParticleRevealKind) => SettingsEdits): KindEdits {
  return {
    ring: map("ring"),
    pie: map("pie"),
    radial: map("radial"),
    funnel: map("funnel"),
  };
}

function readStored(): Stored {
  let stored: Partial<Stored> | null = null;
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    // Unreadable storage starts the lab from the presets.
  }
  return {
    edits: mapKinds((kind) =>
      pruneEdits(
        cleanSettings(stored?.edits?.[kind]).settings,
        PARTICLE_REVEAL_PRESETS[kind]
      )
    ),
    sizes: stored?.sizes ?? {},
  };
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest(
      "textarea, select, [contenteditable=true], input:not([type=range], [type=radio], [type=checkbox])"
    ) !== null
  );
}

function toJsx(edits: SettingsEdits): string {
  const props = SETTING_KEYS.filter((key) => key in edits).map(
    (key) => `${key}={${JSON.stringify(edits[key]).replaceAll(",", ", ")}}`
  );
  const inline = `<${["ParticleReveal", ...props].join(" ")}>`;
  const open =
    inline.length <= JSX_WIDTH
      ? inline
      : `<ParticleReveal\n${props.map((prop) => `  ${prop}`).join("\n")}\n>`;
  return `${open}\n  {/* chart */}\n</ParticleReveal>`;
}

const Preview = memo(function Preview({
  scene,
  edits,
  particles,
  run,
}: {
  scene: ParticleScene;
  edits: SettingsEdits;
  particles: boolean;
  run: number;
}) {
  return (
    <ParticleReveal {...edits} disabled={!particles} key={run}>
      {scene.render()}
    </ParticleReveal>
  );
});

function AllView({
  edits,
  particles,
  run,
  onOpen,
}: {
  edits: KindEdits;
  particles: boolean;
  run: number;
  onOpen: (kind: ParticleRevealKind) => void;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
      {KINDS.map(({ value: kind, label }) => {
        const scene = PARTICLE_SCENES[kind][0];
        const changes = Object.keys(edits[kind]).length;
        return (
          <section
            className="flex min-w-0 flex-col rounded-xl border"
            key={kind}
          >
            <div className="flex items-center justify-between gap-2 border-b px-4 py-2 text-sm">
              <button
                className="cursor-pointer rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => onOpen(kind)}
                type="button"
              >
                {label}
              </button>
              {changes > 0 ? (
                <span className="text-muted-foreground text-xs tabular-nums">
                  {changes} changed
                </span>
              ) : null}
            </div>
            <div className="grid min-h-80 flex-1 place-items-center p-6">
              {scene ? (
                <div
                  className={
                    kind === "funnel" ? "w-full max-w-lg" : "w-full max-w-75"
                  }
                >
                  <Preview
                    edits={edits[kind]}
                    particles={particles}
                    run={run}
                    scene={scene}
                  />
                </div>
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function ChartView({
  kind,
  scene,
  edits,
  applied,
  particles,
  run,
  size,
  onSceneChange,
  onSizeChange,
  onEdit,
  onReset,
  onResetAll,
}: {
  kind: ParticleRevealKind;
  scene: ParticleScene;
  edits: SettingsEdits;
  /** `edits` once they settle: what the chart plays with. */
  applied: SettingsEdits;
  particles: boolean;
  run: number;
  size: number;
  onSceneChange: (id: string) => void;
  onSizeChange: (size: number) => void;
  onEdit: (
    key: keyof ParticleRevealSettings,
    value: ParticleRevealSettings[keyof ParticleRevealSettings]
  ) => void;
  onReset: (key: keyof ParticleRevealSettings) => void;
  onResetAll: () => void;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const preset = PARTICLE_REVEAL_PRESETS[kind];
  const changes = Object.keys(edits).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toJsx(edits));
      setStatus("JSX copied");
    } catch {
      setStatus("The browser blocked the clipboard");
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const response = await fetch("/lab/particle-reveals/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, settings: { ...preset, ...edits } }),
      });
      const body = (await response.json()) as { path?: string; error?: string };
      setStatus(
        response.ok ? `Saved to presets/${kind}.ts` : `Not saved. ${body.error}`
      );
    } catch {
      setStatus("Not saved. The dev server did not answer.");
    }
    setSaving(false);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <PillPicker
            label="Scene"
            onChange={onSceneChange}
            options={PARTICLE_SCENES[kind].map(({ id, label }) => ({
              value: id,
              label,
            }))}
            value={scene.id}
          />
          <div className="flex w-72 items-center gap-3 text-xs">
            <span className="text-muted-foreground">Size</span>
            <Slider
              aria-label="Preview size"
              max={MAX_SIZE}
              min={MIN_SIZE}
              onValueChange={(next) => onSizeChange(Number(next))}
              step={4}
              value={size}
            />
            <span className="w-12 shrink-0 text-right tabular-nums">
              {size}px
            </span>
          </div>
        </div>
        <div
          className="grid min-h-[calc(100svh-10rem)] place-items-center overflow-x-clip rounded-xl border p-12"
          data-preview
        >
          <div className="w-full" style={{ maxWidth: size }}>
            <Preview
              edits={applied}
              particles={particles}
              run={run}
              scene={scene}
            />
          </div>
        </div>
      </div>

      <aside className="min-w-0">
        <div className="sticky top-0 z-20 -mt-2 flex flex-col gap-2 border-b bg-background pt-2 pb-3">
          <div className="flex items-center gap-2">
            <Button
              disabled={changes === 0}
              loading={saving}
              onClick={save}
              size="sm"
            >
              Save as default
            </Button>
            <Button onClick={copy} size="sm" variant="outline">
              Copy JSX
            </Button>
            <Button
              disabled={changes === 0}
              onClick={onResetAll}
              size="sm"
              variant="ghost"
            >
              Reset all
            </Button>
          </div>
          <p
            aria-live="polite"
            className="truncate text-muted-foreground text-xs"
          >
            {status ??
              (changes === 0
                ? "Matches the saved default"
                : `${changes} changed from the saved default`)}
          </p>
        </div>
        <SettingsPanel
          edits={edits}
          onChange={(key, value) => {
            setStatus(null);
            onEdit(key, value);
          }}
          onReset={(key) => {
            setStatus(null);
            onReset(key);
          }}
          preset={preset}
        />
      </aside>
    </div>
  );
}

function useReducedMotionPreference(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Lab() {
  const params = useSearchParams();
  const view =
    VIEWS.find(({ value }) => value === params.get("chart"))?.value ?? "all";
  const kind = view === "all" || view === "stress" ? null : view;
  const scenes = kind ? PARTICLE_SCENES[kind] : [];
  const scene =
    scenes.find(({ id }) => id === params.get("scene")) ?? scenes[0];

  const [stored] = useState(readStored);
  const [edits, setEdits] = useState(stored.edits);
  const [applied, setApplied] = useState(stored.edits);
  const [sizes, setSizes] = useState(stored.sizes);
  const [particles, setParticles] = useState(true);
  const [loop, setLoop] = useState(false);
  const [run, setRun] = useState(0);
  const startedAt = useRef(performance.now());
  const { resolvedTheme, setTheme } = useTheme();
  const reducedMotion = useReducedMotionPreference();

  const replay = useCallback(() => {
    startedAt.current = performance.now();
    setRun((n) => n + 1);
  }, []);
  const changeParticles = useCallback(
    (on: boolean) => {
      setParticles(on);
      replay();
    },
    [replay]
  );

  const navigate = (chart: View, nextScene?: string) => {
    const query = new URLSearchParams({ chart });
    if (nextScene) {
      query.set("scene", nextScene);
    }
    window.history.pushState(null, "", `?${query}`);
    replay();
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ edits, sizes }));
  }, [edits, sizes]);

  // Play edits once they settle, not on every step of a drag.
  useEffect(() => {
    if (edits === applied) {
      return;
    }
    const timer = window.setTimeout(() => {
      setApplied(edits);
      replay();
    }, REPLAY_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [edits, applied, replay]);

  // After "Save as default" the new preset arrives by HMR and equals the edits.
  useEffect(() => {
    setEdits((previous) => {
      const next = mapKinds((k) =>
        pruneEdits(previous[k], PARTICLE_REVEAL_PRESETS[k])
      );
      return sameValue(next, previous) ? previous : next;
    });
  }, [PARTICLE_REVEAL_PRESETS]);

  const lead = Math.max(
    ...(kind ? [kind] : KINDS.map(({ value }) => value)).map(
      (k) => applied[k].leadIn ?? PARTICLE_REVEAL_PRESETS[k].leadIn
    )
  );
  // `run` restarts the wait after every replay.
  useEffect(() => {
    if (!loop) {
      return;
    }
    const timer = window.setTimeout(replay, lead + LOOP_REST_MS);
    return () => window.clearTimeout(timer);
  }, [loop, run, lead, replay]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const plain = !(event.metaKey || event.ctrlKey || event.altKey);
      if (plain && event.key.toLowerCase() === "r" && !isTyping(event.target)) {
        replay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [replay]);

  const editKind = (
    target: ParticleRevealKind,
    change: (previous: SettingsEdits) => SettingsEdits
  ) =>
    setEdits((previous) => ({
      ...previous,
      [target]: pruneEdits(
        change(previous[target]),
        PARTICLE_REVEAL_PRESETS[target]
      ),
    }));

  const sizeKey = `${kind}/${scene?.id}`;
  const size = sizes[sizeKey] ?? (scene ? sceneSize(scene) : DEFAULT_SIZE);
  const resizeTimer = useRef(0);
  const resize = (next: number) => {
    setSizes((previous) => ({ ...previous, [sizeKey]: next }));
    // Resizing drops the running particles, so play again at the new size.
    window.clearTimeout(resizeTimer.current);
    resizeTimer.current = window.setTimeout(replay, REPLAY_DEBOUNCE_MS);
  };

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h1 className="font-medium text-base">Particle reveals</h1>
        <ChoiceControl
          label="Chart"
          onChange={(next: View) => navigate(next)}
          options={VIEWS}
          value={view}
        />
        <div className="ml-auto flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <Label className="font-normal text-xs" htmlFor="lab-particles">
              Particles
            </Label>
            <Switch
              checked={particles}
              id="lab-particles"
              onCheckedChange={changeParticles}
            />
          </div>
          <div className="flex items-center gap-2">
            <Label className="font-normal text-xs" htmlFor="lab-loop">
              Loop
            </Label>
            <Switch checked={loop} id="lab-loop" onCheckedChange={setLoop} />
          </div>
          <Button
            onClick={() => {
              setTheme(resolvedTheme === "dark" ? "light" : "dark");
              replay();
            }}
            size="sm"
            title="D"
            variant="outline"
          >
            {resolvedTheme === "dark" ? "Light" : "Dark"} theme
          </Button>
          <Button onClick={replay} size="sm" title="R">
            Replay
          </Button>
        </div>
      </header>
      {reducedMotion ? (
        <p className="text-muted-foreground text-xs">
          Your system asks for reduced motion, so charts skip their particles.
        </p>
      ) : null}
      {view === "all" ? (
        <AllView
          edits={applied}
          onOpen={(next) => navigate(next)}
          particles={particles}
          run={run}
        />
      ) : null}
      {view === "stress" ? (
        <StressView
          edits={applied}
          onParticlesChange={changeParticles}
          onReplay={replay}
          particles={particles}
          run={run}
          startedAt={startedAt}
        />
      ) : null}
      {kind && scene ? (
        <ChartView
          applied={applied[kind]}
          edits={edits[kind]}
          key={kind}
          kind={kind}
          onEdit={(key, value) =>
            editKind(kind, (previous) => ({ ...previous, [key]: value }))
          }
          onReset={(key) =>
            editKind(kind, ({ [key]: _reset, ...rest }) => rest)
          }
          onResetAll={() => editKind(kind, () => ({}))}
          onSceneChange={(id) => navigate(kind, id)}
          onSizeChange={resize}
          particles={particles}
          run={run}
          scene={scene}
          size={size}
        />
      ) : null}
    </>
  );
}

const noSubscription = () => () => undefined;

export function ParticleRevealsLabClient() {
  // Edits come from localStorage, so nothing renders on the server.
  const mounted = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  );
  return mounted ? <Lab /> : null;
}
