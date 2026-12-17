"use client";

import { PATTERN_PRESETS } from "@bklitui/ui/charts";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { PillPicker } from "../regression/lab-controls";
import { DOT_LATTICE_LABELS, type DotLattice } from "./dot-globe";
import {
  DOT_COLOR_LABELS,
  DOT_LABEL_LABELS,
  DOT_PULSE_LABELS,
  type DotColor,
  type DotLabels,
  type DotPulse,
  type DotSizing,
  GRID_COLOR_LABELS,
  type GridColor,
  LAB_PATTERN_PRESETS,
  type LabConfig,
  PALETTE_LABELS,
  PATTERN_ANCHOR_LABELS,
  PATTERN_ANCHOR_NOTES,
  PATTERN_TARGET_LABELS,
  type Palette,
  type PatternAnchor,
  type PatternTarget,
} from "./lab-config";
import {
  EASING_LABELS,
  type EasingId,
  FLAT_LABELS,
  type FlatId,
  MODE_LABELS,
  MODE_NOTES,
  type MorphMode,
} from "./projections";
import { SURFACE_STYLE_LABELS, type SurfaceStyle } from "./surface-pattern";

export function SliderRow({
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
    <div className="flex flex-col gap-1.5">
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

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Switch renders the control inside the label
    <label className="flex items-center justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b pb-4 last:border-b-0">
      <h2 className="font-medium text-xs">{title}</h2>
      {children}
    </section>
  );
}

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));
}

const PATTERN_LABELS = Object.fromEntries(
  PATTERN_PRESETS.map((p) => [p.id, p.label])
) as Record<string, string>;

const ms = (v: number) => `${v}ms`;
const fixed2 = (v: number) => v.toFixed(2);

export function ControlsPanel({
  config,
  set,
  onReset,
  onCopy,
}: {
  config: LabConfig;
  set: <K extends keyof LabConfig>(key: K, value: LabConfig[K]) => void;
  onReset: () => void;
  onCopy: () => void;
}) {
  const patterned = config.patternTarget !== "none";
  const tiles = patterned && config.patternAnchor !== "surface";
  const surface = patterned && config.patternAnchor === "surface";
  return (
    <aside className="flex flex-col gap-4 rounded-xl border p-4">
      <Section title="Morph">
        <PillPicker
          label="Mode"
          onChange={(v: MorphMode) => set("mode", v)}
          options={options(MODE_LABELS)}
          value={config.mode}
        />
        <p className="text-muted-foreground text-xs leading-relaxed">
          {MODE_NOTES[config.mode]}
        </p>
        <PillPicker
          label="Map"
          onChange={(v: FlatId) => set("flat", v)}
          options={options(FLAT_LABELS)}
          value={config.flat}
        />
        <SwitchRow
          checked={config.straightenFirst}
          label="Straighten tilt first"
          onChange={(v) => set("straightenFirst", v)}
        />
        <SwitchRow
          checked={config.recentre}
          label="Recentre on 0° when flat"
          onChange={(v) => set("recentre", v)}
        />
        <SliderRow
          format={ms}
          label="Duration"
          max={4000}
          min={200}
          onChange={(v) => set("durationMs", v)}
          step={50}
          value={config.durationMs}
        />
        <PillPicker
          label="Easing"
          onChange={(v: EasingId) => set("easing", v)}
          options={options(EASING_LABELS)}
          value={config.easing}
        />
      </Section>

      <Section title="Click to zoom">
        <SwitchRow
          checked={config.clickToZoom}
          label="Enabled (click again, empty space or Esc to exit)"
          onChange={(v) => set("clickToZoom", v)}
        />
        <SliderRow
          format={(v) => `${v}×`}
          label="Max zoom (countries)"
          max={16}
          min={1.5}
          onChange={(v) => set("maxZoom", v)}
          step={0.5}
          value={config.maxZoom}
        />
        <SliderRow
          format={(v) => `${v}×`}
          label="City zoom"
          max={16}
          min={1.5}
          onChange={(v) => set("cityZoom", v)}
          step={0.5}
          value={config.cityZoom}
        />
        <SliderRow
          format={fixed2}
          label="Fit padding"
          max={0.45}
          min={0}
          onChange={(v) => set("zoomPadding", v)}
          step={0.01}
          value={config.zoomPadding}
        />
        <SliderRow
          format={ms}
          label="Zoom duration"
          max={3000}
          min={200}
          onChange={(v) => set("zoomDurationMs", v)}
          step={50}
          value={config.zoomDurationMs}
        />
        <PillPicker
          label="Zoom easing"
          onChange={(v: EasingId) => set("zoomEasing", v)}
          options={options(EASING_LABELS)}
          value={config.zoomEasing}
        />
        <SliderRow
          format={fixed2}
          label="Fly arc (zoom out mid-flight)"
          max={1}
          min={0}
          onChange={(v) => set("flyArc", v)}
          step={0.05}
          value={config.flyArc}
        />
        <SwitchRow
          checked={config.dimOthers}
          label="Dim other countries"
          onChange={(v) => set("dimOthers", v)}
        />
      </Section>

      <Section title="Render">
        <PillPicker
          label="Countries as"
          onChange={(v: "fill" | "dots") => set("render", v)}
          options={[
            { value: "fill", label: "Fill" },
            { value: "dots", label: "Dot grid" },
          ]}
          value={config.render}
        />
        <SliderRow
          format={fixed2}
          label="Faded opacity (hover / focus)"
          max={1}
          min={0}
          onChange={(v) => set("fadedOpacity", v)}
          step={0.05}
          value={config.fadedOpacity}
        />
        <SwitchRow
          checked={config.sphereFill}
          label="Sphere fill"
          onChange={(v) => set("sphereFill", v)}
        />
      </Section>

      {config.render === "dots" && (
        <Section title="Dot grid">
          <PillPicker
            label="Lattice"
            onChange={(v: DotLattice) => set("gridLattice", v)}
            options={options(DOT_LATTICE_LABELS)}
            value={config.gridLattice}
          />
          <SliderRow
            format={(v) => `${v}°`}
            label="Grid size"
            max={5}
            min={0.6}
            onChange={(v) => set("gridGap", v)}
            step={0.1}
            value={config.gridGap}
          />
          <SliderRow
            format={fixed2}
            label="Dot size"
            max={1}
            min={0.1}
            onChange={(v) => set("gridDotSize", v)}
            step={0.05}
            value={config.gridDotSize}
          />
          <SliderRow
            format={fixed2}
            label="Zoomed dot size"
            max={1}
            min={0.1}
            onChange={(v) => set("gridZoomDotSize", v)}
            step={0.05}
            value={config.gridZoomDotSize}
          />
          <PillPicker
            label="Colour"
            onChange={(v: GridColor) => set("gridColor", v)}
            options={options(GRID_COLOR_LABELS)}
            value={config.gridColor}
          />
          <SwitchRow
            checked={config.gridForeshorten}
            label="Foreshorten at horizon"
            onChange={(v) => set("gridForeshorten", v)}
          />
          <SwitchRow
            checked={config.gridOcean}
            label="Ocean dots"
            onChange={(v) => set("gridOcean", v)}
          />
          {config.gridOcean && (
            <>
              <SliderRow
                format={fixed2}
                label="Ocean opacity"
                max={1}
                min={0}
                onChange={(v) => set("gridOceanOpacity", v)}
                step={0.05}
                value={config.gridOceanOpacity}
              />
              <SliderRow
                format={fixed2}
                label="Ocean dot scale"
                max={1}
                min={0.1}
                onChange={(v) => set("gridOceanScale", v)}
                step={0.05}
                value={config.gridOceanScale}
              />
              <SwitchRow
                checked={config.gridHideOceanOnFocus}
                label="Hide ocean when zoomed"
                onChange={(v) => set("gridHideOceanOnFocus", v)}
              />
            </>
          )}
          <SliderRow
            format={(v) => `${v}%`}
            label="Edge fade"
            max={45}
            min={0}
            onChange={(v) => set("gridEdgeFade", v)}
            step={1}
            value={config.gridEdgeFade}
          />
        </Section>
      )}

      <Section title="Fill">
        <PillPicker
          label="Palette"
          onChange={(v: Palette) => set("palette", v)}
          options={options(PALETTE_LABELS)}
          value={config.palette}
        />
        <SliderRow
          label="Buckets"
          max={7}
          min={2}
          onChange={(v) => set("buckets", v)}
          step={1}
          value={config.buckets}
        />
        <PillPicker
          label="Pattern"
          onChange={(v: PatternTarget) => set("patternTarget", v)}
          options={options(PATTERN_TARGET_LABELS)}
          value={config.patternTarget}
        />
        <PillPicker
          disabled={!patterned}
          label="Anchor"
          onChange={(v: PatternAnchor) => set("patternAnchor", v)}
          options={options(PATTERN_ANCHOR_LABELS)}
          value={config.patternAnchor}
        />
        <p className="text-muted-foreground text-xs leading-relaxed">
          {PATTERN_ANCHOR_NOTES[config.patternAnchor]}
        </p>
        {surface ? (
          <>
            <PillPicker
              label="Style"
              onChange={(v: SurfaceStyle) => set("surfaceStyle", v)}
              options={options(SURFACE_STYLE_LABELS)}
              value={config.surfaceStyle}
            />
            <SliderRow
              format={(v) => `${v}°`}
              label="Spacing"
              max={10}
              min={1}
              onChange={(v) => set("surfaceSpacing", v)}
              step={0.5}
              value={config.surfaceSpacing}
            />
            <SliderRow
              format={(v) => `${v}px`}
              label={config.surfaceStyle === "dots" ? "Dot radius" : "Stroke"}
              max={2.5}
              min={0.25}
              onChange={(v) => set("surfaceStroke", v)}
              step={0.05}
              value={config.surfaceStroke}
            />
            <SwitchRow
              checked={config.surfaceRefine}
              label="Densify when zoomed in"
              onChange={(v) => set("surfaceRefine", v)}
            />
          </>
        ) : (
          <>
            <PillPicker
              disabled={!tiles}
              label="Preset"
              onChange={(v) => set("patternPreset", v)}
              options={LAB_PATTERN_PRESETS.map((id) => ({
                value: id,
                label: PATTERN_LABELS[id] ?? id,
              }))}
              value={config.patternPreset}
            />
            <SliderRow
              disabled={!tiles}
              format={fixed2}
              label="Pattern scale"
              max={3}
              min={0.5}
              onChange={(v) => set("patternScale", v)}
              step={0.05}
              value={config.patternScale}
            />
            <SliderRow
              disabled={!tiles}
              format={fixed2}
              label="Pattern stroke"
              max={2.5}
              min={0.25}
              onChange={(v) => set("patternStroke", v)}
              step={0.05}
              value={config.patternStroke}
            />
            {config.patternAnchor === "follow" && (
              <SwitchRow
                checked={config.followScale}
                label="Scale tiles with zoom"
                onChange={(v) => set("followScale", v)}
              />
            )}
          </>
        )}
        <SwitchRow
          checked={config.patternTint}
          label="Tint under pattern"
          onChange={(v) => set("patternTint", v)}
        />
      </Section>

      <Section title="City dots (live users)">
        <SwitchRow
          checked={config.dots}
          label="Show dots"
          onChange={(v) => set("dots", v)}
        />
        <PillPicker
          disabled={!config.dots}
          label="Size"
          onChange={(v: DotSizing) => set("dotSizing", v)}
          options={[
            { value: "users", label: "By users" },
            { value: "fixed", label: "Fixed" },
          ]}
          value={config.dotSizing}
        />
        <SliderRow
          disabled={!config.dots}
          format={(v) => `${v}px`}
          label="Base radius"
          max={8}
          min={1.5}
          onChange={(v) => set("dotRadius", v)}
          step={0.25}
          value={config.dotRadius}
        />
        <PillPicker
          disabled={!config.dots}
          label="Colour"
          onChange={(v: DotColor) => set("dotColor", v)}
          options={options(DOT_COLOR_LABELS)}
          value={config.dotColor}
        />
        <PillPicker
          disabled={!config.dots}
          label="Labels"
          onChange={(v: DotLabels) => set("dotLabels", v)}
          options={options(DOT_LABEL_LABELS)}
          value={config.dotLabels}
        />
        {config.dotLabels === "top" && (
          <SliderRow
            label="Top N labels"
            max={15}
            min={1}
            onChange={(v) => set("topLabels", v)}
            step={1}
            value={config.topLabels}
          />
        )}
        <PillPicker
          disabled={!config.dots}
          label="Pulse"
          onChange={(v: DotPulse) => set("dotPulse", v)}
          options={options(DOT_PULSE_LABELS)}
          value={config.dotPulse}
        />
        <SwitchRow
          checked={config.liveJitter}
          label="Simulate live traffic"
          onChange={(v) => set("liveJitter", v)}
        />
      </Section>

      <Section title="Globe & layers">
        <SwitchRow
          checked={config.spin}
          label="Auto-spin"
          onChange={(v) => set("spin", v)}
        />
        <SliderRow
          disabled={!config.spin}
          format={(v) => `${v}°/s`}
          label="Spin speed"
          max={60}
          min={1}
          onChange={(v) => set("spinDegPerSec", v)}
          step={1}
          value={config.spinDegPerSec}
        />
        <SliderRow
          format={fixed2}
          label="Globe size"
          max={1}
          min={0.5}
          onChange={(v) => set("globeSize", v)}
          step={0.01}
          value={config.globeSize}
        />
        <SwitchRow
          checked={config.graticule}
          label="Graticule"
          onChange={(v) => set("graticule", v)}
        />
        <SwitchRow
          checked={config.outline}
          label="Sphere outline"
          onChange={(v) => set("outline", v)}
        />
        <SwitchRow
          checked={config.legend}
          label="Legend"
          onChange={(v) => set("legend", v)}
        />
        <SliderRow
          format={(v) => `${v}px`}
          label="Border width"
          max={2}
          min={0}
          onChange={(v) => set("borderWidth", v)}
          step={0.25}
          value={config.borderWidth}
        />
      </Section>

      <div className="flex gap-2">
        <Button onClick={onCopy} size="sm" variant="outline">
          Copy config
        </Button>
        <Button onClick={onReset} size="sm" variant="ghost">
          Reset
        </Button>
      </div>
    </aside>
  );
}
