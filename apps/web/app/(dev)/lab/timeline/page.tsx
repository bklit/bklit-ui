import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ControlledGantt,
  ProjectPlanGantt,
  RoadmapGantt,
  ScheduleGantt,
  SubscriptionsGantt,
  VirtualizedGantt,
} from "@/components/charts/gantt/gantt-examples";

/**
 * Hidden Gantt lab: every shipped example on one page.
 *
 * Same visibility as `/lab/regression`: local + Vercel previews, 404 on prod.
 */
export const metadata: Metadata = {
  title: "Gantt lab",
  robots: { index: false, follow: false },
};

export default function GanttLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-12 px-6 py-12">
      <SubscriptionsGantt />
      <ProjectPlanGantt />
      <RoadmapGantt />
      <ScheduleGantt />
      <ControlledGantt />
      <VirtualizedGantt />
    </main>
  );
}
