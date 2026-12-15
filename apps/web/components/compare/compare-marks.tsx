import type { CompareSupport } from "@/lib/compare-matrix";
import { cn } from "@/lib/utils";

const SUPPORT_WORD: Record<CompareSupport, string> = {
  yes: "Yes",
  partial: "Partly",
  no: "No",
};

export const compareLinkClassName =
  "inline-flex items-center gap-1 rounded-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2";

const SUPPORT_TONE: Record<CompareSupport, [base: string, strong: string]> = {
  yes: ["text-foreground/70", "text-foreground/90"],
  partial: ["text-foreground/60", "text-foreground/80"],
  no: ["text-foreground/35", "text-foreground/35"],
};

/**
 * Support glyph: a filled disc with a knocked-out tick, a half-filled disc,
 * or a faint dashed ring with a dash. The word is there for screen readers.
 */
export function SupportMark({
  support,
  strong = false,
  className,
}: {
  support: CompareSupport;
  /** Bklit's row: a step brighter than the rest. */
  strong?: boolean;
  className?: string;
}) {
  return (
    <>
      <svg
        aria-hidden
        className={cn(
          "size-[18px] shrink-0",
          SUPPORT_TONE[support][strong ? 1 : 0],
          className
        )}
        fill="none"
        viewBox="0 0 18 18"
      >
        {support === "yes" ? (
          <>
            <circle cx="9" cy="9" fill="currentColor" r="8" />
            <path
              d="M5.6 9.3 7.9 11.5 12.4 6.6"
              stroke="var(--background)"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </>
        ) : null}
        {support === "partial" ? (
          <>
            <circle
              cx="9"
              cy="9"
              r="7.25"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path d="M9 3.5a5.5 5.5 0 0 0 0 11Z" fill="currentColor" />
          </>
        ) : null}
        {support === "no" ? (
          <>
            <circle
              cx="9"
              cy="9"
              r="7.25"
              stroke="currentColor"
              strokeDasharray="2.4 2.2"
              strokeWidth="1.5"
            />
            <path
              d="M6.5 9h5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
            />
          </>
        ) : null}
      </svg>
      <span className="sr-only">{SUPPORT_WORD[support]}</span>
    </>
  );
}

const noteId = (n: number) => `compare-note-${n}`;

/** Superscript link to a numbered note; renders nothing without a note. */
export function NoteRef({ note, notes }: { note?: string; notes: string[] }) {
  const n = note ? notes.indexOf(note) + 1 : 0;
  if (!n) {
    return null;
  }
  return (
    <a
      aria-label={`Note ${n}`}
      className="relative -top-[0.45em] z-1 ml-0.5 rounded-sm px-px font-normal text-[0.625rem] text-muted-foreground tabular-nums leading-none before:absolute before:-inset-x-1.5 before:-inset-y-3 before:content-[''] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      href={`#${noteId(n)}`}
    >
      {n}
    </a>
  );
}

export function NoteList({ notes }: { notes: string[] }) {
  return (
    <ol className="m-0 grid max-w-5xl gap-x-10 gap-y-1.5 pl-5 text-muted-foreground text-xs leading-relaxed marker:tabular-nums md:grid-cols-2">
      {notes.map((note, i) => (
        <li
          className="scroll-mt-[calc(var(--site-header-height)+1rem)] text-pretty"
          id={noteId(i + 1)}
          key={note}
        >
          {note}
        </li>
      ))}
    </ol>
  );
}
