"use client";

import { Icon } from "@bklitui/icons";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCustomize } from "./customize-context";
import { CustomizeFields } from "./customize-fields";
import type {
  CustomizeControl,
  CustomizeValue,
  CustomizeValues,
} from "./types";

export interface CustomizePanelProps<T extends CustomizeValues> {
  /** Controls to show, in order (hand-written or from `studioControls`). */
  controls: readonly CustomizeControl[];
  /** Same object the preview passes to `useCustomize`. */
  defaults: T;
  /** Usage code for the current values; adds a "Copy code" button. */
  code?: (values: T) => string;
  /**
   * Runs instead of a plain `setValue` (e.g. picking an effect also applies
   * its preset). Call `set` for every key you change.
   */
  onChange?: (
    key: string,
    value: CustomizeValue,
    set: (key: string, value: CustomizeValue) => void,
    values: T
  ) => void;
  /** Runs instead of the default reset (back to `defaults` + replay). */
  onReset?: (api: {
    reset: () => void;
    set: (key: string, value: CustomizeValue) => void;
    values: T;
  }) => void;
  /**
   * Extra buttons after Replay (e.g. "New data"). The last button carries the
   * outline style, so Replay turns ghost when this is set.
   */
  actions?: (api: {
    set: (key: string, value: CustomizeValue) => void;
    values: T;
  }) => ReactNode;
  /** Hide Replay for previews without an enter animation. */
  replay?: boolean;
  title?: string;
}

/**
 * The docs "Customize" card: heading, [Copy code] [Reset] [Replay] and a grid
 * of controls. Pair with a preview that calls `useCustomize(defaults)` inside
 * `ComponentPreview controls={…}`.
 */
export function CustomizePanel<T extends CustomizeValues>({
  controls,
  defaults,
  code,
  onChange,
  onReset,
  replay = true,
  actions,
  title,
}: CustomizePanelProps<T>) {
  const { values, setValue, reset, triggerReplay } = useCustomize(defaults);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  if (process.env.NODE_ENV !== "production") {
    for (const control of controls) {
      if (!(control.key in defaults)) {
        console.warn(`CustomizePanel: no default for "${control.key}"`);
      }
    }
  }

  const set = setValue as (key: string, value: CustomizeValue) => void;
  const change = (key: string, value: CustomizeValue) => {
    if (onChange) {
      onChange(key, value, set, values);
    } else {
      set(key, value);
    }
  };

  const copy = () => {
    if (!code) {
      return;
    }
    navigator.clipboard.writeText(code(values)).then(() => {
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1200);
    });
  };

  return (
    <CustomizeFields
      actions={
        <>
          {code ? (
            <Button onClick={copy} size="xs" variant="ghost">
              <Icon name={copied ? "IconCheckmark1" : "IconClipboard2"} />
              {copied ? "Copied" : "Copy code"}
            </Button>
          ) : null}
          <Button
            onClick={() =>
              onReset ? onReset({ reset, set, values }) : reset()
            }
            size="xs"
            variant="ghost"
          >
            Reset
          </Button>
          {replay ? (
            <Button
              onClick={triggerReplay}
              size="xs"
              variant={actions ? "ghost" : "outline"}
            >
              <Icon name="IconArrowRotateClockwise" />
              Replay
            </Button>
          ) : null}
          {actions?.({ set, values })}
        </>
      }
      controls={controls}
      onChange={change}
      title={title}
      values={values}
    />
  );
}
