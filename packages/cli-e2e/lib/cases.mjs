import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Outside the repo, so the apps don't join the pnpm workspace. */
export const WORK_DIR = join(tmpdir(), "bklit-cli-e2e");
export const RESULTS_DIR = fileURLToPath(
  new URL("../results", import.meta.url)
);

const FRAMEWORKS = { next: "Next.js", vite: "Vite" };
const STYLES = {
  tailwind: "Tailwind, no shadcn",
  shadcn: "Tailwind and shadcn",
  plain: "No Tailwind, no shadcn",
};

export const CASES = Object.keys(STYLES).flatMap((style, row) =>
  Object.keys(FRAMEWORKS).map((framework, column) => ({
    id: `${framework}-${style}`,
    title: `${FRAMEWORKS[framework]}: ${STYLES[style]}`,
    framework,
    style,
    port: 4300 + row * 2 + column,
  }))
);
