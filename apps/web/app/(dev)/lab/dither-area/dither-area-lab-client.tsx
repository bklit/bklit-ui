"use client";

import { Area, AreaChart, ChartTooltip, Grid, XAxis } from "@bklitui/ui/charts";
import { cn } from "@bklitui/ui/lib/utils";
import { curveMonotoneX } from "d3-shape";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type DitherAreaCase, type Row, STACKED, UNSTACKED } from "./cases";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];
const MARGIN = { top: 16, right: 16, bottom: 32, left: 16 };
const CELLS = [2, 3, 4, 6, 10];
const RELATIVES = [0, 0.35, 1];

interface Settings {
  cell: number;
  relative: number;
  solid: boolean;
}

/** Reverses each series across the rows, to exercise the data morph. */
function reverseValues(data: Row[]): Row[] {
  return data.map((row, i) => ({
    ...data.at(-1 - i),
    date: row.date,
  }));
}

function CaseChart({
  item,
  settings,
}: {
  item: DitherAreaCase;
  settings: Settings;
}) {
  const [reversed, setReversed] = useState(false);
  const { cell, relative, solid } = settings;
  return (
    <section className="flex min-w-0 flex-col gap-2" data-case={item.slug}>
      <header className="flex items-baseline gap-2 text-sm">
        <Link
          className="font-medium underline-offset-4 hover:underline"
          href={`?only=${item.slug}`}
        >
          {item.title}
        </Link>
        <span className="text-muted-foreground">{item.note}</span>
        <button
          className="ml-auto text-muted-foreground hover:text-foreground"
          onClick={() => setReversed((value) => !value)}
          type="button"
        >
          Change data
        </button>
      </header>
      <AreaChart
        aspectRatio="2 / 1"
        data={reversed ? reverseValues(item.data) : item.data}
        margin={MARGIN}
        stacked={item.stacked}
        stackOffset={item.expand ? "expand" : "none"}
      >
        <Grid horizontal />
        {item.series.map((key, i) => (
          <Area
            connectNulls={item.connectNulls}
            curve={item.curve ?? curveMonotoneX}
            dataKey={key}
            dither={{ cell, relative, gamma: solid ? 0 : 1 }}
            fill={COLORS[i]}
            key={key}
          />
        ))}
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </section>
  );
}

function Choice({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "rounded-md border px-2.5 py-1 text-sm tabular-nums",
        active
          ? "border-foreground text-foreground"
          : "text-muted-foreground hover:text-foreground"
      )}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

export function DitherAreaLabClient() {
  const params = useSearchParams();
  const only = params.get("only");
  const [settings, setSettings] = useState<Settings>({
    cell: Number(params.get("cell")) || 3,
    relative: Number(params.get("relative") ?? 0.35),
    solid: params.has("solid"),
  });
  const update = (next: Partial<Settings>) =>
    setSettings((current) => ({ ...current, ...next }));
  const groups = [
    { title: "Not stacked", items: UNSTACKED },
    { title: "Stacked", items: STACKED },
  ]
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !only || item.slug === only),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <header className="flex flex-col gap-4">
        <h1 className="font-medium text-2xl">Dither area lab</h1>
        <p className="max-w-2xl text-muted-foreground text-sm">
          Solid ink turns every dither cell on, so each area should fill
          completely. Any hole is a place the dither doesn't cover.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-sm">Ink</span>
            <Choice
              active={!settings.solid}
              onClick={() => update({ solid: false })}
            >
              Dither
            </Choice>
            <Choice
              active={settings.solid}
              onClick={() => update({ solid: true })}
            >
              Solid
            </Choice>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-sm">Cell</span>
            {CELLS.map((cell) => (
              <Choice
                active={settings.cell === cell}
                key={cell}
                onClick={() => update({ cell })}
              >
                {cell}
              </Choice>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground text-sm">Relative</span>
            {RELATIVES.map((relative) => (
              <Choice
                active={settings.relative === relative}
                key={relative}
                onClick={() => update({ relative })}
              >
                {relative}
              </Choice>
            ))}
          </div>
          {only ? (
            <Link className="text-sm underline underline-offset-4" href="?">
              Show all
            </Link>
          ) : null}
        </div>
      </header>
      {groups.map((group) => (
        <section className="flex flex-col gap-5" key={group.title}>
          <h2 className="font-medium text-lg">{group.title}</h2>
          <div
            className={cn(
              "grid gap-x-8 gap-y-10",
              only ? "max-w-5xl" : "md:grid-cols-2 xl:grid-cols-3"
            )}
          >
            {group.items.map((item) => (
              <CaseChart item={item} key={item.slug} settings={settings} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
