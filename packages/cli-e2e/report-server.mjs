import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { CASES } from "./lib/cases.mjs";
import { readResult, resultPath } from "./lib/results.mjs";

const PORT = Number(process.env.PORT ?? 3040);
const IMAGES = {
  "cli.png": "CLI",
  "chart.png": "Chart",
  "hover.png": "On hover",
};

const escapeHtml = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

async function renderCase({ id, title }) {
  const { status, error } = await readResult(id);
  const figure = (file) =>
    existsSync(resultPath(id, file))
      ? `<figure><figcaption>${IMAGES[file]}</figcaption><img src="/${id}/${file}" alt="${title}, ${IMAGES[file]}"></figure>`
      : "";
  return `<section><h2>${title} <small class="${status}">${status}</small></h2>
${error ? `<pre>${escapeHtml(error)}</pre>` : ""}
<div class="pair"><div>${figure("cli.png")}</div><div>${figure("chart.png")}${figure("hover.png")}</div></div></section>`;
}

async function renderReport() {
  const sections = await Promise.all(CASES.map(renderCase));
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Bklit CLI tests</title>
<style>
body{font:15px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1600px;padding:24px;color:#18181b;background:#fff}
h1{font-size:22px}h2{font-size:17px;margin:0 0 12px}small{font-weight:400;color:#71717a;margin-left:8px}
.passed{color:#15803d}.failed{color:#b91c1c}
section{border-top:1px solid #e4e4e7;padding:24px 0}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:24px;align-items:start}
figure{margin:0 0 16px}figcaption{color:#71717a;margin-bottom:6px}
img{display:block;max-width:100%;border:1px solid #e4e4e7}
pre{overflow:auto;background:#fafafa;padding:12px;font-size:12px}
</style><h1>Bklit CLI tests</h1>${sections.join("")}</html>`;
}

createServer(async (request, response) => {
  const [, id, file] = new URL(request.url, "http://localhost").pathname.split(
    "/"
  );
  if (!id) {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(await renderReport());
    return;
  }
  const known = CASES.some((item) => item.id === id) && file in IMAGES;
  if (!(known && existsSync(resultPath(id, file)))) {
    response.statusCode = 404;
    response.end("Not found");
    return;
  }
  response.setHeader("Content-Type", "image/png");
  response.setHeader("Cache-Control", "no-store");
  response.end(await readFile(resultPath(id, file)));
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Report: http://localhost:${PORT}`);
});
