import type { StudioUrlState } from "@/lib/studio-parsers";
import { getSeriesPipeValue } from "@/lib/studio-series-line-props";

/** `<Area dither>` / `<Bar dither>` defaults (see `resolveDither` in `@bklitui/ui`). */
const DITHER_DEFAULTS = {
  cell: 3,
  gap: 0,
  gamma: 1,
  tint: 0.1,
  relative: 0.35,
} as const;

type DitherOptionKey = keyof typeof DITHER_DEFAULTS;

const DITHER_STATE_KEYS = {
  cell: "ditherCell",
  gap: "ditherGap",
  gamma: "ditherGamma",
  tint: "ditherTint",
  relative: "ditherRelative",
} as const satisfies Record<DitherOptionKey, keyof StudioUrlState>;

/**
 * Non-default dither options for one series, or `true` when every option is
 * at its default, or `undefined` when dither is off.
 */
export function studioDitherProp(
  state: StudioUrlState,
  seriesIndex: number,
  kind: "area" | "bar"
): true | Partial<Record<DitherOptionKey, number>> | undefined {
  if (!getSeriesPipeValue(state, "dither", seriesIndex)) {
    return undefined;
  }
  const options: Partial<Record<DitherOptionKey, number>> = {};
  for (const option of Object.keys(DITHER_DEFAULTS) as DitherOptionKey[]) {
    if (option === "relative" && kind !== "area") {
      continue;
    }
    const value = getSeriesPipeValue(
      state,
      DITHER_STATE_KEYS[option],
      seriesIndex
    );
    if (value !== DITHER_DEFAULTS[option]) {
      options[option] = value;
    }
  }
  return Object.keys(options).length > 0 ? options : true;
}

/** ` dither` / ` dither={{ … }}` JSX attribute (empty when dither is off). */
export function studioDitherCodegen(
  state: StudioUrlState,
  seriesIndex: number,
  kind: "area" | "bar"
): string {
  const dither = studioDitherProp(state, seriesIndex, kind);
  if (dither === undefined) {
    return "";
  }
  if (dither === true) {
    return " dither";
  }
  const body = Object.entries(dither)
    .map(([key, value]) => `${key}: ${value}`)
    .join(", ");
  return ` dither={{ ${body} }}`;
}
