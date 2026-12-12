"use client";

import { Icon } from "@bklitui/icons";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@bklitui/studio/ui/dialog";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GithubStarCount } from "@/components/github-star-count";
import { GitHubIcon } from "@/components/icons/github";
import { Button } from "@/components/ui/button";
import { Frame, FramePanel } from "@/components/ui/frame";
import { getAnalyticsUrl, trackEvent } from "@/lib/analytics/track-client";
import { GITHUB_URL } from "@/lib/seo";
import {
  dismissStarPrompt,
  markStarPromptStarred,
  recordPageSeen,
  useStarPromptStatus,
} from "@/lib/star-prompt";
import { cn } from "@/lib/utils";
import siteOgImage from "../app/opengraph-image.png";

/** Lets the page settle before the dialog arrives. */
const SHOW_DELAY_MS = 900;

/** Base UI close reasons → the `method` sent with `star_prompt_dismiss`. */
const DISMISS_METHODS: Record<string, string> = {
  "close-press": "close_button",
  "escape-key": "escape",
  "outside-press": "backdrop",
};

function trackStarClick(location: string) {
  trackEvent("github_star_click", { location, url: getAnalyticsUrl() });
}

/** Starring hides the dialog and the sidebar card for 30 days. */
function StarButton({
  location,
  size = "xs",
  variant = "outline",
}: {
  location: string;
  size?: "xs" | "sm" | "lg";
  variant?: "outline" | "default";
}) {
  return (
    <Button
      className={size === "lg" ? "w-full sm:w-auto" : "w-fit"}
      onClick={() => {
        trackStarClick(location);
        markStarPromptStarred();
      }}
      render={<a href={GITHUB_URL} rel="noopener noreferrer" target="_blank" />}
      size={size}
      variant={variant}
    >
      <GitHubIcon aria-hidden />
      Star us
      <span
        className={cn(
          "flex items-center gap-0.5 tabular-nums",
          variant === "default" ? "opacity-64" : "text-muted-foreground"
        )}
      >
        <Icon className="size-3" name="IconStar" />
        <GithubStarCount />
      </span>
    </Button>
  );
}

/**
 * "Star the repo" dialog, centred in the viewport. Opens from the second page
 * of a visit. Any way of closing it (✕, "Maybe later", Escape, the backdrop)
 * counts as a dismissal: it stays away for 14 days and the docs sidebar
 * carries `StarPromptSidebarCard` instead. Starring hides both for 30 days.
 *
 * The site's Open Graph card sits behind the copy, faded into the panel, so
 * the prompt shows the product rather than describing it. The panel is always
 * dark to match that image.
 */
export function StarPrompt() {
  const pathname = usePathname();
  const status = useStarPromptStatus();
  const [eligible, setEligible] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  // The dialog opens on its own, not from a click, so land focus on the panel
  // rather than ringing "Star us" before the visitor has done anything.
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (recordPageSeen(pathname) < 2) {
      return;
    }
    const id = window.setTimeout(() => setEligible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [pathname]);

  const open = eligible && status === "open";
  // "Maybe later" and the ✕ both close with reason `close-press`; this tells
  // them apart in analytics.
  const laterPressedRef = useRef(false);

  useEffect(() => {
    if (open) {
      trackEvent("star_prompt_view", { url: getAnalyticsUrl() });
    }
  }, [open]);

  return (
    <Dialog
      onOpenChange={(next, details) => {
        if (!next && status === "open") {
          trackEvent("star_prompt_dismiss", {
            method: laterPressedRef.current
              ? "maybe_later"
              : (DISMISS_METHODS[details.reason] ?? details.reason),
            url: getAnalyticsUrl(),
          });
          laterPressedRef.current = false;
          dismissStarPrompt();
        }
      }}
      open={open}
    >
      <DialogPopup
        bottomStickOnMobile={false}
        className="dark max-w-md overflow-hidden bg-background text-foreground"
        closeProps={{ className: "absolute end-3 top-3 z-10" }}
        initialFocus={popupRef}
        ref={popupRef}
      >
        <div aria-hidden className="relative aspect-[1200/630] w-full">
          <Image
            alt=""
            className={cn(
              "object-cover transition-opacity duration-500 ease-out",
              imageLoaded ? "opacity-100" : "opacity-0"
            )}
            fill
            onLoad={() => setImageLoaded(true)}
            placeholder="empty"
            sizes="(min-width: 640px) 448px, 100vw"
            src={siteOgImage}
          />
          {/* Fade the card into the panel so the copy can sit over it. */}
          <div className="absolute inset-0 bg-linear-to-b from-background/0 via-background/40 to-background" />
          <div className="absolute inset-x-0 top-0 h-16 bg-linear-to-b from-background/60 to-transparent" />
        </div>

        <div className="relative -mt-16 flex flex-col items-center gap-2 px-6 pb-6 text-center sm:px-8 sm:pb-8">
          <DialogTitle className="text-balance font-semibold text-xl tracking-tight">
            Enjoying Bklit UI?
          </DialogTitle>
          <DialogDescription className="max-w-xs text-pretty text-muted-foreground text-sm leading-relaxed">
            It&apos;s free and open source. A star on GitHub helps more people
            find it, and keeps new charts coming.
          </DialogDescription>
          <div className="mt-4 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <StarButton location="star_prompt" size="lg" variant="default" />
            <DialogClose
              onClick={() => {
                laterPressedRef.current = true;
              }}
              render={
                <Button
                  className="w-full sm:w-auto"
                  size="lg"
                  variant="ghost"
                />
              }
            >
              Maybe later
            </DialogClose>
          </div>
        </div>
      </DialogPopup>
    </Dialog>
  );
}

/**
 * Docs right-rail version, shown once the dialog has been dismissed
 * and until the visitor clicks "Star us".
 */
export function StarPromptSidebarCard() {
  if (useStarPromptStatus() !== "dismissed") {
    return null;
  }
  return (
    <Frame className="mt-3 shrink-0">
      <FramePanel className="flex flex-col gap-1.5 p-4">
        <div className="text-balance font-medium text-foreground text-sm leading-tight">
          Enjoying Bklit UI?
        </div>
        <div className="text-muted-foreground text-xs leading-relaxed">
          A star on GitHub helps more people find it.
        </div>
        <div className="mt-2">
          <StarButton location="docs_toc" size="sm" />
        </div>
      </FramePanel>
    </Frame>
  );
}
