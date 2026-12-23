"use client";

import type { MotionValue } from "motion/react";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Where the pointer (or keyboard cursor) is along a bar chart's value axis, in
 * plot pixels. Keyed by chart container, like the crosshair store: the layers
 * that read it are siblings with no shared provider, and only they re-render
 * as the pointer moves.
 */
export interface BarValuePointer {
  along: number;
  /** `along`, eased. One value for everything drawn at the pointer, so the
   * line, the pill and the marks move as one. */
  eased: MotionValue<number>;
  source: "pointer" | "keyboard";
}

interface Store {
  state: BarValuePointer | null;
  listeners: Set<() => void>;
}

const stores = new WeakMap<HTMLElement, Store>();

function storeFor(container: HTMLElement): Store {
  let store = stores.get(container);
  if (!store) {
    store = { state: null, listeners: new Set() };
    stores.set(container, store);
  }
  return store;
}

export function setBarValuePointer(
  container: HTMLElement,
  state: BarValuePointer | null
) {
  const store = storeFor(container);
  const prev = store.state;
  if (
    prev === state ||
    (state && prev?.along === state.along && prev.source === state.source)
  ) {
    return;
  }
  store.state = state;
  for (const listener of store.listeners) {
    listener();
  }
}

const noopUnsubscribe = () => undefined;
const serverSnapshot = () => null;

export function useBarValuePointer(
  container: HTMLElement | null
): BarValuePointer | null {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!container) {
        return noopUnsubscribe;
      }
      const { listeners } = storeFor(container);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    [container]
  );
  const read = () => (container ? storeFor(container).state : null);
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}
