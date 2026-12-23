import type { ReactNode } from "react";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Muted frame around a grid of panels. It is a size container, so panels
 * respond to the space the dashboard gets rather than to the viewport.
 */
export function DashboardFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="@container w-full min-w-0 rounded-2xl bg-muted/70 p-1">
      <div className={cn("grid grid-cols-1 gap-1", className)}>{children}</div>
    </div>
  );
}

export function DashboardPanel({
  title,
  value,
  note,
  action,
  children,
  className,
}: {
  title: ReactNode;
  value?: ReactNode;
  /** Muted text beside the value, such as the change from last month. */
  note?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "min-w-0 gap-0 overflow-visible rounded-xl p-4 shadow-none before:rounded-[calc(var(--radius-xl)-1px)] hover:z-10",
        className
      )}
    >
      <CardHeader className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-0">
        <CardTitle className="font-medium text-muted-foreground text-xs leading-4">
          {title}
        </CardTitle>
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      {value === undefined ? null : (
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-semibold text-foreground/90 text-xl tabular-nums leading-none tracking-tight">
            {value}
          </span>
          {note ? (
            <span className="text-muted-foreground text-xs tabular-nums">
              {note}
            </span>
          ) : null}
        </p>
      )}
      {children}
    </Card>
  );
}

export interface DashboardLegendItem {
  label: string;
  color: string;
}

export function DashboardLegend({
  items,
}: {
  items: readonly DashboardLegendItem[];
}) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-xs leading-4">
      {items.map((item) => (
        <li className="flex items-center gap-1.5" key={item.label}>
          <span
            aria-hidden
            className="size-2 rounded-[2px]"
            style={{ background: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
