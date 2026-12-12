"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { PreviewValue, PreviewValues } from "./types";

interface PreviewControlsState {
  overrides: PreviewValues;
  setOverrides: (update: (prev: PreviewValues) => PreviewValues) => void;
  replay: number;
  setReplay: (update: (prev: number) => number) => void;
}

const PreviewControlsContext = createContext<PreviewControlsState | null>(null);

/**
 * Shares control values between a preview and its "Customize" panel, which
 * render in different slots (see `ComponentPreview controls`).
 */
export function PreviewControlsProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<PreviewValues>({});
  const [replay, setReplay] = useState(0);
  const value = useMemo(
    () => ({ overrides, setOverrides, replay, setReplay }),
    [overrides, replay]
  );
  return (
    <PreviewControlsContext.Provider value={value}>
      {children}
    </PreviewControlsContext.Provider>
  );
}

export interface PreviewControlsApi<T extends PreviewValues> {
  /** `defaults` merged with whatever the user changed. */
  values: T;
  setValue: <K extends keyof T & string>(key: K, value: T[K]) => void;
  /** Back to `defaults`; also replays. */
  reset: () => void;
  /** Bumps on every replay: put it in the preview's `key`. */
  replay: number;
  triggerReplay: () => void;
}

/**
 * Read and write the shared values. Call it with the same `defaults` in the
 * preview and in the controls. Outside a provider it keeps local state, so a
 * demo still works on its own.
 */
export function usePreviewControls<T extends PreviewValues>(
  defaults: T
): PreviewControlsApi<T> {
  const shared = useContext(PreviewControlsContext);
  const [localOverrides, setLocalOverrides] = useState<PreviewValues>({});
  const [localReplay, setLocalReplay] = useState(0);
  const overrides = shared?.overrides ?? localOverrides;
  const setOverrides = shared?.setOverrides ?? setLocalOverrides;
  const replay = shared?.replay ?? localReplay;
  const setReplay = shared?.setReplay ?? setLocalReplay;

  const values = useMemo(
    () => ({ ...defaults, ...overrides }) as T,
    [defaults, overrides]
  );
  const setValue = useCallback(
    (key: string, value: PreviewValue) =>
      setOverrides((prev) => ({ ...prev, [key]: value })),
    [setOverrides]
  );
  const triggerReplay = useCallback(() => setReplay((r) => r + 1), [setReplay]);
  const reset = useCallback(() => {
    setOverrides(() => ({}));
    setReplay((r) => r + 1);
  }, [setOverrides, setReplay]);

  return { values, setValue, reset, replay, triggerReplay };
}
