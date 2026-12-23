import { CopyButton } from "@/components/copy-button";
import { cn } from "@/lib/utils";

/** shadcn CLI install line for a registry item, with a copy button. */
export function ChartInstallCommand({
  item,
  className,
}: {
  /** Registry item name, e.g. `area-chart`. */
  item: string;
  className?: string;
}) {
  const command = `npx shadcn@latest add @bklit/${item}`;
  return (
    <div
      className={cn(
        "flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-background py-1 pr-1 pl-3",
        className
      )}
    >
      <code className="no-scrollbar min-w-0 select-all overflow-x-auto whitespace-nowrap font-mono text-foreground text-xs">
        {command}
      </code>
      <CopyButton
        aria-label={`Copy ${item} install command`}
        className="shrink-0"
        text={command}
      />
    </div>
  );
}
