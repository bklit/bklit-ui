"use client";

import { useEffect, useState } from "react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

const APPLE_PLATFORM = /Mac|iPhone|iPad/;

const HINTS = [
  { key: "V", label: "Paste data" },
  { key: "C", label: "Copy image" },
  { key: "S", label: "Save PNG" },
] as const;

/** The shortcut modifier label: ⌘ on Apple devices, Ctrl elsewhere. */
export function useModKey() {
  const [mod, setMod] = useState("⌘");
  useEffect(() => {
    if (!APPLE_PLATFORM.test(navigator.platform)) {
      setMod("Ctrl");
    }
  }, []);
  return mod;
}

/** "⌘ V Paste data  ⌘ C Copy image  ⌘ S Save PNG" (Ctrl off Apple). */
export function SnapShortcutHints({ className }: { className?: string }) {
  const mod = useModKey();
  return (
    <ul
      aria-label="Keyboard shortcuts"
      className={cn(
        "items-center gap-4 text-muted-foreground text-xs",
        className
      )}
    >
      {HINTS.map((hint) => (
        <li className="flex items-center gap-1.5" key={hint.key}>
          <KbdGroup>
            <Kbd>{mod}</Kbd>
            <Kbd>{hint.key}</Kbd>
          </KbdGroup>
          <span>{hint.label}</span>
        </li>
      ))}
    </ul>
  );
}
