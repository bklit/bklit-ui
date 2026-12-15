"use client";

import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@bklitui/studio/ui/dialog";
import {
  RadarArea,
  RadarAxis,
  RadarChart,
  type RadarData,
  RadarGrid,
  RadarLabels,
} from "@bklitui/ui/charts";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import type { CompareMatrixColumnId } from "@/lib/compare-matrix";
import { cn } from "@/lib/utils";
import { compareLinkClassName } from "./compare-marks";
import { LibraryLogo } from "./library-logo";

/** One radar value per scored feature, keyed by feature id. */
export type FeatureValues = Record<string, number>;

export interface LibraryProfile {
  id: CompareMatrixColumnId;
  name: string;
  /** "SVG · npm package". */
  meta: string;
  /** "6½ of 8". */
  scoreLabel: string;
  /** Completes "Pick it when …". */
  pickWhen: string;
  href: string;
  metrics: { key: string; label: string }[];
  values: FeatureValues;
  bklitValues: FeatureValues;
}

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="h-0.5 w-3" style={{ background: color }} />
      {label}
    </span>
  );
}

/** A library's feature profile laid over Bklit's shape. */
function ProfileRadar({ profile }: { profile: LibraryProfile }) {
  const reduced = useReducedMotion() ?? false;
  const bklit = profile.id === "bklit";
  const size = 300;
  const data: RadarData[] = [
    { label: "Bklit UI", color: "var(--chart-1)", values: profile.bklitValues },
    ...(bklit
      ? []
      : [
          {
            label: profile.name,
            color: "var(--foreground)",
            values: profile.values,
          },
        ]),
  ];
  return (
    <div className="mx-auto" style={{ width: size, height: size }}>
      <RadarChart
        animate={!reduced}
        data={data}
        levels={3}
        margin={58}
        metrics={profile.metrics}
        size={size}
      >
        <RadarGrid showLabels={false} strokeOpacity={0.5} />
        <RadarAxis />
        <RadarLabels fontSize={10} />
        {bklit ? (
          <RadarArea index={0} showPoints />
        ) : (
          <>
            <RadarArea className="opacity-60" index={0} showPoints={false} />
            <RadarArea index={1} showPoints />
          </>
        )}
      </RadarChart>
    </div>
  );
}

/**
 * The library name as the dialog trigger, stretched over its table row with
 * an `::after` overlay (the row must be `relative`), so a click anywhere on
 * the row opens the profile. One tab stop per row; links elsewhere in the row
 * sit above the overlay (`relative z-1`). Enhancement only: every fact in the
 * dialog is already in the table.
 */
export function LibraryProfileTrigger({
  profile,
  className,
}: {
  profile: LibraryProfile;
  className?: string;
}) {
  const bklit = profile.id === "bklit";
  return (
    <Dialog>
      <DialogTrigger
        className={cn(
          "cursor-pointer self-start rounded-sm text-left font-medium text-sm outline-none after:absolute after:inset-0 after:z-0 after:cursor-pointer after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset",
          className
        )}
      >
        {profile.name}
      </DialogTrigger>
      <DialogPopup className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <LibraryLogo id={profile.id} />
            {profile.name}
            <span className="ml-auto pr-8 font-normal text-muted-foreground text-sm tabular-nums">
              {profile.scoreLabel}
            </span>
          </DialogTitle>
          <DialogDescription>{profile.meta}</DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-5">
          <div className="flex flex-col items-center gap-2">
            <ProfileRadar profile={profile} />
            <p className="m-0 flex gap-4 text-muted-foreground text-xs">
              {bklit ? null : (
                <Swatch color="var(--foreground)" label={profile.name} />
              )}
              <Swatch color="var(--chart-1)" label="Bklit UI" />
            </p>
          </div>
          <p className="m-0 text-pretty text-muted-foreground text-sm leading-relaxed">
            <span className="font-medium text-foreground">Pick it when </span>
            {profile.pickWhen}
          </p>
          <Link className={compareLinkClassName} href={profile.href}>
            {bklit
              ? "Install Bklit UI"
              : `Bklit UI vs ${profile.name}, in full`}
          </Link>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
