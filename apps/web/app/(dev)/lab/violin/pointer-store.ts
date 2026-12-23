/**
 * Where the pointer (or keyboard cursor) is in a violin chart, in plot pixels.
 * Keyed by chart container, like the library's crosshair store: the layers
 * that read it are siblings with no shared provider. Only the read-outs
 * subscribe, so moving along a violin never re-renders the chart.
 */

import { useCallback, useSyncExternalStore } from "react";

export interface ViolinPointerState {
  /** Position along the value axis. */
  along: number;
  source: "pointer" | "keyboard";
}

interface Store {
  state: ViolinPointerState | null;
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

export function setViolinPointer(
  container: HTMLElement,
  state: ViolinPointerState | null
) {
  const store = storeFor(container);
  if (
    store.state === state ||
    (state &&
      store.state?.along === state.along &&
      store.state.source === state.source)
  ) {
    return;
  }
  store.state = state;
  for (const listener of store.listeners) {
    listener();
  }
}

export function useViolinPointer(
  container: HTMLElement | null
): ViolinPointerState | null {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!container) {
        return () => undefined;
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
  return useSyncExternalStore(subscribe, read, () => null);
}
