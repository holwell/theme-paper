// 用 CDP 强制设备尺寸，做真移动端截图与量测。
// node scripts/cdp-shot.mjs <页面名> [--width=390] [--height=844] [--mobile] [--measure] [--out=xxx.png]
// 为什么不用 --window-size：Chrome headless 的窗口最小约 512px，390 会被钳住，
// 截出来的图只是裁切，量出来的宽度全是 512 —— 会得出完全错误的结论。
import { createServer } from "node:http";
import { readFile, stat, writeFile } from "node:fs/promises";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const previewDir = join(root, "preview");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const args = process.argv.slice(2);
const num = (flag, dflt) => {
  const hit = args.find((a) => a.startsWith(`--${flag}=`));
  return hit ? Number(hit.split("=")[1]) : dflt;
};
const width = num("width", 390);
const height = num("height", 844);
const mobile = args.includes("--mobile") || width < 700;
const measure = args.includes("--measure");
const name = args.find((a) => !a.startsWith("--")) || "moments";
const outPath =
  (args.find((a) => a.startsWith("--out=")) || "").split("=")[1] ||
  join(previewDir, `${name}-${width}${mobile ? "-m" : ""}.png`);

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

// ---- 启动 Chrome，拿 DevTools 的 ws 地址 ----
// --profile=<dir> 复用同一个 user-data-dir：IndexedDB / localStorage 会留下来，
// 用来验证「刷新后草稿还在」这类跨页面行为。不传就是一次性的临时目录。
const profileArg = (args.find((a) => a.startsWith("--profile=")) || "").split("=")[1];
const profile = profileArg
  ? (mkdirSync(profileArg, { recursive: true }), join(root, profileArg))
  : mkdtempSync(join(tmpdir(), "cdp-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "about:blank",
]);

const wsUrl = await new Promise((resolve, reject) => {
  let buf = "";
  const t = setTimeout(() => reject(new Error("DevTools 启动超时")), 15000);
  chrome.stderr.on("data", (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) {
      clearTimeout(t);
      resolve(m[1]);
    }
  });
});

const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));

let seq = 0;
const pending = new Map();
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  }
});

const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });

await send("Page.enable", {}, sessionId);
await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile,
}, sessionId);

const loaded = new Promise((resolve) => {
  const onMsg = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method === "Page.loadEventFired" && msg.sessionId === sessionId) {
      ws.removeEventListener("message", onMsg);
      resolve();
    }
  };
  ws.addEventListener("message", onMsg);
});
await send("Page.navigate", { url: `http://127.0.0.1:${port}/${name}.html` }, sessionId);
await loaded;
// 等字体与入场动画稳定
await new Promise((r) => setTimeout(r, 1200));

if (measure) {
  const expr = `(() => {
    const out = [];
    document.querySelectorAll(".moment-photos").forEach((grid, i) => {
      const r = grid.getBoundingClientRect();
      const imgs = [...grid.querySelectorAll("img")].map((im) => {
        const b = im.getBoundingClientRect();
        return Math.round(b.width) + "x" + Math.round(b.height);
      });
      const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
      out.push("grid" + i + "[" + grid.className + "] w=" + Math.round(r.width) + " cols=" + cols + " imgs=" + imgs.join(","));
    });
    const doc = document.documentElement;
    out.push("viewport=" + doc.clientWidth + " scrollWidth=" + doc.scrollWidth + " overflow=" + (doc.scrollWidth - doc.clientWidth));
    return out.join("\\n");
  })()`;
  const { result } = await send("Runtime.evaluate", { expression: expr, returnByValue: true }, sessionId);
  console.log(result.value);
}

// --eval=JS 任意表达式，方便临时量取某个元素
const evalArg = args.find((a) => a.startsWith("--eval="));
if (evalArg) {
  const { result, exceptionDetails } = await send(
    "Runtime.evaluate",
    { expression: evalArg.slice(7), returnByValue: true, awaitPromise: true },
    sessionId,
  );
  console.log(exceptionDetails ? JSON.stringify(exceptionDetails) : JSON.stringify(result.value, null, 1));
}

if (!args.includes("--measure-only")) {
  // --viewport-only：只截当前视口。
  // 带 captureBeyondViewport 的整页截图会把 <dialog> 这类顶层元素按
  // 视口原点摆放，截出来会歪到左上角、还带滚动条，看着像布局错了。
  const viewportOnly = args.includes("--viewport-only");
  const { contentSize } = await send("Page.getLayoutMetrics", {}, sessionId);
  const { data } = await send(
    "Page.captureScreenshot",
    {
      format: "png",
      captureBeyondViewport: !viewportOnly,
      clip: {
        x: 0,
        y: 0,
        width,
        height: viewportOnly ? height : Math.min(contentSize.height, 8000),
        scale: 1,
      },
    },
    sessionId,
  );
  await writeFile(outPath, Buffer.from(data, "base64"));
  console.log("shot:", outPath);
}

ws.close();
chrome.kill();
server.close();
// Chrome 退出前还占着 profile，删不掉是正常的，忽略即可
await new Promise((r) => chrome.on("exit", r));
if (!profileArg) {
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}
