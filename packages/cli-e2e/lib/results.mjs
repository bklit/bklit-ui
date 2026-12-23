import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { RESULTS_DIR } from "./cases.mjs";

export const resultPath = (id, file) => join(RESULTS_DIR, id, file);

export async function resetResult(id) {
  await rm(join(RESULTS_DIR, id), { recursive: true, force: true });
  await mkdir(join(RESULTS_DIR, id), { recursive: true });
}

export const saveResult = (id, result) =>
  writeFile(resultPath(id, "result.json"), JSON.stringify(result, null, 2));

export async function readResult(id) {
  try {
    return JSON.parse(await readFile(resultPath(id, "result.json"), "utf8"));
  } catch {
    return { status: "not run" };
  }
}
