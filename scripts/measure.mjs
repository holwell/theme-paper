// 量取预览页里元素的实际尺寸：node scripts/measure.mjs <页面名> [--width=1280]
// 原理：把测量脚本注入到页面里，把结果写进 <title>，再用 --dump-dom 取回来。
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const previewDir = join(root, "preview");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const args = process.argv.slice(2);
const width = Number((args.find((a) => a.startsWith("--width=")) || "--width=1280").split("=")[1]);
const name = args.find((a) => !a.startsWith("--")) || "moments";

const PROBE = `<script>
window.addEventListener("load", () => {
  const out = [];
  document.querySelectorAll(".moment-photos").forEach((grid, i) => {
    const gr = grid.getBoundingClientRect();
    const imgs = [...grid.querySelectorAll("img")].map((im) => {
      const r = im.getBoundingClientRect();
      return Math.round(r.width) + "x" + Math.round(r.height);
    });
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    out.push("grid" + i + "[" + grid.className + "] w=" + Math.round(gr.width) + " cols=" + cols + " imgs=" + imgs.join(","));
  });
  const doc = document.documentElement;
  let el = document.querySelector(".moment-photos");
  while (el && el !== document.body) {
    const cs = getComputedStyle(el);
    out.push(el.tagName.toLowerCase() + "." + el.className + "=" + Math.round(el.getBoundingClientRect().width) + " pad:" + cs.paddingLeft + "/" + cs.paddingRight);
    el = el.parentElement;
  }
  out.push("overflow=" + (doc.scrollWidth - doc.clientWidth));
  document.title = "MEASURE::" + out.join(" || ");
});
</script>`;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  let file = join(previewDir, url === "/" ? "/index.html" : url);
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = join(file, "index.html");
    let body = await readFile(file);
    const ext = extname(file);
    if (ext === ".html") {
      body = body.toString("utf8").replace("</body>", PROBE + "</body>");
    }
    res.writeHead(200, { "content-type": MIME[ext] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const profile = mkdtempSync(join(tmpdir(), "measure-"));

const dom = await new Promise((resolve) => {
  const p = spawn(CHROME, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    `--user-data-dir=${profile}`,
    "--virtual-time-budget=5000",
    `--window-size=${width},2000`,
    "--dump-dom",
    `http://127.0.0.1:${port}/${name}.html`,
  ]);
  let out = "";
  p.stdout.on("data", (d) => (out += d));
  p.on("close", () => resolve(out));
});

rmSync(profile, { recursive: true, force: true });
server.close();

const m = dom.match(/MEASURE::([^<]*)/);
if (!m) {
  console.log("未取到测量结果");
  process.exit(1);
}
for (const line of m[1].split(" || ")) console.log(line);
