// 验证导航高亮的例外规则：文章详情 /archives/{slug} 不应点亮「归档」
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assets = join(root, "templates/assets");
const jsName = readdirSync(assets).find((f) => /^main-.*\.js$/.test(f));
const js = readFileSync(join(assets, jsName), "utf8");

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const page = (extra) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>t</title>
<script type="module" src="/js/main.js"></script></head>
<body>
<nav class="primary-nav">
  <a href="/">博文</a>
  <a href="/archives">归档</a>
  <a href="/categories">分类</a>
  <a href="/tags">标签</a>
</nav>
<main>${extra}</main>
</body></html>`;

const server = createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url === "/js/main.js") {
    res.writeHead(200, { "content-type": "text/javascript" });
    return res.end(js);
  }
  // 文章详情页带 data-page="post"；归档页不带
  const isPost = url.startsWith("/archives/") && url !== "/archives";
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(page(isPost ? '<article data-page="post"></article>' : "<div></div>"));
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const dump = (path) =>
  new Promise((resolve) => {
    const p = spawn(CHROME, [
      "--headless=new",
      "--disable-gpu",
      "--virtual-time-budget=3000",
      "--dump-dom",
      `http://127.0.0.1:${port}${path}`,
    ]);
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.on("close", () => resolve(out));
  });

const activeOf = (dom) => {
  const m = dom.match(/<nav class="primary-nav">[\s\S]*?<\/nav>/);
  if (!m) return "（未找到导航）";
  return [...m[0].matchAll(/<a([^>]*)>([^<]*)<\/a>/g)]
    .filter((x) => x[1].includes("is-active"))
    .map((x) => x[2])
    .join(",") || "（无高亮）";
};

const cases = [
  ["/", "博文"],
  ["/archives", "归档"],
  ["/archives/hello-world", "（无高亮）"],
  ["/categories", "分类"],
  ["/categories/tech", "分类"],
  ["/tags/writing", "标签"],
];

let ok = true;
for (const [path, expect] of cases) {
  const got = activeOf(await dump(path));
  const pass = got === expect;
  if (!pass) ok = false;
  console.log(`${pass ? "✅" : "❌"} ${path.padEnd(24)} 高亮=${got.padEnd(10)} 期望=${expect}`);
}

server.close();
console.log(ok ? "\n全部通过" : "\n存在不符合预期的用例");
process.exit(ok ? 0 : 1);
