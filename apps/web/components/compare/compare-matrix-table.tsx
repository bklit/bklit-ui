import { Icon } from "@bklitui/icons";
import Link from "next/link";
import {
  type CompareSupport,
  compareMatrix,
  compareMatrixColumns,
  compareMatrixFootnotes,
} from "@/lib/compare-matrix";
import { cn } from "@/lib/utils";

const SUPPORT_ICON = {
  yes: "IconCircleCheck",
  partial: "IconCircleHalfFill",
  no: "IconCircleMinus",
} as const satisfies Record<CompareSupport, string>;

const SUPPORT_LABEL: Record<CompareSupport, string> = {
  yes: "Yes",
  partial: "Partly",
  no: "No",
};

const SUPPORT_CLASS: Record<CompareSupport, string> = {
  yes: "text-foreground",
  partial: "text-muted-foreground",
  no: "text-muted-foreground/56",
};

/**
 * Cross-library feature matrix for `/compare`: one server-rendered table,
 * Bklit UI plus every compared library as columns. Scrolls sideways on small
 * screens with the feature column pinned.
 */
export function CompareMatrixTable() {
  const footnotes = compareMatrixFootnotes();

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-xl border border-border/64 bg-card/48">
        <table className="w-full min-w-[72rem] border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">
            Feature comparison of Bklit UI and other React chart libraries
          </caption>
          <thead>
            <tr>
              <th
                className="sticky left-0 z-10 border-border/64 border-r border-b bg-card px-4 py-3 font-medium text-muted-foreground"
                scope="col"
              >
                Feature
              </th>
              {compareMatrixColumns.map((column) => (
                <th
                  className={cn(
                    "whitespace-nowrap border-border/64 border-b px-3 py-3 font-semibold text-foreground",
                    column.id === "bklit" && "bg-muted/48"
                  )}
                  key={column.id}
                  scope="col"
                >
                  {column.href ? (
                    <Link
                      className="underline decoration-border underline-offset-4 hover:decoration-foreground"
                      href={column.href}
                    >
                      {column.name}
                    </Link>
                  ) : (
                    column.name
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {compareMatrix.map((row) => (
              <tr key={row.id}>
                <th
                  className="sticky left-0 z-10 min-w-40 border-border/64 border-r border-b bg-card px-4 py-3 align-top font-medium text-foreground"
                  scope="row"
                >
                  {row.feature}
                </th>
                {compareMatrixColumns.map((column) => {
                  const cell = row.cells[column.id];
                  const footnote = cell.note
                    ? footnotes.indexOf(cell.note) + 1
                    : undefined;
                  return (
                    <td
                      className={cn(
                        "border-border/64 border-b px-3 py-3 align-top",
                        column.id === "bklit" && "bg-muted/48"
                      )}
                      key={column.id}
                    >
                      <span
                        className={cn(
                          "inline-flex items-start gap-1.5",
                          cell.support
                            ? SUPPORT_CLASS[cell.support]
                            : "text-muted-foreground"
                        )}
                      >
                        {cell.support ? (
                          <>
                            <Icon
                              aria-hidden
                              className="mt-0.5 size-4 shrink-0"
                              name={SUPPORT_ICON[cell.support]}
                            />
                            <span className="sr-only">
                              {SUPPORT_LABEL[cell.support]}
                              {cell.text ? ": " : ""}
                            </span>
                          </>
                        ) : null}
                        {cell.text ? (
                          <span className="min-w-24 text-pretty">
                            {cell.text}
                          </span>
                        ) : null}
                        {footnote ? (
                          <sup>
                            <a
                              aria-label={`Note ${footnote}`}
                              className="text-muted-foreground hover:text-foreground"
                              href={`#matrix-note-${footnote}`}
                            >
                              {footnote}
                            </a>
                          </sup>
                        ) : null}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-muted-foreground text-sm">
        {(Object.keys(SUPPORT_ICON) as CompareSupport[]).map((support) => (
          <li className="inline-flex items-center gap-1.5" key={support}>
            <Icon
              aria-hidden
              className={cn("size-4", SUPPORT_CLASS[support])}
              name={SUPPORT_ICON[support]}
            />
            {SUPPORT_LABEL[support]}
          </li>
        ))}
      </ul>
      {footnotes.length > 0 ? (
        <ol className="m-0 flex flex-col gap-1.5 pl-5 text-muted-foreground text-xs leading-relaxed">
          {footnotes.map((note, index) => (
            <li id={`matrix-note-${index + 1}`} key={note}>
              {note}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
