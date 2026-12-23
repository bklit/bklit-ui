"use client";

import type { BlockDisplayProps } from "@/blocks/stat-card-area-01/meta";
import { BlockViewer } from "@/components/blocks/block-viewer";
import { SaasAnalyticsDashboard } from "./files/components/saas-analytics-dashboard";
import { saasAnalyticsDashboard01Meta } from "./meta";

export function SaasAnalyticsDashboardBlock(props: BlockDisplayProps) {
  return (
    <BlockViewer
      {...saasAnalyticsDashboard01Meta}
      {...props}
      preview={<SaasAnalyticsDashboard />}
    />
  );
}
