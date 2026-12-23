import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { initCommand, packageCommand, run } from "./shadcn.js";

const QUESTION = `This project isn't set up for shadcn yet, which is how the charts get copied in.
Setup adds components.json, theme colors in your CSS, lib/utils and a button.

Set it up now? (Y/n) `;

const YES = /^(y|yes)?$/i;

async function usesTailwind(cwd) {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(join(cwd, "package.json"), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(
        `No package.json in ${cwd}. Run this in your React project's folder.`
      );
    }
    throw error;
  }
  return Boolean(
    manifest.dependencies?.tailwindcss ?? manifest.devDependencies?.tailwindcss
  );
}

async function confirm(question) {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  // Ctrl+C and Ctrl+D close the prompt without an answer.
  const closed = new Promise((done) => {
    prompt.once("close", () => done("no"));
  });
  const answer = await Promise.race([prompt.question(question), closed]);
  prompt.close();
  return YES.test(answer.trim());
}

/**
 * Get a project without `components.json` ready for `shadcn add`. On its own,
 * shadcn asks a question there that `--yes` doesn't answer, then exits 0
 * without adding anything.
 */
export async function ensureSetup(
  flags,
  userAgent,
  { interactive = process.stdin.isTTY } = {}
) {
  const cwdFlag = flags.findLastIndex((flag) => ["-c", "--cwd"].includes(flag));
  const cwdOption = cwdFlag === -1 ? undefined : flags[cwdFlag + 1];
  const cwd = resolve(cwdOption ?? ".");
  if (existsSync(join(cwd, "components.json"))) {
    return;
  }

  if (!(await usesTailwind(cwd))) {
    throw new Error(`This copies in charts styled with Tailwind CSS, which isn't in this project's package.json.

Not using Tailwind? Install the charts as a package with its own CSS (beta):
  ${packageCommand(userAgent)}
  https://bklit.com/docs/npm-package

Prefer to copy the source? Add Tailwind, then run this again: https://tailwindcss.com/docs/installation
In a monorepo, run this in your app's folder or pass --cwd apps/web.`);
  }
  if (flags.includes("--dry-run")) {
    throw new Error(
      "This project isn't set up for shadcn yet, so there's nothing to preview. Run this without --dry-run to set it up."
    );
  }
  if (!(flags.includes("-y") || flags.includes("--yes"))) {
    if (!interactive) {
      throw new Error(
        "This project isn't set up for shadcn yet. Run this again with --yes to set it up and add the chart."
      );
    }
    if (!(await confirm(QUESTION))) {
      throw new Error("Nothing was added.");
    }
  }

  const command = initCommand(cwdOption, userAgent);
  console.log(`\nRunning: ${command.join(" ")}\n`);
  if ((await run(command)) !== 0) {
    throw new Error(
      "shadcn setup didn't finish, so nothing was added. Fix the problem above and run this again."
    );
  }
}
