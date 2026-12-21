"use client";

import { Icon } from "@bklitui/icons";
import { useSearchParams } from "next/navigation";
import {
  type ReactNode,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SiteShell } from "@/components/design/site-shell";
import { Contour } from "./contour";
import { Orbit } from "./orbit";
import "./picker.css";

const names = ["Current", "Contour", "Orbit"];

function select(index: number) {
  const url = new URL(window.location.href);
  url.searchParams.set("v", String(index + 1));
  window.history.replaceState(null, "", url);
}

export function NotFoundLab({ current }: { current: ReactNode }) {
  const value = useSearchParams().get("v");
  // Keep the last preview visible while the original 404 loads its chart chunk.
  const active = useDeferredValue(
    Math.max(
      0,
      names.findIndex((_, i) => String(i + 1) === value)
    )
  );
  const [take, replay] = useState(0);
  const picker = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const item = picker.current?.querySelectorAll("button")[active];
    const mark = highlight.current;
    if (!(item && mark)) {
      return;
    }
    const position = () => {
      mark.style.width = `${item.offsetWidth}px`;
      mark.style.transform = `translateX(${item.offsetLeft}px)`;
    };
    position();
    window.addEventListener("resize", position);
    return () => window.removeEventListener("resize", position);
  }, [active]);

  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        picker.current?.setAttribute("data-ready", "");
      });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target;
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            target.closest("input, textarea, select, [role=dialog]")))
      ) {
        return;
      }
      if (event.key === "ArrowRight") {
        select((active + 1) % names.length);
      } else if (event.key === "ArrowLeft") {
        select((active + names.length - 1) % names.length);
      } else if (event.key.toLowerCase() === "r") {
        replay((n) => n + 1);
      } else if (names[Number(event.key) - 1]) {
        select(Number(event.key) - 1);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <>
      {active === 0 ? (
        <div key={take}>{current}</div>
      ) : (
        <SiteShell>
          {active === 1 && <Contour key={take} />}
          {active === 2 && <Orbit key={take} />}
        </SiteShell>
      )}
      <nav
        aria-label="Prototype variants"
        className="proto-picker"
        ref={picker}
      >
        <span aria-hidden className="proto-picker-highlight" ref={highlight} />
        {names.map((name, i) => (
          <button
            aria-current={active === i ? "true" : undefined}
            className="proto-picker-item"
            data-active={active === i ? "" : undefined}
            key={name}
            onClick={() => select(i)}
            type="button"
          >
            {name}
          </button>
        ))}
        <span aria-hidden className="proto-picker-divider" />
        <button
          aria-label="Replay animation (R)"
          className="proto-picker-item proto-picker-replay"
          onClick={() => replay((n) => n + 1)}
          type="button"
        >
          <Icon className="size-3.5" name="IconArrowRotateClockwise" />
        </button>
      </nav>
    </>
  );
}
