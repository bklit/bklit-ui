"use client";

import { Icon } from "@bklitui/icons";
import { type ReactNode, useId } from "react";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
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
  CustomizeColorControl,
  CustomizeControl,
  CustomizeRule,
  CustomizeSegmentedControl,
  CustomizeSelectControl,
  CustomizeSliderControl,
  CustomizeValue,
  CustomizeValues,
} from "./types";

/** Readout with as many decimals as the step (1 → 0, 0.1 → 1), plus `suffix`. */
function sliderFormat(control: CustomizeSliderControl) {
  if (control.format) {
    return control.format;
  }
  const digits =
    control.decimals ??
    Math.min(3, Math.max(0, Math.ceil(-Math.log10(control.step))));
  const suffix = control.suffix ?? "";
  return (value: number) => `${value.toFixed(digits)}${suffix}`;
}

function matchesValue(
  value: CustomizeValue | undefined,
  target: CustomizeValue | readonly CustomizeValue[]
) {
  return Array.isArray(target)
    ? (target as readonly CustomizeValue[]).includes(value as CustomizeValue)
    : value === target;
}

/** True when every rule holds for `values` (and when there are no rules). */
export function rulesMatch(
  rules: readonly CustomizeRule[] | undefined,
  values: CustomizeValues
) {
  return (rules ?? []).every((rule) => {
    const value = values[rule.key];
    if (rule.equals !== undefined && !matchesValue(value, rule.equals)) {
      return false;
    }
    if (rule.not !== undefined && matchesValue(value, rule.not)) {
      return false;
    }
    if (rule.truthy !== undefined && Boolean(value) !== rule.truthy) {
      return false;
    }
    return true;
  });
}

const labelClassName = "text-muted-foreground text-xs";

export function SelectField({
  control,
  value,
  onChange,
}: {
  control: CustomizeSelectControl;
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

export function SliderField({
  control,
  value,
  onChange,
}: {
  control: CustomizeSliderControl;
  value: number;
  onChange: (value: number) => void;
}) {
  const labelId = useId();
  const format = sliderFormat(control);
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

export function ToggleField({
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
  control: CustomizeColorControl;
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

export function SegmentedField({
  control,
  value,
  onChange,
}: {
  control: CustomizeSegmentedControl;
  value: string;
  onChange: (value: string) => void;
}) {
  const labelId = useId();
  return (
    <div
      className={cn("flex flex-col gap-2", control.disabled && "opacity-64")}
    >
      <span className={labelClassName} id={labelId}>
        {control.label}
      </span>
      <SegmentedControl
        aria-labelledby={labelId}
        className="w-full"
        render={
          <RadioGroupPrimitive
            disabled={control.disabled}
            onValueChange={(next) => onChange(String(next))}
            value={value}
          />
        }
        size="sm"
      >
        {control.options.map((option) => (
          <SegmentedControlItem
            className="flex-1"
            key={option.value}
            render={<RadioPrimitive.Root value={option.value} />}
          >
            {option.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}

function ControlField({
  control,
  value,
  onChange,
}: {
  control: CustomizeControl;
  value: CustomizeValue | undefined;
  onChange: (value: CustomizeValue) => void;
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
    case "segmented":
      return (
        <SegmentedField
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

/** Controls per `group`, in the order the groups first appear. */
function byGroup(controls: readonly CustomizeControl[], fallback: string) {
  const groups = new Map<string, CustomizeControl[]>();
  for (const control of controls) {
    const name = control.group ?? fallback;
    groups.set(name, [...(groups.get(name) ?? []), control]);
  }
  return [...groups];
}

/** Groups that start open; the rest fold until needed. */
const OPEN_GROUPS = 2;

function ControlGroup({
  title,
  defaultOpen,
  children,
}: {
  title: string;
  defaultOpen: boolean;
  children: ReactNode;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger className="group flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-sm font-medium text-foreground text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {title}
        <Icon
          className="size-4 text-muted-foreground transition-transform duration-200 group-data-[panel-open]:rotate-180 motion-reduce:transition-none"
          name="IconChevronDownSmall"
        />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="px-1 pt-1 pb-5">{children}</div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export interface CustomizeFieldsProps {
  /** The controls to show, in order. */
  controls: readonly CustomizeControl[];
  values: CustomizeValues;
  onChange: (key: string, value: CustomizeValue) => void;
  /** Heading of the panel. Default "Customize". */
  title?: string;
  /** Buttons on the right of the heading (Replay, Reset, Copy code…). */
  actions?: ReactNode;
  className?: string;
}

/**
 * "Customize" panel for a docs preview: a grid of labelled selects, segmented
 * pickers, sliders (with a value readout), toggles and colour swatches.
 * Stateless — `CustomizePanel` wires it to `useCustomize`.
 */
export function CustomizeFields({
  controls,
  values,
  onChange,
  title = "Customize",
  actions,
  className,
}: CustomizeFieldsProps) {
  const shown = controls.filter((control) =>
    rulesMatch(control.visibleWhen, values)
  );
  const grouped = controls.some(({ group }) => group)
    ? byGroup(shown, title)
    : null;
  const grid = (fields: readonly CustomizeControl[]) => (
    <div className="grid @3xl:grid-cols-3 @md:grid-cols-2 grid-cols-1 gap-x-6 gap-y-5">
      {fields.map((control) => (
        <ControlField
          control={
            control.disabledWhen && rulesMatch(control.disabledWhen, values)
              ? { ...control, disabled: true }
              : control
          }
          key={control.key}
          onChange={(value) => onChange(control.key, value)}
          value={values[control.key]}
        />
      ))}
    </div>
  );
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
      {grouped ? (
        <div className="flex flex-col divide-y divide-border border-border border-y">
          {grouped.map(([name, group], index) => (
            <ControlGroup
              defaultOpen={index < OPEN_GROUPS}
              key={name}
              title={name}
            >
              {grid(group)}
            </ControlGroup>
          ))}
        </div>
      ) : (
        grid(shown)
      )}
    </section>
  );
}
