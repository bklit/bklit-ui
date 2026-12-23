import { expect, test } from "@playwright/test";
import { createApp, useChart } from "../lib/apps.mjs";
import { CASES } from "../lib/cases.mjs";
import { resetResult, resultPath, saveResult } from "../lib/results.mjs";
import {
  run,
  runInTerminal,
  screenshotTerminal,
  startServer,
} from "../lib/terminal.mjs";

const ADD = "npx @bklit/add@latest area-chart";

/** The two middle points, either of which the pointer may snap to. */
const HOVERED = /11,000|16,200/;

async function addChart(dir, style) {
  const add = await runInTerminal(ADD, dir);
  if (style !== "plain") {
    return [add];
  }
  return [add, await runInTerminal(`npm install ${process.env.BKLIT_UI}`, dir)];
}

test.afterEach(async ({ page: _ }, info) => {
  const { id } = CASES.find((item) => item.id === info.title);
  if (info.status !== info.expectedStatus) {
    // biome-ignore lint/suspicious/noControlCharactersInRegex: strips terminal colors
    const error = info.error?.message?.replace(/\x1b\[[\d;]*m/g, "");
    await saveResult(id, { status: "failed", error });
  }
});

for (const item of CASES) {
  test(item.id, async ({ page, context }) => {
    const { id, framework, style, port } = item;
    await resetResult(id);
    const progress = (status) => saveResult(id, { status });

    await progress("creating app");
    const dir = await createApp(item);

    await progress("adding chart");
    const sessions = await addChart(dir, style);
    const terminal = await context.newPage();
    await screenshotTerminal(terminal, sessions, resultPath(id, "cli.png"));
    await terminal.close();

    if (style === "plain") {
      expect(sessions[0].code).toBe(1);
      expect(sessions[0].output).toContain("styled with Tailwind CSS");
    }
    expect(sessions.at(-1).code, sessions.at(-1).output).toBe(0);

    // The build also type-checks the added files.
    await progress("building app");
    await useChart(dir, item);
    await run("npm run build", dir);

    await progress("checking chart");
    const stop = startServer(
      framework === "next"
        ? `npx next start -p ${port}`
        : `npx vite preview --port ${port} --strictPort`,
      dir
    );
    try {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(message.text());
        }
      });
      const url = `http://localhost:${port}`;
      await expect
        .poll(
          () =>
            fetch(url).then(
              (r) => r.ok,
              () => false
            ),
          { timeout: 30_000 }
        )
        .toBe(true);
      await page.goto(url);

      const chart = page.getByTestId("chart");
      await expect(chart.getByText("Jan 1", { exact: true })).toBeVisible();
      // Let the entrance animation finish.
      await page.waitForTimeout(2500);
      const paths = await chart
        .locator("svg path")
        .evaluateAll((all) => all.map((path) => path.getAttribute("d")));
      const box = await chart.boundingBox();
      await chart.screenshot({ path: resultPath(id, "chart.png") });

      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await expect(chart.getByText(HOVERED).first()).toBeVisible();
      await page.waitForTimeout(600);
      await chart.screenshot({ path: resultPath(id, "hover.png") });

      expect(errors).toEqual([]);
      await saveResult(id, { status: "passed", paths, height: box.height });
    } finally {
      stop();
    }
  });
}
