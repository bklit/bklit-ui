"use client";

import { Icon } from "@bklitui/icons";
import { Button } from "@/components/ui/button";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface DataUpdateOption<T extends string> {
  value: T;
  label: string;
}

/** Segmented switcher for the "Updating data smoothly" docs demos. */
export function DataUpdateSwitcher<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: readonly DataUpdateOption<T>[];
  value: T;
}) {
  return (
    <SegmentedControl
      aria-label={label}
      render={
        <RadioGroupPrimitive
          onValueChange={(next) => onChange(next as T)}
          value={value}
        />
      }
    >
      {options.map((option) => (
        <SegmentedControlItem
          key={option.value}
          render={<RadioPrimitive.Root value={option.value} />}
        >
          {option.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

/** Remounts the chart (via a `key` bump) to replay its enter animation. */
export function DataUpdateReplayButton({ onReplay }: { onReplay: () => void }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={<span className="inline-flex" />}>
          <Button
            aria-label="Replay animation"
            className="size-8 [&_svg]:size-4"
            onClick={onReplay}
            size="icon"
            type="button"
            variant="outline"
          >
            <Icon className="size-4" name="IconArrowRotateClockwise" />
          </Button>
        </TooltipTrigger>
        <TooltipPopup>Replay animation</TooltipPopup>
      </Tooltip>
    </TooltipProvider>
  );
}

/** Deterministic 0–1 noise so server and client renders match. */
export function seededNoise(seed: number) {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43_758.5453;
  return value - Math.floor(value);
}
