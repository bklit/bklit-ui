import { spawn } from "node:child_process";

const RUNNERS = {
  npm: ["npx", "--yes"],
  pnpm: ["pnpm", "dlx"],
  yarn: ["yarn", "dlx"],
  bun: ["bunx"],
};

const INSTALLERS = {
  npm: "npm install",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
};

/** The command that installs the charts as a package, for projects without Tailwind. */
export function packageCommand(userAgent = "") {
  const [name] = userAgent.split("/");
  const install = Object.hasOwn(INSTALLERS, name)
    ? INSTALLERS[name]
    : INSTALLERS.npm;
  return `${install} @bklit/ui@beta`;
}

/** Run shadcn with the package manager that ran us: `pnpm dlx @bklit/add` uses pnpm. */
export function runnerFor(userAgent = "") {
  const [name, version = ""] = userAgent.split(" ")[0].split("/");
  // Yarn 1 has no `dlx`.
  if (name === "yarn" && version.startsWith("1.")) {
    return RUNNERS.npm;
  }
  return Object.hasOwn(RUNNERS, name) ? RUNNERS[name] : RUNNERS.npm;
}

export function shadcnCommand(names, flags, userAgent) {
  return [
    ...runnerFor(userAgent),
    "shadcn@latest",
    "add",
    ...names.map((name) => `@bklit/${name}`),
    ...flags,
  ];
}

/** Set a project up for shadcn without its questions about styles and presets. */
export function initCommand(cwd, userAgent) {
  return [
    ...runnerFor(userAgent),
    "shadcn@latest",
    "init",
    "--yes",
    "--defaults",
    ...(cwd ? ["--cwd", cwd] : []),
  ];
}

/** Run a command in the user's terminal and resolve with its exit code. */
export function run([command, ...args]) {
  // Windows can only start npx, pnpm and yarn (`.cmd` files) through a shell.
  const shell = process.platform === "win32";
  // `npx -p @bklit/add bklit-add` exports its `-p`, which would stop our npx from
  // looking up shadcn.
  const { npm_config_package: _, ...env } = process.env;
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, shell, stdio: "inherit" });
    child.on("error", reject);
    child.on("close", (code) => resolve(code ?? 1));
  });
}
