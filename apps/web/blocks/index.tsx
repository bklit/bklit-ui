import type { ComponentType } from "react";
import { readBlockFiles } from "@/lib/blocks/read-block-files";
import { FinanceDashboardBlock } from "./finance-dashboard-01";
import { type BlockSlug, blockFileManifests } from "./manifest";
import { SaasAnalyticsDashboardBlock } from "./saas-analytics-dashboard-01";
import { StatCardAreaBlock } from "./stat-card-area-01";
import type { BlockDisplayProps } from "./stat-card-area-01/meta";
import { StatCardChoroplethBlock } from "./stat-card-choropleth-01";
import { StatCardLineBlock } from "./stat-card-line-01";

const blockComponents: Record<BlockSlug, ComponentType<BlockDisplayProps>> = {
  "saas-analytics-dashboard-01": SaasAnalyticsDashboardBlock,
  "finance-dashboard-01": FinanceDashboardBlock,
  "stat-card-area-01": StatCardAreaBlock,
  "stat-card-line-01": StatCardLineBlock,
  "stat-card-choropleth-01": StatCardChoroplethBlock,
};

/** Live preview and code for one block, with its source files read from disk. */
export function BlockDisplay({ slug }: { slug: BlockSlug }) {
  const Block = blockComponents[slug];
  return (
    <Block embedded files={readBlockFiles(slug, blockFileManifests[slug])} />
  );
}
