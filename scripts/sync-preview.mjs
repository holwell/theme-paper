import { createHash } from "node:crypto";
/**
 * 把构建产物同步到静态预览目录。
 *
 * 构建出的 CSS 里资源路径是 `/themes/<主题名>/assets/xxx.woff2`（Halo 的部署路径），
 * 预览页脱离 Halo 打开时无法解析，所以这里改写成相对路径并把字体分片一起拷过去。
 *
 * 注意：输出文件名带内容哈希（style-<hash>.css），并自动回写 preview/*.html 里的引用。
 * 早期版本用的是固定名 style.css，浏览器会长期缓存旧内容，导致改了样式预览却看不到变化。
 *
 * 用法：pnpm build-only && pnpm preview:sync
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const assetsDir = join(root, "templates", "assets");
const previewRoot = join(root, "preview");
const previewAssets = join(previewRoot, "assets");

const entries = readdirSync(assetsDir);
const cssFile = entries.find((name) => name.startsWith("main-") && name.endsWith(".css"));

if (!cssFile) {
  throw new Error("未找到构建产物 CSS，请先执行 pnpm build-only");
}

mkdirSync(previewAssets, { recursive: true });

const css = readFileSync(join(assetsDir, cssFile), "utf8");
const rewritten = css.replace(/\/themes\/[^/]+\/assets\//g, "./");

// 内容哈希：样式一变，文件名就变，浏览器必然重新拉取
const hash = createHash("sha256").update(rewritten).digest("hex").slice(0, 8);
const cssName = `style-${hash}.css`;
writeFileSync(join(previewAssets, cssName), rewritten);

// 清掉历史版本，避免目录里堆积
for (const name of readdirSync(previewAssets)) {
  if (/^style(-[0-9a-f]{8})?\.css$/.test(name) && name !== cssName) {
    rmSync(join(previewAssets, name), { force: true });
  }
}

// 交互脚本同样按内容哈希命名
const jsFile = entries.find((name) => name.startsWith("main-") && name.endsWith(".js"));
if (!jsFile) {
  throw new Error("未找到构建产物 JS，请先执行 pnpm build-only");
}
const js = readFileSync(join(assetsDir, jsFile), "utf8");
const jsHash = createHash("sha256").update(js).digest("hex").slice(0, 8);
const jsName = `main-${jsHash}.js`;
writeFileSync(join(previewAssets, jsName), js);

for (const name of readdirSync(previewAssets)) {
  if (/^main(-[0-9a-f]{8})?\.js$/.test(name) && name !== jsName) {
    rmSync(join(previewAssets, name), { force: true });
  }
}

// 回写所有预览页的样式引用，并把交互脚本注入进去
// （预览页是静态手写的，不注入的话导航高亮、文章页展开元信息这些行为看不到效果）
const href = `./assets/${cssName}`;
const scriptTag = `<script type="module" src="./assets/${jsName}"></script>`;
const htmlFiles = readdirSync(previewRoot).filter((name) => name.endsWith(".html"));
const touched = [];

for (const name of htmlFiles) {
  const file = join(previewRoot, name);
  const html = readFileSync(file, "utf8");
  let next = html.replace(
    /(<link[^>]*rel="stylesheet"[^>]*href=")\.?\/?assets\/style(-[0-9a-f]{8})?\.css(")/g,
    `$1${href}$3`,
  );

  if (/assets\/main(-[0-9a-f]{8})?\.js/.test(next)) {
    next = next.replace(
      /<script type="module"[^>]*src="\.?\/?assets\/main(-[0-9a-f]{8})?\.js"[^>]*><\/script>/g,
      scriptTag,
    );
  } else if (next.includes("</body>")) {
    next = next.replace("</body>", `  ${scriptTag}\n  </body>`);
  }

  if (next !== html) {
    writeFileSync(file, next);
    touched.push(name);
  }
}

// 动态 import 拆出来的 chunk（正文编辑器、Markdown 渲染）：
// main-*.js 里按相对路径引用它们，所以得一起拷到 assets/，
// 否则预览页打开发布页时那两个 chunk 会 404。
const chunks = entries.filter((name) => name.endsWith(".js") && !name.startsWith("main-"));
for (const name of chunks) {
  copyFileSync(join(assetsDir, name), join(previewAssets, name));
}
for (const name of readdirSync(previewAssets)) {
  if (name.endsWith(".js") && !name.startsWith("main-") && !chunks.includes(name)) {
    rmSync(join(previewAssets, name), { force: true });
  }
}

// 拷贝字体分片（已存在则覆盖）
let fontCount = 0;
for (const name of entries) {
  if (!name.endsWith(".woff2")) continue;
  copyFileSync(join(assetsDir, name), join(previewAssets, name));
  fontCount += 1;
}

// 顺带清掉预览目录里没被引用的旧分片
const referenced = new Set([...rewritten.matchAll(/url\(\.\/([^)]+\.woff2)\)/g)].map((m) => m[1]));
let removed = 0;
for (const name of readdirSync(previewAssets)) {
  if (name.endsWith(".woff2") && !referenced.has(name)) {
    rmSync(join(previewAssets, name), { force: true });
    removed += 1;
  }
}

console.log(`预览已同步：${cssFile} → assets/${cssName}`);
console.log(`交互脚本：${jsFile} → assets/${jsName}`);
console.log(`字体分片：拷贝 ${fontCount} 个，清理 ${removed} 个`);
console.log(`已更新样式引用：${touched.length ? touched.join(", ") : "无（引用已是该版本）"}`);

if (!existsSync(join(previewAssets, cssName))) {
  throw new Error("样式文件写入失败");
}
