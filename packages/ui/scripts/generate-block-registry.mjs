/**
 * Syncs blocks from apps/web/blocks into registry sources and registry.json
 * (shadcn add + Open in v0). Run from packages/ui after generate-v0-examples.mjs.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const uiRoot = join(__dirname, "..");
const webBlocksRoot = join(uiRoot, "../../apps/web/blocks");
const registryBlocksRoot = join(uiRoot, "registry/blocks");
const examplesDir = join(uiRoot, "registry/examples");
const registryPath = join(uiRoot, "registry.json");

const BLOCK_CHART_INDEX = {
  "stat-card-area-01": `export { AreaSparkline, useSparklineHover } from "./sparkline";
export { ChartStatFlow } from "./chart-stat-flow";`,
  "stat-card-line-01": `export { LineSparkline, useSparklineHover } from "./sparkline";
export { ChartStatFlow } from "./chart-stat-flow";`,
  "stat-card-choropleth-01": `export { type ChoroplethFeature, ChoroplethChart, ChoroplethFeatureComponent, ChoroplethTooltip, useChoropleth } from "./choropleth";
export { ChartStatFlow } from "./chart-stat-flow";`,
};

/** @type {Record<string, { title: string, description: string, previewMaxWidth: string, registryDependencies: string[], dependencies: string[], files: string[], directChartImports?: boolean, extraFiles?: { path: string, target: string, content?: string }[] }>} */
const BLOCKS = {
  "stat-card-area-01": {
    title: "Stat Card Area",
    description:
      "Revenue stat card with a gradient area sparkline, hover-to-read values, NumberFlow, and trend badge",
    previewMaxWidth: "max-w-md",
    registryDependencies: [
      "@bklit/sparkline",
      "@bklit/chart-stat-flow",
      "card",
      "badge",
    ],
    dependencies: ["@number-flow/react"],
    files: [
      "components/stat-card-area.tsx",
      "components/stat-card-chart.tsx",
      "components/stat-card-sparkline-hover.ts",
      "components/trend-badge.tsx",
      "data/revenue-series.ts",
    ],
  },
  "stat-card-line-01": {
    title: "Stat Card Line",
    description:
      "Sessions stat card with a line sparkline, hover-to-read values, overlaid NumberFlow, and trend badge",
    previewMaxWidth: "max-w-md",
    registryDependencies: [
      "@bklit/sparkline",
      "@bklit/chart-stat-flow",
      "card",
      "badge",
    ],
    dependencies: ["@number-flow/react"],
    files: [
      "components/stat-card-line.tsx",
      "components/stat-card-chart.tsx",
      "components/stat-card-sparkline-hover.ts",
      "components/trend-badge.tsx",
      "data/sessions-series.ts",
    ],
  },
  "stat-card-choropleth-01": {
    title: "Stat Card Choropleth",
    description:
      "Visitor map stat card with choropleth sparkline, NumberFlow, and trend badge",
    previewMaxWidth: "max-w-3xl",
    registryDependencies: [
      "@bklit/choropleth-chart",
      "@bklit/chart-stat-flow",
      "card",
      "badge",
    ],
    dependencies: [
      "@number-flow/react",
      "@types/geojson",
      "@types/topojson-specification",
      "topojson-client",
    ],
    files: [
      "components/stat-card-choropleth.tsx",
      "components/stat-card-choropleth-hover-bridge.tsx",
      "components/stat-card-chart.tsx",
      "components/trend-badge.tsx",
      "data/visitors.ts",
      "lib/use-world-data.tsx",
    ],
  },
  // Dashboards use many charts, so they import each chart file directly instead
  // of shipping their own `components/charts/index.ts`. A shared barrel would be
  // overwritten by the next block a user installs.
  "saas-analytics-dashboard-01": {
    title: "SaaS Analytics Dashboard",
    description:
      "SaaS analytics dashboard with a KPI row of sparklines, revenue against the previous year, signups by plan, and an activation funnel",
    previewMaxWidth: "max-w-6xl",
    directChartImports: true,
    registryDependencies: [
      "@bklit/line-chart",
      "@bklit/bar-chart",
      "@bklit/funnel-chart",
      "@bklit/sparkline",
      "@bklit/grid",
      "@bklit/x-axis",
      "@bklit/y-axis",
      "@bklit/chart-tooltip",
      "card",
    ],
    dependencies: ["d3-shape", "@types/d3-shape"],
    files: [
      "components/saas-analytics-dashboard.tsx",
      "components/dashboard-panel.tsx",
      "data/saas-analytics.ts",
    ],
  },
  "finance-dashboard-01": {
    title: "Finance Dashboard",
    description:
      "Finance dashboard with candlesticks and volume, a profit/loss line, an allocation donut, and a holdings table with sparklines",
    previewMaxWidth: "max-w-6xl",
    directChartImports: true,
    registryDependencies: [
      "@bklit/composed-chart",
      "@bklit/candlestick-chart",
      "@bklit/line-chart",
      "@bklit/profit-loss-line",
      "@bklit/pie-chart",
      "@bklit/sparkline",
      "@bklit/grid",
      "@bklit/x-axis",
      "@bklit/y-axis",
      "@bklit/chart-tooltip",
      "card",
    ],
    dependencies: ["d3-shape", "@types/d3-shape"],
    files: [
      "components/finance-dashboard.tsx",
      "components/dashboard-panel.tsx",
      "data/finance-portfolio.ts",
    ],
  },
};

const COMPONENT_EXPORTS = {
  "saas-analytics-dashboard-01": "SaasAnalyticsDashboard",
  "finance-dashboard-01": "FinanceDashboard",
  "stat-card-area-01": "StatCardArea",
  "stat-card-line-01": "StatCardLine",
  "stat-card-choropleth-01": "StatCardChoropleth",
};

/**
 * Icon packages must never reach a published block: `@central-icons-react/all`
 * is one ~6 MB module that cannot be tree-shaken, and `@bklitui/icons` is
 * workspace-only. Blocks inline the SVGs they need instead.
 */
const FORBIDDEN_IMPORT =
  /from\s+["'](@central-icons-react\/[^"']+|@bklitui\/icons)["']/;

const CHART_IMPORT_RE =
  /import \{([^}]*)\} from ["']@bklitui\/ui\/charts["'];\n/g;
const BARREL_EXPORT_RE = /export \{([^}]*)\} from ["']\.\/([^"']+)["'];/g;
const TYPE_PREFIX_RE = /^type\s+/;

function parseSpecifiers(list) {
  return list
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

/** Chart export name -> file under `components/charts/`, read from the barrel. */
function readChartModules() {
  const barrel = readFileSync(join(uiRoot, "src/charts/index.ts"), "utf8");
  const modules = new Map();
  for (const [, names, modulePath] of barrel.matchAll(BARREL_EXPORT_RE)) {
    for (const name of parseSpecifiers(names)) {
      modules.set(name.replace(TYPE_PREFIX_RE, ""), modulePath);
    }
  }
  return modules;
}

/** Splits the workspace barrel import into one import per chart file. */
function splitChartImports(content, filePath) {
  const modules = readChartModules();
  return content.replace(CHART_IMPORT_RE, (_match, names) => {
    const namesByModule = new Map();
    for (const name of parseSpecifiers(names)) {
      const modulePath = modules.get(name.replace(TYPE_PREFIX_RE, ""));
      if (!modulePath) {
        throw new Error(`${filePath} imports unknown chart export ${name}`);
      }
      namesByModule.set(modulePath, [
        ...(namesByModule.get(modulePath) ?? []),
        name,
      ]);
    }
    return [...namesByModule]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(
        ([modulePath, moduleNames]) =>
          `import { ${moduleNames.join(", ")} } from "@/components/charts/${modulePath}";\n`
      )
      .join("");
  });
}

function transformForRegistry(content, filePath, directChartImports) {
  const forbidden = content.match(FORBIDDEN_IMPORT);
  if (forbidden) {
    throw new Error(
      `${filePath} imports ${forbidden[1]}; inline the SVG instead so registry installs stay icon-light.`
    );
  }

  const source = directChartImports
    ? splitChartImports(content, filePath)
    : content;

  return source
    .replaceAll("@bklitui/ui/charts", "@/components/charts")
    .replaceAll("@/components/docs/use-world-data", "@/lib/use-world-data");
}

function copyBlockFile(blockId, relativePath) {
  const sourcePath = join(webBlocksRoot, blockId, "files", relativePath);
  const targetPath = join(registryBlocksRoot, blockId, relativePath);

  if (relativePath === "lib/use-world-data.tsx") {
    const sharedSource = join(
      uiRoot,
      "../../apps/web/components/docs/use-world-data.tsx"
    );
    mkdirSync(dirname(targetPath), { recursive: true });
    cpSync(sharedSource, targetPath);
    return;
  }

  if (!existsSync(sourcePath)) {
    throw new Error(`Block source not found: ${sourcePath}`);
  }

  mkdirSync(dirname(targetPath), { recursive: true });
  const content = transformForRegistry(
    readFileSync(sourcePath, "utf8"),
    relativePath,
    BLOCKS[blockId].directChartImports
  );
  writeFileSync(targetPath, content);
}

function blockRegistryFiles(blockId, relativePaths) {
  return relativePaths.map((relativePath) => ({
    path: `registry/blocks/${blockId}/${relativePath}`,
    type: relativePath.endsWith(".ts") ? "registry:lib" : "registry:component",
    target: relativePath,
  }));
}

function blockChartIndexFile(blockId) {
  if (!BLOCK_CHART_INDEX[blockId]) {
    return null;
  }

  return {
    path: `registry/examples/${blockId}-index.ts`,
    type: "registry:lib",
    target: "components/charts/index.ts",
  };
}

const chartStatFlowItem = {
  name: "chart-stat-flow",
  type: "registry:component",
  title: "Chart Stat Flow",
  description: "Animated stat value and label for chart overlays",
  registryDependencies: ["@bklit/utils"],
  dependencies: ["@number-flow/react", "motion"],
  files: [
    {
      path: "src/charts/chart-stat-flow.tsx",
      type: "registry:component",
      target: "components/charts/chart-stat-flow.tsx",
    },
  ],
};

mkdirSync(examplesDir, { recursive: true });
mkdirSync(registryBlocksRoot, { recursive: true });

for (const [blockId, spec] of Object.entries(BLOCKS)) {
  for (const relativePath of spec.files) {
    copyBlockFile(blockId, relativePath);
  }

  const exportName = COMPONENT_EXPORTS[blockId];
  const mainComponentPath = spec.files[0];
  const importPath = `@/components/${mainComponentPath
    ?.replace("components/", "")
    .replace(".tsx", "")}`;

  const exampleContent = `"use client";

import { ${exportName} } from "${importPath}";

export default function Component() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full ${spec.previewMaxWidth}">
        <${exportName} />
      </div>
    </main>
  );
}
`;

  writeFileSync(join(examplesDir, `${blockId}.tsx`), exampleContent);

  const chartIndex = BLOCK_CHART_INDEX[blockId];
  if (chartIndex) {
    writeFileSync(
      join(examplesDir, `${blockId}-index.ts`),
      `/** biome-ignore-all lint/performance/noBarrelFile: v0 registry example barrel for shadcn install */\n${chartIndex}\n`
    );
  }
}

const registry = JSON.parse(readFileSync(registryPath, "utf8"));

const generatedNames = new Set([
  "chart-stat-flow",
  ...Object.keys(BLOCKS).flatMap((blockId) => [blockId, `${blockId}-example`]),
]);

registry.items = registry.items.filter(
  (item) => !generatedNames.has(item.name)
);

registry.items.push(chartStatFlowItem);

for (const [blockId, spec] of Object.entries(BLOCKS)) {
  const blockFiles = blockRegistryFiles(blockId, spec.files);
  const chartIndexFile = blockChartIndexFile(blockId);
  if (chartIndexFile) {
    blockFiles.push(chartIndexFile);
  }

  registry.items.push({
    name: blockId,
    type: "registry:block",
    title: spec.title,
    description: spec.description,
    registryDependencies: spec.registryDependencies,
    dependencies: spec.dependencies,
    files: blockFiles,
  });

  const exampleFiles = [
    {
      path: `registry/examples/${blockId}.tsx`,
      type: "registry:page",
      target: "app/page.tsx",
    },
  ];

  if (chartIndexFile) {
    exampleFiles.push(chartIndexFile);
  }

  registry.items.push({
    name: `${blockId}-example`,
    type: "registry:example",
    title: `${spec.title} Example`,
    description: `${spec.description} — demo for Open in v0`,
    registryDependencies: [`@bklit/${blockId}`],
    dependencies: spec.dependencies,
    files: exampleFiles,
  });
}

writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
console.log(
  `Synced ${Object.keys(BLOCKS).length} blocks into registry (${Object.keys(BLOCKS).length * 2 + 1} items).`
);
