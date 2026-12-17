import { toPublicChartImports } from "./public-chart-imports";
import { getStudioConfig } from "./registry";
import type { StudioUrlState } from "./studio-parsers";
import type { ChartSlug } from "./types";

export function generateStudioCode(
  slug: ChartSlug,
  state: StudioUrlState
): { code: string; data?: string; title: string } {
  const config = getStudioConfig(slug);
  const { code, data } = config.generateCode(state);
  // Codegen builds `@bklitui/ui/charts` imports; users have installed files.
  return {
    code: toPublicChartImports(code),
    data: data === undefined ? data : toPublicChartImports(data),
    title: config.label,
  };
}
