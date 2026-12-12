"use client";

import { type ReactNode, useId } from "react";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type {
  PreviewColorControl,
  PreviewControl,
  PreviewSelectControl,
  PreviewSliderControl,
  PreviewValue,
  PreviewValues,
} from "./types";

/** Readout with as many decimals as the step: 1 → 0, 0.1 → 1, 0.01 → 2. */
function defaultFormat(step: number) {
  const digits = Math.min(3, Math.max(0, Math.ceil(-Math.log10(step))));
  return (value: number) => value.toFixed(digits);
}

const labelClassName = "text-muted-foreground text-xs";

function SelectField({
  control,
  value,
  onChange,
}: {
  control: PreviewSelectControl;
  value: string;
  onChange: (value: string) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2">
      <span className={labelClassName} id={labelId}>
        {control.label}
      </span>
      <Select
        disabled={control.disabled}
        items={control.options}
        onValueChange={(next) => {
          if (next != null) {
            onChange(next);
          }
        }}
        value={value}
      >
        <SelectTrigger aria-labelledby={labelId} size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectPopup alignItemWithTrigger={false}>
          {control.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
    </div>
  );
}

function SliderField({
  control,
  value,
  onChange,
}: {
  control: PreviewSliderControl;
  value: number;
  onChange: (value: number) => void;
}) {
  const labelId = useId();
  const format = control.format ?? defaultFormat(control.step);
  return (
    <div
      className={cn("flex flex-col gap-2", control.disabled && "opacity-64")}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={labelClassName} id={labelId}>
          {control.label}
        </span>
        <span className="font-mono text-foreground text-xs tabular-nums">
          {format(value)}
        </span>
      </div>
      <Slider
        aria-labelledby={labelId}
        disabled={control.disabled}
        max={control.max}
        min={control.min}
        onValueChange={(next) =>
          onChange(Array.isArray(next) ? (next[0] ?? control.min) : next)
        }
        step={control.step}
        value={value}
      />
    </div>
  );
}

function ToggleField({
  label,
  disabled,
  checked,
  onChange,
}: {
  label: string;
  disabled?: boolean;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the Switch renders the control inside the label
    <label
      className={cn(
        "flex min-h-8 cursor-pointer items-center justify-between gap-3 self-end",
        disabled && "cursor-not-allowed opacity-64"
      )}
    >
      <span className={labelClassName}>{label}</span>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </label>
  );
}

function ColorField({
  control,
  value,
  onChange,
}: {
  control: PreviewColorControl;
  value: string;
  onChange: (value: string) => void;
}) {
  const labelId = useId();
  const selected = control.options.find((o) => o.value === value);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className={labelClassName} id={labelId}>
          {control.label}
        </span>
        <span className="text-foreground text-xs">{selected?.label}</span>
      </div>
      <fieldset
        aria-labelledby={labelId}
        className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0"
      >
        {control.options.map((option) => {
          const active = option.value === value;
          return (
            <button
              aria-label={option.label}
              aria-pressed={active}
              className={cn(
                "relative size-8 cursor-pointer rounded-full border border-border p-0.5 outline-none transition-[box-shadow] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-64 sm:size-7",
                active &&
                  "ring-2 ring-foreground ring-offset-2 ring-offset-background"
              )}
              disabled={control.disabled}
              key={option.value}
              onClick={() => onChange(option.value)}
              title={option.label}
              type="button"
            >
              <span
                aria-hidden
                className="block size-full rounded-full"
                style={{
                  background:
                    option.colors.length > 1
                      ? `conic-gradient(${option.colors.join(", ")}, ${option.colors[0]})`
                      : option.colors[0],
                }}
              />
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}

function ControlField({
  control,
  value,
  onChange,
}: {
  control: PreviewControl;
  value: PreviewValue | undefined;
  onChange: (value: PreviewValue) => void;
}) {
  switch (control.type) {
    case "select":
      return (
        <SelectField
          control={control}
          onChange={onChange}
          value={String(value ?? "")}
        />
      );
    case "slider":
      return (
        <SliderField
          control={control}
          onChange={onChange}
          value={typeof value === "number" ? value : control.min}
        />
      );
    case "toggle":
      return (
        <ToggleField
          checked={value === true}
          disabled={control.disabled}
          label={control.label}
          onChange={onChange}
        />
      );
    case "color":
      return (
        <ColorField
          control={control}
          onChange={onChange}
          value={String(value ?? "")}
        />
      );
    default:
      return null;
  }
}

export interface PreviewControlsProps {
  /** The controls to show, in order. */
  controls: readonly PreviewControl[];
  values: PreviewValues;
  onChange: (key: string, value: PreviewValue) => void;
  /** Heading of the panel. Default "Customize". */
  title?: string;
  /** Buttons on the right of the heading (Replay, Reset, Copy code…). */
  actions?: ReactNode;
  className?: string;
}

/**
 * "Customize" panel for a docs preview: a grid of labelled selects, sliders
 * (with a value readout), toggles and colour swatches. Stateless — pair it
 * with `usePreviewControls` and `ComponentPreview controls`.
 */
export function PreviewControls({
  controls,
  values,
  onChange,
  title = "Customize",
  actions,
  className,
}: PreviewControlsProps) {
  return (
    <section
      aria-label={title}
      className={cn("@container flex flex-col gap-4", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 font-medium text-foreground text-sm">{title}</h3>
        {actions ? (
          <div className="flex flex-wrap items-center gap-1.5">{actions}</div>
        ) : null}
      </div>
      <div className="grid @3xl:grid-cols-3 @md:grid-cols-2 grid-cols-1 gap-x-6 gap-y-5">
        {controls.map((control) => (
          <ControlField
            control={control}
            key={control.key}
            onChange={(value) => onChange(control.key, value)}
            value={values[control.key]}
          />
        ))}
      </div>
    </section>
  );
}
