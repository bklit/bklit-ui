"use client";

import { Icon } from "@bklitui/icons";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerDescription,
  DrawerHeader,
  DrawerPopup,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

export type SnapDrawerSide = "right" | "bottom";

/** Inset drawer width (right side) and the room the stage leaves for it. */
export const SNAP_DRAWER_WIDTH = 380;
export const SNAP_DRAWER_RESERVE = SNAP_DRAWER_WIDTH + 16 * 2;
/** Bottom drawer height on phones, as a share of the viewport. */
export const SNAP_DRAWER_BOTTOM_VH = 0.6;

/**
 * coss inset drawer, non-modal: no backdrop, the page behind stays live, so
 * the chart previews every edit. Right side on wide screens, a bottom sheet
 * on phones. Escape or the close button dismisses it.
 */
export function SnapDrawer({
  open,
  onOpenChange,
  side,
  title,
  description,
  actions,
  fill = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: SnapDrawerSide;
  title: string;
  description?: string;
  /** Buttons next to the close button. */
  actions?: ReactNode;
  /** Take the full height even when the content is short (the data editor). */
  fill?: boolean;
  children: ReactNode;
}) {
  return (
    <Drawer
      disablePointerDismissal
      modal={false}
      onOpenChange={onOpenChange}
      open={open}
      position={side}
    >
      <DrawerPopup
        className={cn(
          "dark pointer-events-auto",
          side === "right" && "h-full max-w-[380px]",
          side === "bottom" && (fill ? "h-[60dvh]" : "max-h-[60dvh]")
        )}
        showBackdrop={false}
        showBar={side === "bottom"}
        variant="inset"
        viewportClassName="pointer-events-none"
      >
        <DrawerHeader
          className={cn(
            "flex-row items-start justify-between gap-3 border-b px-4 pt-3.5 pb-3 max-sm:pb-3",
            side === "bottom" && "pt-5"
          )}
        >
          <div className="flex min-w-0 flex-col gap-1">
            <DrawerTitle className="font-medium font-sans text-sm leading-5">
              {title}
            </DrawerTitle>
            {description ? (
              <DrawerDescription className="text-xs">
                {description}
              </DrawerDescription>
            ) : null}
          </div>
          <div className="-me-1.5 flex shrink-0 items-center gap-1">
            {actions}
            <DrawerClose
              render={
                <Button
                  aria-label={`Close ${title.toLowerCase()}`}
                  className="size-8"
                  size="icon"
                  type="button"
                  variant="ghost"
                />
              }
            >
              <Icon className="size-4" name="IconCrossSmall" />
            </DrawerClose>
          </div>
        </DrawerHeader>
        {children}
      </DrawerPopup>
    </Drawer>
  );
}
