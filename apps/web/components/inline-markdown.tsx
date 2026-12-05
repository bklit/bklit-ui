import Link from "next/link";
import { parseInlineMarkdown } from "@/lib/inline-markdown";
import { cn } from "@/lib/utils";

const externalPattern = /^https?:\/\//;

const linkClassName =
  "font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground";

/** Renders `parseInlineMarkdown` output: links, code spans and text. */
export function InlineMarkdown({
  source,
  codeClassName,
}: {
  source: string;
  codeClassName?: string;
}) {
  return parseInlineMarkdown(source).map((segment, index) => {
    const key = `${segment.type}-${index}`;
    if (segment.type === "code") {
      return (
        <code
          className={cn(
            "rounded-md border border-border/64 bg-muted/64 px-1 py-px font-mono text-[0.92em] text-foreground",
            codeClassName
          )}
          key={key}
        >
          {segment.value}
        </code>
      );
    }
    if (segment.type === "link") {
      return externalPattern.test(segment.href) ? (
        <a
          className={linkClassName}
          href={segment.href}
          key={key}
          rel="noreferrer"
          target="_blank"
        >
          {segment.value}
        </a>
      ) : (
        <Link className={linkClassName} href={segment.href} key={key}>
          {segment.value}
        </Link>
      );
    }
    return <span key={key}>{segment.value}</span>;
  });
}
