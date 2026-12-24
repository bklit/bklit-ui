"use client";

import type { ParticleRevealSettings } from "@bklitui/ui/charts";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  CONTROLS,
  GROUPS,
  isHexColor,
  MAX_COLORS,
  type NumberControl,
  PALETTES,
  type RangeControl,
  SETTING_KEYS,
  type SettingsEdits,
  sameValue,
} from "./controls";

type Key = keyof ParticleRevealSettings;
type Value = ParticleRevealSettings[Key];

function formatNumber(value: number, unit: NumberControl["unit"]): string {
  if (unit === "%") {
    return `${Math.round(value * 100)}%`;
  }
  const text = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return unit === "" ? text : `${text}${unit === "rad" ? " " : ""}${unit}`;
}

function formatValue(key: Key, value: Value): string {
  const control = CONTROLS[key];
  if (control.type === "colors") {
    return value === null ? "Mark's own" : "Custom";
  }
  return Array.isArray(value)
    ? value.map((v) => formatNumber(v, control.unit)).join(" – ")
    : formatNumber(value as number, control.unit);
}

function Row({
  settingKey,
  value,
  preset,
  onReset,
  children,
}: {
  settingKey: Key;
  value: Value;
  preset: Value;
  onReset: () => void;
  children: ReactNode;
}) {
  const { label, hint } = CONTROLS[settingKey];
  const changed = !sameValue(value, preset);
  return (
    <div className="flex flex-col gap-1.5" data-setting={settingKey}>
      <div>
        <div className="flex h-5 items-center gap-2 text-xs">
          <span className="font-medium">{label}</span>
          {changed ? (
            <button
              aria-label={`Reset ${label} to ${formatValue(settingKey, preset)}`}
              className="cursor-pointer rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              onClick={onReset}
              type="button"
            >
              Reset
            </button>
          ) : null}
          <span
            className={
              changed
                ? "ml-auto text-foreground tabular-nums"
                : "ml-auto text-muted-foreground tabular-nums"
            }
          >
            {formatValue(settingKey, value)}
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-4">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function SettingSlider({
  control,
  value,
  onChange,
}: {
  control: NumberControl | RangeControl;
  value: number | readonly [number, number];
  onChange: (value: number | readonly [number, number]) => void;
}) {
  const { label, min, max, step } = control;
  return (
    <Slider
      aria-label={label}
      max={max}
      min={min}
      onValueChange={(next) =>
        onChange(
          typeof next === "number" ? next : [next[0] ?? min, next[1] ?? max]
        )
      }
      step={step}
      value={value}
    />
  );
}

function ColorsField({
  value,
  onChange,
}: {
  value: readonly string[] | null;
  onChange: (value: readonly string[] | null) => void;
}) {
  const setSlot = (slot: number, color: string) => {
    const slots = Array.from({ length: MAX_COLORS }, (_, i) =>
      i === slot ? color : (value?.[i] ?? "")
    ).filter(Boolean);
    onChange(slots.length > 0 ? slots : null);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        <Button
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          size="xs"
          variant={value === null ? "default" : "outline"}
        >
          Mark's own colour
        </Button>
        {PALETTES.map(({ label, colors }) => (
          <Button
            aria-label={`${label} palette`}
            aria-pressed={sameValue(value, colors)}
            key={label}
            onClick={() => onChange(colors)}
            size="xs"
            title={label}
            variant={sameValue(value, colors) ? "secondary" : "outline"}
          >
            <span className="flex overflow-hidden rounded-[3px]">
              {colors.map((color) => (
                <span
                  className="size-2.5"
                  key={color}
                  style={{ background: color }}
                />
              ))}
            </span>
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: MAX_COLORS }, (_, slot) => {
          const color = value?.[slot] ?? "";
          return (
            <Input
              aria-label={`Particle colour ${slot + 1}`}
              defaultValue={color}
              // A palette click or reset has to replace the typed text.
              key={`${slot}${color}`}
              nativeInput
              onBlur={(event) => {
                const next = event.target.value.trim();
                if (next === color) {
                  return;
                }
                if (next === "" || isHexColor(next)) {
                  setSlot(slot, next);
                } else {
                  event.target.value = color;
                  event.target.ariaInvalid = null;
                }
              }}
              onInput={(event) => {
                const next = event.currentTarget.value.trim();
                event.currentTarget.ariaInvalid =
                  next !== "" && !isHexColor(next) ? "true" : null;
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                }
              }}
              placeholder="#hex"
              size="sm"
              spellCheck={false}
            />
          );
        })}
      </div>
    </div>
  );
}

export function SettingsPanel({
  preset,
  edits,
  onChange,
  onReset,
}: {
  preset: ParticleRevealSettings;
  edits: SettingsEdits;
  onChange: (key: Key, value: Value) => void;
  onReset: (key: Key) => void;
}) {
  const settings = { ...preset, ...edits };
  const field = (key: Key) => {
    const control = CONTROLS[key];
    return control.type === "colors" ? (
      <ColorsField
        onChange={(value) => onChange(key, value)}
        value={settings.colors}
      />
    ) : (
      <SettingSlider
        control={control}
        onChange={(value) => onChange(key, value)}
        value={settings[key] as number | readonly [number, number]}
      />
    );
  };
  return (
    <div className="flex flex-col">
      {GROUPS.map((group) => (
        <section
          className="flex flex-col gap-4 border-b py-4 last:border-b-0"
          key={group.id}
        >
          <h2 className="font-medium text-sm">{group.label}</h2>
          {SETTING_KEYS.filter((key) => CONTROLS[key].group === group.id).map(
            (key) => (
              <Row
                key={key}
                onReset={() => onReset(key)}
                preset={preset[key]}
                settingKey={key}
                value={settings[key]}
              >
                {field(key)}
              </Row>
            )
          )}
        </section>
      ))}
    </div>
  );
}
