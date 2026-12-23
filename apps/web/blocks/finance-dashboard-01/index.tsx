"use client";

import type { BlockDisplayProps } from "@/blocks/stat-card-area-01/meta";
import { BlockViewer } from "@/components/blocks/block-viewer";
import { FinanceDashboard } from "./files/components/finance-dashboard";
import { financeDashboard01Meta } from "./meta";

export function FinanceDashboardBlock(props: BlockDisplayProps) {
  return (
    <BlockViewer
      {...financeDashboard01Meta}
      {...props}
      preview={<FinanceDashboard />}
    />
  );
}
