import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { WORK_DIR } from "./cases.mjs";
import { run } from "./terminal.mjs";

const edit = async (file, change) =>
  writeFile(file, change(await readFile(file, "utf8")));

/** Follow https://ui.shadcn.com/docs/installation/vite: Tailwind and the @/ alias. */
async function addTailwindToVite(dir) {
  await run("npm install tailwindcss @tailwindcss/vite", dir);
  await run("npm install -D @types/node", dir);
  await writeFile(join(dir, "src/index.css"), '@import "tailwindcss";\n');
  const paths = '"paths": { "@/*": ["./src/*"] }';
  await writeFile(
    join(dir, "tsconfig.json"),
    `{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ],
  "compilerOptions": { ${paths} }
}
`
  );
  await edit(join(dir, "tsconfig.app.json"), (json) =>
    json.replace('"compilerOptions": {', `"compilerOptions": {\n    ${paths},`)
  );
  await writeFile(
    join(dir, "vite.config.ts"),
    `import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
});
`
  );
}

/** Create a fresh boilerplate app and return its folder. */
export async function createApp({ id, framework, style }) {
  const dir = join(WORK_DIR, id);
  await rm(dir, { recursive: true, force: true });
  if (framework === "next") {
    const tailwind = style === "plain" ? "--no-tailwind" : "--tailwind";
    await run(
      `npx --yes create-next-app@latest ${id} --yes --ts --app --no-src-dir ${tailwind} --use-npm --disable-git`,
      WORK_DIR
    );
  } else {
    await run(
      `npm create --yes vite@latest ${id} -- --template react-ts --no-interactive`,
      WORK_DIR
    );
    await run("npm install", dir);
    if (style !== "plain") {
      await addTailwindToVite(dir);
    }
  }
  if (style === "shadcn") {
    await run("npx --yes shadcn@latest init --yes --defaults", dir);
  }
  return dir;
}

const COPIED_IMPORTS = `import { Area, AreaChart } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";`;

const PACKAGE_IMPORTS = `import "@bklit/ui/styles.css";
import { Area, AreaChart, ChartTooltip, Grid, XAxis } from "@bklit/ui";`;

/** Every app gets this same chart. Only the imports differ. */
const chart = (imports) => `"use client";

${imports}

const data = [
  { date: new Date("2026-01-01T12:00:00Z"), revenue: 12000 },
  { date: new Date("2026-01-02T12:00:00Z"), revenue: 13500 },
  { date: new Date("2026-01-03T12:00:00Z"), revenue: 11000 },
  { date: new Date("2026-01-04T12:00:00Z"), revenue: 16200 },
  { date: new Date("2026-01-05T12:00:00Z"), revenue: 14800 },
  { date: new Date("2026-01-06T12:00:00Z"), revenue: 19400 },
];

export function RevenueChart() {
  return (
    <div data-testid="chart" style={{ width: 760 }}>
      <AreaChart data={data}>
        <Grid horizontal />
        <Area dataKey="revenue" />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}
`;

/** Replace the boilerplate page with the chart. */
export async function useChart(dir, { framework, style }) {
  const root = framework === "next" ? dir : join(dir, "src");
  await mkdir(join(root, "components"), { recursive: true });
  await writeFile(
    join(root, "components/revenue-chart.tsx"),
    chart(style === "plain" ? PACKAGE_IMPORTS : COPIED_IMPORTS)
  );
  const from = framework === "next" ? "../components" : "./components";
  await writeFile(
    join(root, framework === "next" ? "app/page.tsx" : "App.tsx"),
    `import { RevenueChart } from "${from}/revenue-chart";

export default function App() {
  return <RevenueChart />;
}
`
  );
}
