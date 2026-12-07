"use client";

import { OgShot } from "@/components/og/og-shot";
import pick from "@/components/og/og-shot.config.json";
import { sanitizeOgShot } from "@/components/og/og-shot-config";
import { getOgShotSubject } from "@/components/og/og-shot-subjects";
import type { ChartOgFormat } from "@/lib/chart-og";

const PICK = sanitizeOgShot(pick);

/**
 * Production OG card: the lab's saved pick (`og-shot.config.json`, tuned in
 * `/lab/og`) applied to one route's subject, frozen for the screenshot.
 */
export function OgShotCard({
  subjectId,
  format = "wide",
}: {
  subjectId: string;
  format?: ChartOgFormat;
}) {
  return (
    <OgShot
      config={{ ...PICK, format }}
      freeze
      subject={getOgShotSubject(subjectId)}
    />
  );
}
