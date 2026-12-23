import { readFile } from "node:fs/promises";
import { fetchItems, groupItems, resolveName } from "./registry.js";
import { run, shadcnCommand } from "./shadcn.js";

const HELP = `Add Bklit UI charts to your React project.

Usage
  npx @bklit/cli add <name...>   Add charts or blocks, e.g. area-chart
  npx @bklit/cli list            List charts and dashboard blocks
  npx @bklit/cli list --all      Also list parts such as tooltips and legends

"add" runs the shadcn CLI (shadcn add @bklit/<name>), which copies the source
into your project. Its options work here too:
  -y, --yes          Skip the confirmation prompt
  -o, --overwrite    Overwrite existing files
  -c, --cwd <dir>    Run in another directory
  -p, --path <dir>   Choose where the files go
  --dry-run          Preview without writing files

Docs: https://bklit.com/docs/installation`;

const FLAGS = new Set(["-y", "--yes", "-o", "--overwrite", "--dry-run"]);
const FLAGS_WITH_VALUE = new Set(["-c", "--cwd", "-p", "--path"]);

/** Allowed in option values, so nothing reaches the Windows shell unescaped. */
const SAFE_VALUE = /^[\w@./\\:~+-]+$/;
const FLAG_WITH_EQUALS = /^(--(?:cwd|path))=(.*)$/;
const SAFE_NAME = /^[a-z0-9][a-z0-9-]*$/;

/** Split `add` arguments into chart names and shadcn options. */
export function parseAddArgs(args) {
  const names = [];
  const flags = [];
  const rest = args.flatMap((arg) => {
    const split = FLAG_WITH_EQUALS.exec(arg);
    return split ? [split[1], split[2]] : [arg];
  });
  while (rest.length > 0) {
    const arg = rest.shift();
    if (FLAGS_WITH_VALUE.has(arg)) {
      const value = rest.shift();
      if (!value || value.startsWith("-")) {
        throw new Error(`${arg} needs a folder.`);
      }
      if (process.platform === "win32" && !SAFE_VALUE.test(value)) {
        throw new Error(
          `Can't pass "${value}" on Windows. Use a path without spaces or symbols.`
        );
      }
      flags.push(arg, value);
    } else if (FLAGS.has(arg)) {
      flags.push(arg);
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option ${arg}. See: npx @bklit/cli --help`);
    } else {
      names.push(arg);
    }
  }
  return { names, flags };
}

async function add(args) {
  const { names: inputs, flags } = parseAddArgs(args);
  if (inputs.length === 0) {
    throw new Error(
      "Which chart? For example: npx @bklit/cli add area-chart\nSee them all with: npx @bklit/cli list"
    );
  }

  const items = await fetchItems();
  const known = items.map((item) => item.name);
  const names = [];
  const problems = [];
  for (const input of inputs) {
    const { name, suggestion } = resolveName(input, known);
    if (name && SAFE_NAME.test(name)) {
      names.push(name);
    } else {
      problems.push(
        `There's no "${input}".${suggestion ? ` Did you mean "${suggestion}"?` : ""}`
      );
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `${problems.join("\n")}\nSee them all with: npx @bklit/cli list`
    );
  }

  const command = shadcnCommand(
    [...new Set(names)],
    flags,
    process.env.npm_config_user_agent
  );
  console.log(`Running: ${command.join(" ")}\n`);
  return run(command);
}

async function list(args) {
  const unknown = args.find((arg) => arg !== "--all");
  if (unknown) {
    throw new Error(`Unknown option ${unknown}. See: npx @bklit/cli --help`);
  }

  const groups = groupItems(await fetchItems());
  const sections = [
    ["Charts", groups.charts],
    ["Blocks", groups.blocks],
  ];
  if (args.includes("--all")) {
    sections.push(["Parts", groups.parts]);
  }
  const width = Math.max(
    ...sections.flatMap(([, items]) => items.map((item) => item.name.length))
  );
  for (const [title, items] of sections) {
    console.log(`${title}`);
    for (const item of items) {
      console.log(`  ${item.name.padEnd(width)}  ${item.title ?? ""}`);
    }
    console.log();
  }
  console.log("Add one with: npx @bklit/cli add <name>");
  console.log("See them live: https://bklit.com/charts");
  return 0;
}

async function version() {
  const url = new URL("../package.json", import.meta.url);
  console.log(JSON.parse(await readFile(url, "utf8")).version);
  return 0;
}

/** Run the CLI and resolve with the exit code. */
export async function main([command, ...args]) {
  const wantsHelp = args.includes("-h") || args.includes("--help");
  try {
    if (!command || wantsHelp || ["help", "-h", "--help"].includes(command)) {
      console.log(HELP);
      return 0;
    }
    if (["-v", "--version"].includes(command)) {
      return await version();
    }
    if (command === "add") {
      return await add(args);
    }
    if (command === "list") {
      return await list(args);
    }
    throw new Error(`Unknown command "${command}". See: npx @bklit/cli --help`);
  } catch (error) {
    const offline =
      error.name === "TimeoutError" || error.message === "fetch failed";
    console.error(
      offline
        ? "Couldn't reach bklit.com. Check your connection and try again."
        : error.message
    );
    return 1;
  }
}
