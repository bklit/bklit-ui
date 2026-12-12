"use client";

import { useMemo } from "react";
import { OgShot } from "@/components/og/og-shot";
import { OG_SHOT_PICKS, ogShotKindOf } from "@/components/og/og-shot-presets";
import {
  changelogSubject,
  EFFECTS_SUBJECT,
  getOgShotSubject,
  type OgChangelogEntry,
  siteSubject,
} from "@/components/og/og-shot-subjects";
import type { ChartOgFormat } from "@/lib/chart-og";

/**
 * Production OG card: the lab's saved pick for the subject's kind (tuned in
 * `/lab/og`, `og-shot-presets.ts`) applied to one route's subject, frozen for
 * the screenshot.
 */
export function OgShotCard({
  subjectId,
  format = "wide",
}: {
  subjectId: string;
  format?: ChartOgFormat;
}) {
  const kind = ogShotKindOf(subjectId);
  const config = OG_SHOT_PICKS[kind];
  // Site cards show the charts their pick lists.
  const subject = useMemo(
    () =>
      kind === "home"
        ? siteSubject(config.charts)
        : getOgShotSubject(subjectId),
    [kind, config.charts, subjectId]
  );
  return <OgShot config={{ ...config, format }} freeze subject={subject} />;
}

/**
 * `/effects` card: the home pick's dense, in-colour grid of lit shader
 * reveal charts, with the "Effects" headline over it.
 */
export function EffectsOgShotCard({
  format = "wide",
}: {
  format?: ChartOgFormat;
}) {
  return (
    <OgShot
      config={{ ...OG_SHOT_PICKS.home, headline: true, format }}
      freeze
      subject={EFFECTS_SUBJECT}
    />
  );
}

/**
 * Changelog card. Entry data comes from the server page (the changelog source
 * isn't client-safe); `title` / `eyebrow` override the headline for the
 * changelog index card.
 */
export function ChangelogOgShotCard({
  entry,
  entries,
  title,
  eyebrow,
  format = "wide",
}: {
  entry: OgChangelogEntry | undefined;
  /** The whole changelog, newest first: neighbour tiles come from here. */
  entries: OgChangelogEntry[];
  title?: string;
  eyebrow?: string;
  format?: ChartOgFormat;
}) {
  // Stable identity: the shot re-lays out its tiles when the subject changes.
  const subject = useMemo(
    () => changelogSubject(entry, { title, eyebrow, entries }),
    [entry, entries, title, eyebrow]
  );
  return (
    <OgShot
      config={{ ...OG_SHOT_PICKS.changelog, format }}
      freeze
      subject={subject}
    />
  );
}
