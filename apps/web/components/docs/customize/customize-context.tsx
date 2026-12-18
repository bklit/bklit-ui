"use client";

import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CustomizeValue, CustomizeValues } from "./types";

interface CustomizeState {
  codeRef: RefObject<(() => string) | null>;
  overrides: CustomizeValues;
  setOverrides: (update: (prev: CustomizeValues) => CustomizeValues) => void;
  replay: number;
  setReplay: (update: (prev: number) => number) => void;
}

const CustomizeContext = createContext<CustomizeState | null>(null);

/** Generate the panel's current snippet only when the preview action needs it. */
export function useCustomizeCodeRef() {
  return useContext(CustomizeContext)?.codeRef;
}

/**
 * Shares control values between a preview and its "Customize" panel, which
 * render in different slots (see `ComponentPreview controls`).
 */
export function CustomizeProvider({ children }: { children: ReactNode }) {
  const codeRef = useRef<(() => string) | null>(null);
  const [overrides, setOverrides] = useState<CustomizeValues>({});
  const [replay, setReplay] = useState(0);
  const value = useMemo(
    () => ({ codeRef, overrides, setOverrides, replay, setReplay }),
    [overrides, replay]
  );
  return (
    <CustomizeContext.Provider value={value}>
      {children}
    </CustomizeContext.Provider>
  );
}

export interface CustomizeApi<T extends CustomizeValues> {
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
export function useCustomize<T extends CustomizeValues>(
  defaults: T
): CustomizeApi<T> {
  const shared = useContext(CustomizeContext);
  const [localOverrides, setLocalOverrides] = useState<CustomizeValues>({});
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
    (key: string, value: CustomizeValue) =>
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
