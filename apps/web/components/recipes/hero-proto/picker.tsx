"use client";

// PROTO(recipes-hero): live picker between hero directions. Shown in
// development and on Vercel preview deploys only; production always renders
// RecipesHero. Remove: delete this folder and the PROTO(recipes-hero) block in
// recipes-gallery.tsx.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { RecipesHero, type RecipesHeroSlots } from "../recipes-hero";
import { RecipesHeroBar, RecipesHeroIndex } from "./variants";

export const RECIPES_HERO_PROTO =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";

const VARIANTS = [
  { name: "Split", Component: RecipesHero },
  { name: "Bar", Component: RecipesHeroBar },
  { name: "Index", Component: RecipesHeroIndex },
] as const;

const PICKER_CSS = `
.proto-picker {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2147483647;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(10, 10, 10, 0.82);
  -webkit-backdrop-filter: blur(12px) saturate(1.4);
  backdrop-filter: blur(12px) saturate(1.4);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.08) inset,
    0 8px 24px rgba(0, 0, 0, 0.24),
    0 2px 6px rgba(0, 0, 0, 0.12);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 13px;
  line-height: 1;
  -webkit-font-smoothing: antialiased;
  user-select: none;
  -webkit-user-select: none;
}
.proto-picker-highlight {
  position: absolute;
  top: 4px;
  left: 0;
  height: 28px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  will-change: transform;
}
.proto-picker[data-ready] .proto-picker-highlight {
  transition:
    transform 250ms cubic-bezier(0.23, 1, 0.32, 1),
    width 250ms cubic-bezier(0.23, 1, 0.32, 1);
}
@media (prefers-reduced-motion: reduce) {
  .proto-picker[data-ready] .proto-picker-highlight { transition: none; }
}
.proto-picker-item {
  position: relative;
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  font: inherit;
  cursor: pointer;
  transition: color 150ms ease-out;
}
.proto-picker-item:hover { color: rgba(255, 255, 255, 0.85); }
.proto-picker-item:active { transform: scale(0.97); }
.proto-picker-item:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.4);
  outline-offset: 2px;
}
.proto-picker-item[data-active] { color: #fff; }
`;

const FORM_FIELD = /^(INPUT|TEXTAREA|SELECT)$/;

function readVariant(): number {
  const v = Number.parseInt(
    new URLSearchParams(window.location.search).get("v") ?? "",
    10
  );
  return v >= 1 && v <= VARIANTS.length ? v - 1 : 0;
}

export function RecipesHeroProto(slots: RecipesHeroSlots) {
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (index: number) => {
    const next = (index + VARIANTS.length) % VARIANTS.length;
    setCurrent(next);
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(next + 1));
    window.history.replaceState(window.history.state, "", url);
  };
  const selectRef = useRef(select);
  selectRef.current = select;
  const currentRef = useRef(current);
  currentRef.current = current;

  useEffect(() => {
    setCurrent(readVariant());
    // Enable the slide only after first paint, so load doesn't animate.
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setReady(true))
    );
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (FORM_FIELD.test(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const num = Number.parseInt(event.key, 10);
      if (num >= 1 && num <= VARIANTS.length) {
        selectRef.current(num - 1);
      } else if (event.key === "ArrowRight") {
        selectRef.current(currentRef.current + 1);
      } else if (event.key === "ArrowLeft") {
        selectRef.current(currentRef.current - 1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useLayoutEffect(() => {
    const move = () => {
      const el = itemRefs.current[current];
      const highlight = highlightRef.current;
      if (el && highlight) {
        highlight.style.width = `${el.offsetWidth}px`;
        highlight.style.transform = `translateX(${el.offsetLeft}px)`;
      }
    };
    move();
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [current]);

  const { Component } = VARIANTS[current] ?? VARIANTS[0];

  return (
    <>
      <Component {...slots} />
      <style>{PICKER_CSS}</style>
      <nav
        aria-label="Prototype variants"
        className="proto-picker"
        data-ready={ready ? "" : undefined}
        ref={navRef}
      >
        <span
          aria-hidden="true"
          className="proto-picker-highlight"
          ref={highlightRef}
        />
        {VARIANTS.map((variant, i) => (
          <button
            aria-current={i === current ? "true" : undefined}
            className="proto-picker-item"
            data-active={i === current ? "" : undefined}
            key={variant.name}
            onClick={() => select(i)}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
          >
            {variant.name}
          </button>
        ))}
      </nav>
    </>
  );
}
