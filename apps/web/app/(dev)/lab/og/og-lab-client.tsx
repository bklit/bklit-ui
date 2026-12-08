"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { OgShot } from "@/components/og/og-shot";
import {
  OG_SHOT_KNOBS,
  type OgShotConfig,
  type OgShotFormat,
  type OgShotMode,
  randomSeed,
} from "@/components/og/og-shot-config";
import {
  OG_SHOT_KINDS,
  OG_SHOT_PICKS,
  type OgShotKind,
  ogShotKindOf,
} from "@/components/og/og-shot-presets";
import {
  changelogSubject,
  getOgShotSubject,
  OG_SHOT_SUBJECTS,
  type OgChangelogEntry,
  type OgShotSubject,
  SITE_CHART_OPTIONS,
  siteSubject,
} from "@/components/og/og-shot-subjects";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ChoiceControl } from "../regression/lab-controls";

interface Saved {
  file: string;
  subject: string | null;
  config: OgShotConfig;
}

const MODES = [
  { value: "window", label: "Window" },
  { value: "floor", label: "Floor" },
] as const satisfies readonly { value: OgShotMode; label: string }[];

const FORMATS = [
  { value: "wide", label: "1200×630" },
  { value: "square", label: "1200×1200" },
] as const satisfies readonly { value: OgShotFormat; label: string }[];

const SUBJECT_PREFIX = /^\w+:/;

const CHROME_LABELS = {
  wordmark: "Wordmark",
  pathLabel: "Path pill (no headline)",
  headline: "Headline (changelog, home, default)",
} as const;

const KINDS = OG_SHOT_KINDS.map(({ value, label }) => ({ value, label }));

/** First subject shown when switching to a kind. */
const FIRST_SUBJECT: Record<OgShotKind, string> = {
  charts: "docs:dither",
  changelog: "changelog",
  home: "site:home",
};

/** Subject picker entries (id → label) for a kind. */
function subjectOptions(
  kind: OgShotKind,
  changelog: OgChangelogEntry[]
): { id: string; label: string }[] {
  if (kind === "changelog") {
    return [
      { id: "changelog", label: "/changelog (index)" },
      ...changelog.map((entry) => ({
        id: `changelog:${entry.slug}`,
        label: `${entry.date ?? ""} · ${entry.title}`,
      })),
    ];
  }
  if (kind === "charts") {
    return OG_SHOT_SUBJECTS.filter((s) => ogShotKindOf(s.id) === "charts").map(
      (s) => ({ id: s.id, label: s.path })
    );
  }
  return [
    {
      id: FIRST_SUBJECT[kind],
      label: "/ (and the site-wide default)",
    },
  ];
}

function resolveSubject(
  id: string,
  changelog: OgChangelogEntry[]
): OgShotSubject {
  if (id === "changelog") {
    const latest = changelog[0];
    return changelogSubject(latest, {
      title: "Changelog",
      eyebrow: latest ? `Latest · ${latest.title}` : undefined,
      entries: changelog,
    });
  }
  if (id.startsWith("changelog:")) {
    const slug = id.slice("changelog:".length);
    return changelogSubject(
      changelog.find((e) => e.slug === slug),
      { entries: changelog }
    );
  }
  return getOgShotSubject(id);
}

function formatValue(value: number, step: number, unit = "") {
  let digits = 2;
  if (step >= 1) {
    digits = 0;
  } else if (step >= 0.1) {
    digits = 1;
  }
  return `${value.toFixed(digits)}${unit}`;
}

const OPTION_GROUPS = [
  ...new Set(SITE_CHART_OPTIONS.map((option) => option.group)),
];

/**
 * Home / default tiles: tick charts to show them, in tick order; the first
 * is the featured tile. Nothing ticked shows every option.
 */
function SiteChartPicker({
  charts,
  onChange,
}: {
  charts: string[];
  onChange: (charts: string[]) => void;
}) {
  const toggle = (id: string) =>
    onChange(
      charts.includes(id) ? charts.filter((c) => c !== id) : [...charts, id]
    );
  const feature = (id: string) =>
    onChange([id, ...charts.filter((c) => c !== id)]);
  return (
    <div className="flex flex-col gap-3 border-b pb-4">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
          Charts ({charts.length || "all"})
        </h3>
        <div className="flex gap-2">
          <Button
            onClick={() => onChange(SITE_CHART_OPTIONS.map((o) => o.id))}
            size="xs"
            variant="ghost"
          >
            All
          </Button>
          <Button onClick={() => onChange([])} size="xs" variant="ghost">
            Clear
          </Button>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Tick order = tile order; ★ sets the featured tile. Neighbours past the
        list repeat it.
      </p>
      {OPTION_GROUPS.map((group) => (
        <div className="flex flex-col gap-1" key={group}>
          <span className="text-[11px] text-muted-foreground/70">{group}</span>
          {SITE_CHART_OPTIONS.filter((o) => o.group === group).map((option) => {
            const index = charts.indexOf(option.id);
            return (
              <div className="flex items-center gap-2 text-xs" key={option.id}>
                <input
                  checked={index >= 0}
                  className="accent-foreground"
                  id={`chart-${option.id}`}
                  onChange={() => toggle(option.id)}
                  type="checkbox"
                />
                <label
                  className="min-w-0 flex-1 cursor-pointer truncate"
                  htmlFor={`chart-${option.id}`}
                >
                  {option.label}
                </label>
                {index >= 0 ? (
                  <button
                    aria-label={`Feature ${option.label}`}
                    className={
                      index === 0
                        ? "text-amber-500"
                        : "text-muted-foreground/50 hover:text-foreground"
                    }
                    onClick={() => feature(option.id)}
                    type="button"
                  >
                    {index === 0 ? "★" : "☆"}
                  </button>
                ) : null}
                <span className="w-5 text-right font-mono text-[10px] text-muted-foreground tabular-nums">
                  {index >= 0 ? index + 1 : ""}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function OgLabClient({ changelog }: { changelog: OgChangelogEntry[] }) {
  const [kind, setKind] = useState<OgShotKind>("charts");
  const [config, setConfig] = useState<OgShotConfig>(OG_SHOT_PICKS.charts);
  const [subjectId, setSubjectId] = useState(FIRST_SUBJECT.charts);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const siteKind = kind === "home";
  const subject = useMemo(
    () =>
      siteKind
        ? siteSubject(config.charts)
        : resolveSubject(subjectId, changelog),
    [siteKind, config.charts, subjectId, changelog]
  );
  const options = useMemo(
    () => subjectOptions(kind, changelog),
    [kind, changelog]
  );

  const savedForKind = saved.filter(
    (s) => s.subject === null || ogShotKindOf(s.subject) === kind
  );

  const switchKind = (next: OgShotKind) => {
    setKind(next);
    setConfig(OG_SHOT_PICKS[next]);
    setSubjectId(FIRST_SUBJECT[next]);
  };

  const set = useCallback(
    <K extends keyof OgShotConfig>(key: K, value: OgShotConfig[K]) =>
      setConfig((c) => ({ ...c, [key]: value })),
    []
  );

  const refresh = useCallback(async () => {
    const res = await fetch("/lab/og/save");
    if (res.ok) {
      setSaved(((await res.json()) as { saved: Saved[] }).saved);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = async () => {
    const json = JSON.stringify(config, null, 2);
    await navigator.clipboard?.writeText(json).catch(() => undefined);
    const res = await fetch("/lab/og/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, subject: subjectId, config }),
    });
    if (res.ok) {
      const { paths } = (await res.json()) as { paths: string[] };
      setStatus(`Saved + copied → ${paths.join(" · ")}`);
      refresh();
    } else {
      setStatus("Copied to clipboard (save endpoint unavailable)");
    }
  };

  // Home card: save the pick, then capture `/og/home` into the static
  // `app/opengraph-image.png` + `twitter-image.png`.
  const writeDefaultPng = async () => {
    setBusy(true);
    setStatus("Saving pick and capturing /og/home…");
    try {
      await save();
      const res = await fetch("/lab/og/default-png", { method: "POST" });
      const body = (await res.json().catch(() => null)) as {
        paths?: string[];
        detail?: string;
      } | null;
      setStatus(
        res.ok
          ? `Wrote ${body?.paths?.join(" · ")}`
          : `Capture failed: ${body?.detail ?? res.status}`
      );
    } finally {
      setBusy(false);
    }
  };

  const groups = useMemo(() => {
    const out = new Map<string, (typeof OG_SHOT_KNOBS)[number][]>();
    for (const knob of OG_SHOT_KNOBS) {
      out.set(knob.group, [...(out.get(knob.group) ?? []), knob]);
    }
    return [...out];
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center gap-4 border-b pb-4">
        <h1 className="font-medium text-lg">OG lab</h1>
        <ChoiceControl
          label="Card"
          onChange={switchKind}
          options={KINDS}
          value={kind}
        />
        <select
          className="h-8 max-w-[360px] rounded-md border bg-background px-2 text-sm"
          disabled={options.length < 2}
          onChange={(e) => setSubjectId(e.target.value)}
          value={subjectId}
        >
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <ChoiceControl
          label="Mode"
          onChange={(v) => set("mode", v)}
          options={MODES}
          value={config.mode}
        />
        <ChoiceControl
          label="Format"
          onChange={(v) => set("format", v)}
          options={FORMATS}
          value={config.format}
        />
        <span className="font-mono text-muted-foreground text-xs tabular-nums">
          seed {config.seed}
        </span>
        <div className="ms-auto flex items-center gap-3">
          <Button
            onClick={() => setConfig(OG_SHOT_PICKS[kind])}
            size="sm"
            variant="ghost"
          >
            Reset to pick
          </Button>
          <Button disabled={busy} onClick={save} size="sm">
            Save {KINDS.find((k) => k.value === kind)?.label.toLowerCase()}
          </Button>
          {kind === "home" ? (
            <Button
              disabled={busy}
              onClick={writeDefaultPng}
              size="sm"
              variant="outline"
            >
              Write default PNG
            </Button>
          ) : null}
        </div>
      </header>
      {status ? (
        <p className="-mt-3 font-mono text-muted-foreground text-xs">
          {status}
        </p>
      ) : null}

      <div className="flex items-start gap-6">
        <div className="flex shrink-0 flex-col gap-3">
          <button
            aria-label="New seed"
            className="cursor-pointer rounded-lg text-left ring-1 ring-foreground/10"
            onClick={() => set("seed", randomSeed())}
            type="button"
          >
            <OgShot className="rounded-lg" config={config} subject={subject} />
          </button>
          <p className="text-muted-foreground text-xs">
            Click the image for a new seed · knobs to tweak · Save to keep.
          </p>
          {savedForKind.length > 0 ? (
            <div className="flex max-w-[1200px] flex-wrap gap-2">
              {savedForKind.map((s) => (
                <button
                  className="rounded-md border px-2 py-1 font-mono text-[11px] text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                  key={s.file}
                  onClick={() => {
                    if (s.subject) {
                      setKind(ogShotKindOf(s.subject));
                      setSubjectId(s.subject);
                    }
                    setConfig(s.config);
                  }}
                  type="button"
                >
                  {s.subject?.replace(SUBJECT_PREFIX, "") ?? "?"} ·{" "}
                  {s.config.mode} · {s.config.seed} · {s.file.slice(5, 16)}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <aside className="flex max-h-[calc(100vh-140px)] min-w-[260px] flex-1 flex-col gap-4 overflow-y-auto pe-2">
          {siteKind ? (
            <SiteChartPicker
              charts={config.charts}
              onChange={(charts) => set("charts", charts)}
            />
          ) : null}
          {groups.map(([group, knobs]) => (
            <div
              className="flex flex-col gap-3 border-b pb-4 last:border-b-0"
              key={group}
            >
              <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
                {group}
              </h3>
              {knobs.map((knob) => {
                const value = config[knob.key] as number;
                return (
                  <div className="flex flex-col gap-2" key={knob.key}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {knob.label}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatValue(value, knob.step, knob.unit)}
                      </span>
                    </div>
                    <Slider
                      max={knob.max}
                      min={knob.min}
                      onValueChange={(v) =>
                        set(
                          knob.key,
                          (Array.isArray(v) ? (v[0] ?? knob.min) : v) as never
                        )
                      }
                      step={knob.step}
                      value={value}
                    />
                  </div>
                );
              })}
            </div>
          ))}
          <div className="flex flex-col gap-3">
            <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
              Chrome
            </h3>
            {(["wordmark", "pathLabel", "headline"] as const).map((key) => (
              <div
                className="flex items-center justify-between text-xs"
                key={key}
              >
                <span className="text-muted-foreground">
                  {CHROME_LABELS[key]}
                </span>
                <Switch
                  aria-label={key}
                  checked={config[key]}
                  onCheckedChange={(v) => set(key, v)}
                />
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
