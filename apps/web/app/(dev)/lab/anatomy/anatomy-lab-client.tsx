"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_TOOLTIP_ANATOMY,
  SAVED_TOOLTIP_ANATOMY,
  type TooltipAnatomyConfig,
} from "@/components/docs/anatomy/tooltip-anatomy-config";
import { TooltipAnatomy } from "@/components/docs/tooltip-anatomy";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ChoiceControl } from "../regression/lab-controls";

interface Saved {
  file: string;
  config: TooltipAnatomyConfig;
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format = (v) => String(v),
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-2", disabled && "opacity-40")}>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">{format(value)}</span>
      </div>
      <Slider
        disabled={disabled}
        max={max}
        min={min}
        onValueChange={(v) => onChange(Array.isArray(v) ? (v[0] ?? min) : v)}
        step={step}
        value={value}
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b pb-4 last:border-b-0 last:pb-0">
      <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
        {title}
      </h3>
      {children}
    </div>
  );
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const ms = (v: number) => `${v}ms`;

export function AnatomyLabClient() {
  const [config, setConfig] = useState<TooltipAnatomyConfig>(
    SAVED_TOOLTIP_ANATOMY
  );
  const [saved, setSaved] = useState<Saved[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const set = <K extends keyof TooltipAnatomyConfig>(
    key: K,
    v: TooltipAnatomyConfig[K]
  ) => setConfig((prev) => ({ ...prev, [key]: v }));

  const refresh = useCallback(async () => {
    const res = await fetch("/lab/anatomy/save");
    if (res.ok) {
      setSaved(((await res.json()) as { saved: Saved[] }).saved);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = async () => {
    await navigator.clipboard
      .writeText(JSON.stringify(config, null, 2))
      .catch(() => undefined);
    const res = await fetch("/lab/anatomy/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ config }),
    });
    if (res.ok) {
      const { paths } = (await res.json()) as { paths: string[] };
      setStatus(`Copied · wrote ${paths.join(" + ")}`);
      refresh();
    } else {
      setStatus("Copied to clipboard (file write failed)");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-medium text-xl">Tooltip anatomy</h1>
          <p className="text-muted-foreground text-sm">
            The docs diagram, live · knobs to tweak · Save writes the config the
            docs read
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setConfig(DEFAULT_TOOLTIP_ANATOMY)}
            size="sm"
            variant="ghost"
          >
            Reset
          </Button>
          <Button onClick={save} size="sm">
            Save
          </Button>
        </div>
      </header>
      {status ? (
        <p className="-mt-3 font-mono text-muted-foreground text-xs">
          {status}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Docs column width, so it's judged at real size. */}
          <div className="mx-auto w-full max-w-[760px]">
            <TooltipAnatomy className="my-0" config={config} />
          </div>
          {saved.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
                Saved
              </h3>
              <div className="flex flex-wrap gap-2">
                {saved.map((s) => (
                  <button
                    className="rounded-md border px-2 py-1 font-mono text-xs hover:bg-muted"
                    key={s.file}
                    onClick={() => setConfig(s.config)}
                    title={s.file}
                    type="button"
                  >
                    {s.file.slice(5, 16).replace("T", " ")} ·{" "}
                    {s.config.annotations} · chart {pct(s.config.contextDim)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4 rounded-2xl border p-4">
          <Group title="Dimming">
            <SliderRow
              format={pct}
              label="Other parts"
              max={0.5}
              min={0.05}
              onChange={(v) => set("partDim", v)}
              step={0.01}
              value={config.partDim}
            />
            <SliderRow
              format={pct}
              label="Data line"
              max={1}
              min={0}
              onChange={(v) => set("lineDim", v)}
              step={0.01}
              value={config.lineDim}
            />
            <SliderRow
              format={pct}
              label="Background + x-axis"
              max={1}
              min={0.1}
              onChange={(v) => set("contextDim", v)}
              step={0.05}
              value={config.contextDim}
            />
            <SliderRow
              format={ms}
              label="Fade"
              max={600}
              min={100}
              onChange={(v) => set("dimMs", v)}
              step={25}
              value={config.dimMs}
            />
          </Group>
          <Group title="Annotations">
            <ChoiceControl
              label="Show"
              onChange={(v) => set("annotations", v)}
              options={[
                { value: "none", label: "None" },
                { value: "numbers", label: "Numbers" },
                { value: "labels", label: "Labels" },
              ]}
              value={config.annotations}
            />
            <ChoiceControl
              label="Leader"
              onChange={(v) => set("leader", v)}
              options={[
                { value: "elbow", label: "45°" },
                { value: "straight", label: "Straight" },
                { value: "none", label: "None" },
              ]}
              value={config.leader}
            />
            <SliderRow
              disabled={config.annotations === "none"}
              format={(v) => `${v}px`}
              label="Balloon"
              max={24}
              min={14}
              onChange={(v) => set("balloon", v)}
              step={1}
              value={config.balloon}
            />
          </Group>
          <Group title="Background">
            <ChoiceControl
              label="Lines"
              onChange={(v) => set("backgroundPattern", v)}
              options={[
                { value: "chevron", label: "Chevron" },
                { value: "diagonal-up", label: "Up" },
                { value: "diagonal-up-sparse", label: "Up sparse" },
                { value: "diagonal-down", label: "Down" },
                { value: "diagonal-down-sparse", label: "Down sparse" },
              ]}
              value={config.backgroundPattern}
            />
            <SliderRow
              format={pct}
              label="Opacity"
              max={0.2}
              min={0}
              onChange={(v) => set("backgroundOpacity", v)}
              step={0.01}
              value={config.backgroundOpacity}
            />
            <SliderRow
              format={(v) => `${v}%`}
              label="Edge fade (both directions)"
              max={50}
              min={0}
              onChange={(v) => set("backgroundFade", v)}
              step={5}
              value={config.backgroundFade}
            />
          </Group>
          <Group title="Layout">
            <ToggleRow
              checked={config.legend}
              label="Legend"
              onChange={(v) => set("legend", v)}
            />
            <ChoiceControl
              label="Dots"
              onChange={(v) => set("dotVariant", v)}
              options={[
                { value: "dot", label: "Dot" },
                { value: "ring", label: "Ring" },
              ]}
              value={config.dotVariant}
            />
            <ChoiceControl
              label="Aspect"
              onChange={(v) => set("aspect", v)}
              options={[
                { value: "2.4 / 1", label: "2.4:1" },
                { value: "2 / 1", label: "2:1" },
                { value: "16 / 9", label: "16:9" },
              ]}
              value={config.aspect}
            />
          </Group>
        </aside>
      </div>
    </div>
  );
}
