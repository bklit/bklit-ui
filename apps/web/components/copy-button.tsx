"use client";

import { Icon } from "@bklitui/icons";
import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CopyStatus = "idle" | "copied" | "failed";

export function useCopyFeedback() {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy(text: string) {
    let success = false;
    try {
      await navigator.clipboard.writeText(text);
      success = true;
    } catch {
      // Clipboard access can be blocked even in secure contexts.
    }
    setStatus(success ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("idle"), 1800);
    return success;
  }

  return { copy, status };
}

const stateClass =
  "col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-[translate,scale,opacity] duration-180 ease-[cubic-bezier(.23,1,.32,1)] group-focus-visible/copy:transition-none";

export function CopyAction({
  status,
  label = "Copy prompt",
  className,
  children,
  size = "sm",
  variant = "outline",
  ...props
}: ButtonProps & { status: CopyStatus; label?: string }) {
  const done = status !== "idle";
  const feedback = status === "failed" ? "Copy failed" : "Copied";

  return (
    <Button
      className={cn("group/copy", className)}
      size={size}
      variant={variant}
      {...props}
    >
      <span
        aria-hidden
        className="grid place-items-center motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-[cubic-bezier(.23,1,.32,1)] motion-safe:group-[:active:not(:focus-visible)]/copy:scale-[.97]"
      >
        <span
          className={cn(
            stateClass,
            done && "opacity-0 motion-safe:-translate-y-1 motion-safe:scale-95"
          )}
        >
          <Icon data-icon="inline-start" name="IconClipboard2" />
          {label}
        </span>
        <span
          className={cn(
            stateClass,
            !done && "opacity-0 motion-safe:translate-y-1 motion-safe:scale-95"
          )}
        >
          <Icon
            data-icon="inline-start"
            name={
              status === "failed" ? "IconExclamationCircle" : "IconCheckmark1"
            }
          />
          {label && feedback}
        </span>
      </span>
      <span aria-live="polite" className="sr-only">
        {done ? feedback : label}
      </span>
      {children}
    </Button>
  );
}

export function CopyButton({
  text,
  className,
  "aria-label": ariaLabel,
}: {
  text: string;
  className?: string;
  "aria-label"?: string;
}) {
  const { copy, status } = useCopyFeedback();

  return (
    <CopyAction
      aria-label={ariaLabel ?? "Copy"}
      className={className}
      label=""
      onClick={() => copy(text)}
      size="icon-sm"
      status={status}
      type="button"
      variant="ghost"
    />
  );
}
