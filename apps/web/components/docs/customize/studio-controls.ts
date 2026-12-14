import type { ChartSlug } from "@bklitui/studio";
import {
  STUDIO_DOCS_PICKER_OPTIONS,
  type StudioDocsControl,
  studioDocsControls,
} from "@bklitui/studio/docs-controls";
import { CHART_COLOR_OPTIONS } from "./color-options";
import { PATTERN_OPTIONS } from "./pattern-options";
import type { CustomizeControl, CustomizeRule } from "./types";

/**
 * A control taken from Studio's sidebar for `slug`. `studio` is the Studio
 * URL-state key; the rest overrides what Studio says (label, range, options…).
 */
export type StudioPick = {
  studio: string;
  /** Layer id when the key appears on several layers (e.g. `line.grid`). */
  componentId?: string;
  /** Force a control type (e.g. `segmented` instead of `select`). */
  as?: "select" | "segmented" | "slider" | "toggle" | "color";
} & Partial<Omit<CustomizeControl, "type">> &
  Record<string, unknown>;

/** A Studio key, a Studio key with overrides, or a hand-written control. */
export type CustomizePick = string | StudioPick | CustomizeControl;

function isStudioPick(pick: CustomizePick): pick is StudioPick {
  return typeof pick === "object" && "studio" in pick;
}

function decimalsFor(step: number) {
  return Math.min(3, Math.max(0, Math.ceil(-Math.log10(step))));
}

interface Rule {
  key: string;
  equals?: string | readonly string[];
  not?: string | readonly string[];
  truthy?: boolean;
}

function toRules(
  rules: Rule | Rule[] | undefined,
  available: ReadonlySet<string>
): CustomizeRule[] | undefined {
  if (!rules) {
    return undefined;
  }
  // Only keep rules on keys this page exposes; others can't change here.
  const kept = (Array.isArray(rules) ? rules : [rules])
    .filter((rule) => available.has(rule.key))
    .map((rule) => ({ ...rule }));
  return kept.length > 0 ? kept : undefined;
}

function convert(
  entry: StudioDocsControl,
  available: ReadonlySet<string>
): CustomizeControl {
  const control = entry.control as StudioDocsControl["control"] & {
    key: string;
    label: string;
  };
  const base = {
    key: control.key,
    label: control.label,
    visibleWhen: toRules(control.visibleWhen, available),
  };
  switch (control.type) {
    case "boolean":
    case "graticuleToggle":
      return { ...base, type: "toggle" };
    case "number": {
      const step = control.step ?? 1;
      return {
        ...base,
        type: "slider",
        min: control.min,
        max: control.max,
        step,
        decimals: decimalsFor(step),
        suffix: control.unit,
        disabledWhen: control.disabledWhen
          ? toRules({ key: control.disabledWhen, truthy: true }, available)
          : undefined,
      };
    }
    case "opacity":
    case "innerRadius":
    case "angle": {
      const step = "step" in control ? (control.step ?? 1) : 1;
      return {
        ...base,
        type: "slider",
        min: control.min,
        max: control.max,
        step,
        decimals: decimalsFor(step),
        suffix: control.type === "angle" ? "°" : undefined,
      };
    }
    case "select":
      return { ...base, type: "select", options: control.options };
    case "pattern":
      return { ...base, type: "select", options: PATTERN_OPTIONS };
    case "color":
      return {
        ...base,
        type: "color",
        options: CHART_COLOR_OPTIONS,
        disabledWhen: control.enabledWhen
          ? toRules({ key: control.enabledWhen, truthy: false }, available)
          : undefined,
      };
    default: {
      let options = STUDIO_DOCS_PICKER_OPTIONS[control.type];
      if (control.type === "strokeStyle") {
        const allowed = control.options ?? ["solid", "dashed"];
        options = options?.filter((o) =>
          (allowed as readonly string[]).includes(o.value)
        );
      }
      if (!options) {
        throw new Error(
          `studioControls: Studio control "${control.key}" (${control.type}) has no docs equivalent — pass a hand-written control instead.`
        );
      }
      return {
        ...base,
        type: options.length <= 4 ? "segmented" : "select",
        options,
      };
    }
  }
}

function findStudioControl(
  catalog: StudioDocsControl[],
  slug: ChartSlug,
  pick: StudioPick
) {
  const matches = catalog.filter(
    (entry) =>
      "key" in entry.control &&
      entry.control.key === pick.studio &&
      (!pick.componentId || entry.componentId === pick.componentId)
  );
  // Prefer the chart-wide control over a per-series copy.
  const entry =
    matches.find(
      (m) =>
        !("seriesIndex" in m.control && m.control.seriesIndex !== undefined)
    ) ?? matches[0];
  if (!entry) {
    // Fails the build when Studio renames or drops a key a docs page uses.
    throw new Error(
      `studioControls: "${pick.studio}" is not a ${slug} control in Studio.`
    );
  }
  return entry;
}

/**
 * Docs "Customize" controls for a chart, read from Studio's sidebar metadata
 * (labels, ranges, options, visibility rules) so docs and Studio stay in sync.
 * Server-only: call it from a server component and pass the result to a
 * client `CustomizePanel` — Studio's metadata never reaches the browser.
 *
 * @example
 * studioControls("line-chart", [
 *   "curve",
 *   { studio: "strokeWidth", max: 6 },
 *   { studio: "showGrid", label: "Grid" },
 *   chartColorControl("stroke", "Colour"),
 * ])
 */
export function studioControls(
  slug: ChartSlug,
  picks: readonly CustomizePick[]
): CustomizeControl[] {
  const catalog = studioDocsControls(slug);
  const available = new Set(
    picks.map((p) => {
      if (typeof p === "string") {
        return p;
      }
      return isStudioPick(p) ? (p.key ?? p.studio) : p.key;
    })
  );
  return picks.map((pick) => {
    if (typeof pick !== "string" && !isStudioPick(pick)) {
      return pick;
    }
    const studioPick: StudioPick =
      typeof pick === "string" ? { studio: pick } : pick;
    const { studio, componentId, as, ...overrides } = studioPick;
    const converted = convert(
      findStudioControl(catalog, slug, studioPick),
      available
    );
    const merged = {
      ...converted,
      ...(as ? { type: as } : {}),
      ...overrides,
    } as CustomizeControl;
    // Drop undefined fields: they don't survive the RSC payload anyway.
    return Object.fromEntries(
      Object.entries(merged).filter(([, v]) => v !== undefined)
    ) as CustomizeControl;
  });
}
