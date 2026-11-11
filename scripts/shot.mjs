// 预览页截图工具：node scripts/shot.mjs [页面名...] [--width=1280] [--height=1400]
// 页面名不带 .html，输出到 preview/<名字>-<宽度>.png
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
const num = (flag, dflt) => {
  const hit = args.find((a) => a.startsWith(`--${flag}=`));
  return hit ? Number(hit.split("=")[1]) : dflt;
};
const width = num("width", 1280);
const height = num("height", 1400);
const names = args.filter((a) => !a.startsWith("--"));
const pages = names.length ? names : ["moments"];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  let file = join(previewDir, url === "/" ? "/index.html" : url);
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const shot = (name) =>
  new Promise((resolve) => {
    const out = join(previewDir, `${name}-${width}.png`);
    const profile = mkdtempSync(join(tmpdir(), "shot-"));
    const p = spawn(CHROME, [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      `--user-data-dir=${profile}`,
      "--virtual-time-budget=5000",
      `--window-size=${width},${height}`,
      `--screenshot=${out}`,
      `http://127.0.0.1:${port}/${name}.html`,
    ]);
    p.on("close", () => {
      rmSync(profile, { recursive: true, force: true });
      resolve(out);
    });
  });

for (const name of pages) {
  console.log("shot:", await shot(name));
}

server.close();
