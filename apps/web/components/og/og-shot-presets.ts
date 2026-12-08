import changelogPick from "@/components/og/og-shot.changelog.json";
import chartsPick from "@/components/og/og-shot.config.json";
import homePick from "@/components/og/og-shot.home.json";
import {
  type OgShotConfig,
  sanitizeOgShot,
} from "@/components/og/og-shot-config";

/**
 * One saved pick per card kind, tuned in `/lab/og`: retuning the changelog
 * card never moves the chart cards. Files live next to this module.
 */
export type OgShotKind = "charts" | "changelog" | "home";

export const OG_SHOT_KINDS = [
  { value: "charts", label: "Charts & docs", file: "og-shot.config.json" },
  { value: "changelog", label: "Changelog", file: "og-shot.changelog.json" },
  // Home also supplies the site-wide default (`app/opengraph-image.png`).
  { value: "home", label: "Home & default", file: "og-shot.home.json" },
] as const satisfies readonly {
  value: OgShotKind;
  label: string;
  file: string;
}[];

export function isOgShotKind(value: unknown): value is OgShotKind {
  return OG_SHOT_KINDS.some((kind) => kind.value === value);
}

export const OG_SHOT_PICKS: Record<OgShotKind, OgShotConfig> = {
  charts: sanitizeOgShot(chartsPick),
  changelog: sanitizeOgShot(changelogPick),
  home: sanitizeOgShot(homePick),
};

/** Kind for a subject id (`chart:…`, `docs:…`, `changelog:…`, `site:home`). */
export function ogShotKindOf(subjectId: string): OgShotKind {
  if (subjectId === "changelog" || subjectId.startsWith("changelog:")) {
    return "changelog";
  }
  if (subjectId === "site:home") {
    return "home";
  }
  return "charts";
}
