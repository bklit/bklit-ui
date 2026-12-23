import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { WORK_DIR } from "./cases.mjs";
import { run } from "./terminal.mjs";

/** Pack @bklit/ui the way npm would, unless a published version was asked for. */
export default async function setup() {
  await mkdir(WORK_DIR, { recursive: true });
  if (process.env.BKLIT_UI) {
    return;
  }
  for (const file of await readdir(WORK_DIR)) {
    if (file.endsWith(".tgz")) {
      await rm(join(WORK_DIR, file));
    }
  }
  const source = fileURLToPath(new URL("../../npm-ui", import.meta.url));
  await run(`npm pack --pack-destination "${WORK_DIR}"`, source);
  const tarball = (await readdir(WORK_DIR)).find((f) => f.endsWith(".tgz"));
  process.env.BKLIT_UI = `../${tarball}`;
}
