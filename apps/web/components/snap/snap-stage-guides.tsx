"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";

const GUIDE = "rgb(255 255 255 / 0.07)";

/**
 * Drafting lines on the stage: the canvas edges run out to the viewport,
 * fading as they go, with registration marks on two corners. Editor chrome
 * only, never exported (it sits outside the captured canvas).
 */
export function SnapStageGuides() {
  const ref = useRef<HTMLDivElement>(null);

  // Each line fades out exactly at the viewport edge, so measure how far that
  // is from the canvas on every side.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const reach = {
        "--guide-left": rect.left,
        "--guide-right": vw - rect.right,
        "--guide-top": rect.top,
        "--guide-bottom": vh - rect.bottom,
      };
      for (const [name, px] of Object.entries(reach)) {
        el.style.setProperty(name, `${Math.max(0, Math.round(px))}px`);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    // The stage also moves without resizing (data panel docking).
    window.addEventListener("resize", measure);
    window.addEventListener("transitionend", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("transitionend", measure);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      ref={ref}
      style={
        {
          "--guide-left": "50vw",
          "--guide-right": "50vw",
          "--guide-top": "50vh",
          "--guide-bottom": "50vh",
        } as CSSProperties
      }
    >
      {(["top-0", "bottom-0"] as const).map((edge) => (
        <div className={`absolute inset-x-0 h-px ${edge}`} key={edge}>
          <GuideLine className="right-full w-(--guide-left)" to="left" />
          <GuideLine className="left-full w-(--guide-right)" to="right" />
        </div>
      ))}
      {(["left-0", "right-0"] as const).map((edge) => (
        <div className={`absolute inset-y-0 w-px ${edge}`} key={edge}>
          <GuideLine className="bottom-full h-(--guide-top)" to="top" />
          <GuideLine className="top-full h-(--guide-bottom)" to="bottom" />
        </div>
      ))}
      <RegistrationMark className="-top-3 -left-3" />
      <RegistrationMark className="-right-3 -bottom-3" />
    </div>
  );
}

/** One arm of a guide, solid at the canvas edge and gone at the viewport. */
function GuideLine({
  className,
  to,
}: {
  className: string;
  to: "left" | "right" | "top" | "bottom";
}) {
  const vertical = to === "top" || to === "bottom";
  return (
    <div
      className={`absolute ${vertical ? "inset-x-0" : "inset-y-0"} ${className}`}
      style={{ background: `linear-gradient(to ${to}, ${GUIDE}, transparent)` }}
    />
  );
}

/**
 * Stacked above the canvas (the canvas has no z-index) so the cross reads
 * whole over the corner instead of being clipped to an L.
 */
function RegistrationMark({ className }: { className: string }) {
  return (
    <div className={`absolute z-10 size-6 mix-blend-difference ${className}`}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-white/30" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-white/30" />
    </div>
  );
}
