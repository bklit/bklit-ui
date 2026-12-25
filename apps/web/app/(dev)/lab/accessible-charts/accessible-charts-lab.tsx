"use client";

import { cn } from "@bklitui/ui/lib/utils";
import Link from "next/link";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/ui/frame";
import { readServerHtml } from "./html-reader";
import type { LabCase } from "./lab-case";
import { PART_CASES } from "./part-cases";
import { SERIES_CASES } from "./series-cases";
import { STRUCTURE_CASES } from "./structure-cases";

const GROUPS = [
  { title: "Bars, lines and points", cases: SERIES_CASES },
  { title: "Parts, scores and single values", cases: PART_CASES },
  { title: "Flows, trees, calendars and maps", cases: STRUCTURE_CASES },
];

function Readout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <h4 className="text-muted-foreground text-xs">{title}</h4>
      {children}
    </div>
  );
}

/** What the focused part of a chart reads out, taken from the page itself. */
function useSpoken(ref: RefObject<HTMLElement | null>) {
  const [spoken, setSpoken] = useState<string | null>(null);
  useEffect(() => {
    const chart = ref.current;
    if (!chart) {
      return;
    }
    const read = () => {
      const active = document.activeElement;
      setSpoken(
        active && chart.contains(active)
          ? active.getAttribute("aria-valuetext") ||
              active.querySelector("[aria-live]")?.textContent ||
              active.getAttribute("aria-label") ||
              null
          : null
      );
    };
    const observer = new MutationObserver(read);
    observer.observe(chart, {
      attributeFilter: ["aria-valuetext"],
      characterData: true,
      childList: true,
      subtree: true,
    });
    chart.addEventListener("focusin", read);
    chart.addEventListener("focusout", () => setTimeout(read));
    return () => observer.disconnect();
  }, [ref]);
  return spoken;
}

function CaseSection({
  id,
  title,
  note,
  Chart,
  isOff,
}: LabCase & { isOff: boolean }) {
  const chartRef = useRef<HTMLDivElement>(null);
  const spoken = useSpoken(chartRef);
  const [html, setHtml] = useState<string | null>(null);
  const read = async () => {
    try {
      const text = await readServerHtml(id, isOff);
      setHtml(text || "No text. The chart is empty until JavaScript runs.");
    } catch (error) {
      setHtml(`Could not read the page: ${String(error)}`);
    }
  };
  const idle = isOff
    ? "Nothing. The chart is an empty space to a screen reader."
    : "Tab to the chart, then use the arrow keys.";
  return (
    <Frame className="scroll-mt-6" data-case={id} id={id}>
      <FrameHeader>
        <FrameTitle>
          <h3>{title}</h3>
        </FrameTitle>
        <FrameDescription className="text-foreground/70">
          {note}
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="grid gap-x-8 gap-y-6 p-4 sm:p-5 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0" data-case-chart={id} ref={chartRef}>
          <Chart isOff={isOff} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Readout title="Given to a screen reader">
            {/* Hidden from assistive technology, which gets the real thing. */}
            <p
              aria-hidden={spoken ? true : undefined}
              className={cn(
                "min-h-10 text-sm",
                spoken ? "text-foreground/85" : "text-muted-foreground"
              )}
              data-spoken=""
            >
              {spoken ?? idle}
            </p>
          </Readout>
          <Readout title="In the server HTML, without JavaScript">
            {html === null ? (
              <button
                className="w-fit rounded-md border px-2.5 py-1 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60"
                onClick={read}
                type="button"
              >
                Read it as an agent
              </button>
            ) : (
              <section
                aria-label={`Server HTML for ${title}`}
                className="max-h-64 overflow-auto rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region has to be reachable to scroll it by keyboard
                tabIndex={0}
              >
                <pre
                  className="whitespace-pre-wrap p-3 text-foreground/85 text-xs leading-relaxed"
                  data-server-html=""
                >
                  {html}
                </pre>
              </section>
            )}
          </Readout>
        </div>
      </FramePanel>
    </Frame>
  );
}

export function AccessibleChartsLab({ isOff }: { isOff: boolean }) {
  const modes = [
    { href: "?", label: "On", isActive: !isOff },
    { href: "?mode=off", label: "Off", isActive: isOff },
  ];
  return (
    <>
      <header className="flex flex-col gap-4">
        <h1 className="font-medium text-2xl">Accessible charts lab</h1>
        <p className="max-w-2xl text-muted-foreground text-sm">
          Each chart carries its data as text: a name, a summary, a keyboard
          explorer and a real table, all in the server HTML. The charts and
          their children are the same in both modes: only the `accessibility`
          prop changes.
        </p>
        <nav aria-label="Version" className="flex gap-1.5">
          {modes.map((mode) => (
            <Link
              aria-current={mode.isActive ? "page" : undefined}
              className={cn(
                "rounded-md border px-2.5 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                mode.isActive
                  ? "border-foreground/40"
                  : "text-muted-foreground hover:text-foreground"
              )}
              href={mode.href}
              key={mode.label}
            >
              {mode.label}
            </Link>
          ))}
        </nav>
      </header>
      <nav aria-label="Charts" className="flex flex-col gap-2 text-sm">
        {GROUPS.map(({ cases, title }) => (
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5" key={title}>
            {cases.map((item) => (
              <li key={item.id}>
                <a
                  className="rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
                  href={`#${item.id}`}
                >
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        ))}
      </nav>
      {GROUPS.map(({ cases, title }) => (
        <section className="flex flex-col gap-6" key={title}>
          <h2 className="font-medium text-lg">{title}</h2>
          {cases.map((item) => (
            <CaseSection isOff={isOff} key={`${item.id}-${isOff}`} {...item} />
          ))}
        </section>
      ))}
    </>
  );
}
