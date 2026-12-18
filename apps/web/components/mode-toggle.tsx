"use client";

import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect } from "react";
import { RadioGroupPrimitive, RadioPrimitive } from "./ui/radio-group";
import { SegmentedControl, SegmentedControlItem } from "./ui/segmented-control";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    target.isContentEditable ||
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT"
  );
}

// Keep the shortcut active even when the appearance popover is closed.
export function useModeShortcut() {
  const { setTheme, resolvedTheme } = useTheme();
  const pathname = usePathname();

  useEffect(() => {
    // Studio toolbar owns the D shortcut on /studio.
    if (pathname?.startsWith("/studio")) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "d" && event.key !== "D") {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isTypingTarget(event.target)) {
        return;
      }
      event.preventDefault();
      setTheme(resolvedTheme === "dark" ? "light" : "dark");
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, resolvedTheme, setTheme]);
}

export function ModeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <SegmentedControl
      aria-keyshortcuts="D"
      aria-label="Site theme"
      className="w-full"
      render={
        <RadioGroupPrimitive
          onValueChange={(value) => setTheme(String(value))}
          value={theme ?? "system"}
        />
      }
      size="sm"
    >
      {["Light", "Dark", "System"].map((label) => (
        <SegmentedControlItem
          className="flex-1"
          key={label}
          render={<RadioPrimitive.Root value={label.toLowerCase()} />}
        >
          {label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
