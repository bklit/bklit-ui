"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { PillPicker } from "../regression/lab-controls";
import {
  BOUNDARIES,
  COLORS,
  CONTOURS,
  ENTRANCES,
  FILLS,
  type LabConfig,
  LEVELS,
  RANGES,
  type RangeKey,
  RING_SOURCES,
} from "./lab-config";

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format = (v) => String(v),
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">{format(value)}</span>
      </div>
      <Slider
        aria-label={label}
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

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 border-b pb-4 md:max-lg:border-b-0 md:max-lg:pb-0">
      <h2 className="text-muted-foreground text-xs">{title}</h2>
      {children}
    </section>
  );
}

const px = (v: number) => `${v}px`;
const ms = (v: number) => `${v}ms`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const count = (v: number) => `${v}`;

export type SetConfig = <K extends keyof LabConfig>(
  key: K,
  value: LabConfig[K]
) => void;

export function ControlsPanel({
  config,
  set,
  scrub,
  onScrub,
  onReset,
}: {
  config: LabConfig;
  set: SetConfig;
  scrub: number | null;
  onScrub: (value: number | null) => void;
  onReset: () => void;
}) {
  const slider = (
    key: RangeKey,
    label: string,
    format: (v: number) => string
  ) => {
    const [min, max, step] = RANGES[key];
    return (
      <SliderRow
        format={format}
        label={label}
        max={max}
        min={min}
        onChange={(v) => set(key, v)}
        step={step}
        value={config[key]}
      />
    );
  };
  const squared = config.layout === "squared";
  const bubbles = config.layout === "contour" && config.contour === "bubbles";
  const topographic = config.layout === "contour" && !bubbles;

  return (
    <aside className="flex h-fit flex-col gap-4 rounded-xl border p-4 md:max-lg:grid md:max-lg:grid-cols-3 md:max-lg:gap-6">
      <Group title="Shape">
        {config.layout === "contour" ? (
          <PillPicker
            label="Reading"
            onChange={(v) => set("contour", v)}
            options={CONTOURS}
            value={config.contour}
          />
        ) : null}
        {squared || bubbles ? null : (
          <PillPicker
            label="Boundary"
            onChange={(v) => set("boundary", v)}
            options={BOUNDARIES}
            value={config.boundary}
          />
        )}
        {topographic ? (
          <>
            <PillPicker
              label="Lines by"
              onChange={(v) => set("ringBy", v)}
              options={RING_SOURCES}
              value={config.ringBy}
            />
            {slider(
              "rings",
              config.ringBy === "value" ? "Most lines" : "Density",
              count
            )}
          </>
        ) : null}
        {slider("gap", bubbles ? "Bubble gap" : "Cell gap", px)}
        {bubbles ? (
          <>
            {slider("bubblePadding", "Contour padding", px)}
            {slider("smooth", "Contour smoothing", px)}
          </>
        ) : (
          <>
            {slider("groupGap", "Group gap", px)}
            {slider("padding", "Group padding", px)}
            {slider("radius", "Corner radius", px)}
          </>
        )}
        {squared || bubbles ? null : (
          <>
            {config.boundary === "rectangle" || config.boundary === "hexagon"
              ? slider("boundaryRadius", "Boundary radius", px)
              : null}
            {slider("relax", "Relaxation", count)}
          </>
        )}
        {squared ? (
          <ToggleRow
            checked={config.header}
            label="Group headers"
            onChange={(v) => set("header", v)}
          />
        ) : null}
        {bubbles ? null : (
          <ToggleRow
            checked={config.plate}
            label="Group background"
            onChange={(v) => set("plate", v)}
          />
        )}
        <PillPicker
          label="Levels"
          onChange={(v) => set("levels", Number(v))}
          options={LEVELS}
          value={`${config.levels}` as "0" | "1" | "2" | "3"}
        />
      </Group>
      <Group title="Colour">
        <PillPicker
          label="By"
          onChange={(v) => set("color", v)}
          options={COLORS}
          value={config.color}
        />
        <PillPicker
          label="Fill"
          onChange={(v) => set("fill", v)}
          options={FILLS}
          value={config.fill}
        />
        {config.color === "value"
          ? null
          : slider("shade", "Fade smaller siblings", pct)}
        <ToggleRow
          checked={config.labels}
          label="Labels"
          onChange={(v) => set("labels", v)}
        />
      </Group>
      <Group title="Motion">
        <PillPicker
          label="Entrance"
          onChange={(v) => set("enter", v)}
          options={ENTRANCES}
          value={config.enter}
        />
        {slider("duration", "Duration", ms)}
        {slider("stagger", "Stagger", ms)}
        <ToggleRow
          checked={scrub !== null}
          label="Hold last transition"
          onChange={(on) => onScrub(on ? 0.5 : null)}
        />
        {scrub === null ? null : (
          <SliderRow
            format={pct}
            label="Progress"
            max={1}
            min={0}
            onChange={onScrub}
            step={0.01}
            value={scrub}
          />
        )}
      </Group>
      <Button
        className="md:max-lg:justify-self-start"
        onClick={onReset}
        size="xs"
        variant="ghost"
      >
        Reset settings
      </Button>
    </aside>
  );
}
