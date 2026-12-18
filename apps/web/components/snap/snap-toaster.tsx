"use client";

import { Icon } from "@bklitui/icons";
import type { CSSProperties } from "react";
import { Toaster } from "sonner";
import { Spinner } from "@/components/ui/spinner";

/**
 * Share-route toasts, top centre (the menu bar owns the bottom). Mounted in
 * `app/share/layout.tsx`, outside the exported canvas, so captures never see
 * a toast.
 *
 * Don't swap this for Base UI's Toast: its `Toast.Content` watches its subtree
 * with a MutationObserver and re-renders on every mutation, and `<Icon>`
 * re-sets its `innerHTML` on every render, so an icon in a toast loops
 * forever and freezes the page. Sonner measures on layout instead.
 */
export function SnapToaster() {
  return (
    <Toaster
      className="dark"
      gap={8}
      icons={{
        success: (
          <Icon
            className="size-4 text-success-foreground"
            name="IconCircleCheck"
          />
        ),
        error: (
          <Icon
            className="size-4 text-destructive-foreground"
            name="IconExclamationCircle"
          />
        ),
        loading: <Spinner className="size-4 text-muted-foreground" />,
      }}
      mobileOffset={{ top: 60, left: 12, right: 12 }}
      offset={{ top: 64 }}
      position="top-center"
      // Sonner's own stacking and icon layout, in the site's popover colours
      // (same surface as the menu bar) and the page font.
      style={
        {
          fontFamily: "inherit",
          "--normal-bg": "var(--popover)",
          "--normal-border": "var(--border)",
          "--normal-text": "var(--popover-foreground)",
          "--border-radius": "var(--radius-xl)",
        } as CSSProperties
      }
      theme="dark"
      toastOptions={{
        classNames: {
          toast:
            "shadow-[0_4px_12px_-6px_rgb(0_0_0/0.3)]! items-start! gap-2.5! px-3.5! py-3!",
          icon: "mt-0.5",
          title: "font-medium! leading-5!",
          description: "text-muted-foreground! text-xs!",
        },
      }}
      visibleToasts={3}
    />
  );
}
