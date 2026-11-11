/**
 * 把京华老宋体切成适合网页分发的 woff2 分片。
 *
 * 做法与源站 023.me 一致：整字体全量切片（不裁剪字符集），
 * 每片用 unicode-range 声明覆盖范围，浏览器按需下载命中的分片。
 *
 * 用法：
 *   node scripts/build-fonts.mjs <字体文件路径>
 *   node scripts/build-fonts.mjs assets/fonts/KingHwa_OldSong.ttf
 *
 * 产物：src/fonts/kinghwa/{result.css, *.woff2}
 */
import { existsSync, mkdirSync, readFileSync, rmSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fontSplit } from "cn-font-split";

const FONT_FAMILY = "KingHwa_OldSong";
const LOCAL_NAMES = ["KingHwa_OldSong", "京华老宋体", "京華老宋体"];
const OUT_DIR = resolve("src/fonts/kinghwa");
const CHUNK_SIZE = 60 * 1024;

const inputPath = resolve(process.argv[2] || "assets/fonts/KingHwa_OldSong.ttf");

if (!existsSync(inputPath)) {
  console.error(`找不到字体文件：${inputPath}`);
  console.error("");
  console.error("京华老宋体由作者「特里王 / 活字攷古」通过微信公众号发布，需自行获取。");
  console.error("拿到 TTF 后放到 assets/fonts/ 下，再执行：");
  console.error("  node scripts/build-fonts.mjs assets/fonts/KingHwa_OldSong.ttf");
  process.exit(1);
}

const inSize = statSync(inputPath).size;
console.log(`输入：${inputPath}`);
console.log(`原始体积：${(inSize / 1024 / 1024).toFixed(2)} MB`);

// 清空旧产物，避免残留过期分片
if (existsSync(OUT_DIR)) {
  rmSync(OUT_DIR, { recursive: true, force: true });
}
mkdirSync(OUT_DIR, { recursive: true });

const input = new Uint8Array(readFileSync(inputPath));

console.time("切片耗时");
await fontSplit({
  input,
  outDir: OUT_DIR,
  css: {
    fontFamily: FONT_FAMILY,
    fontWeight: "400",
    fontStyle: "normal",
    fontDisplay: "swap",
    localFamily: LOCAL_NAMES,
    compress: true,
  },
  chunkSize: CHUNK_SIZE,
  // 分片文件名用短哈希，改字体后文件名变化，天然绕过缓存
  renameOutputFont: "[hash:6].[ext]",
  silent: true,
});
console.timeEnd("切片耗时");

// 统计产物
const files = readdirSync(OUT_DIR);
const woff2 = files.filter((f) => f.endsWith(".woff2"));
const cssFile = files.find((f) => f.endsWith(".css"));
const totalBytes = woff2.reduce((sum, f) => sum + statSync(join(OUT_DIR, f)).size, 0);

console.log("");
console.log(`分片数：${woff2.length}`);
console.log(`分片总体积：${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`平均单片：${(totalBytes / woff2.length / 1024).toFixed(1)} KB`);
console.log(`CSS 产物：${cssFile ?? "（未生成）"}`);

if (!cssFile) {
  console.error("警告：未生成 CSS 文件，请检查 cn-font-split 版本行为");
  process.exit(1);
}

// 校验：CSS 里的 url 是否都能对上实际文件
const css = readFileSync(join(OUT_DIR, cssFile), "utf8");
const referenced = new Set([...css.matchAll(/url\(["']?\.\/([^"')]+\.woff2)["']?\)/g)].map((m) => m[1]));
const missing = [...referenced].filter((f) => !woff2.includes(f));
const orphan = woff2.filter((f) => !referenced.has(f));

console.log(`CSS 引用分片：${referenced.size} 个`);
console.log(`缺失：${missing.length}　多余：${orphan.length}`);

if (missing.length || orphan.length) {
  console.error("产物不一致，请检查：");
  if (missing.length) console.error("  缺失 " + missing.slice(0, 5).join(", "));
  if (orphan.length) console.error("  多余 " + orphan.slice(0, 5).join(", "));
  process.exit(1);
}

const faceCount = (css.match(/@font-face/g) || []).length;
console.log(`@font-face 规则：${faceCount} 条`);
console.log("");
console.log("完成。下一步在 src/js/main.ts 中引入：");
console.log(`  import "./fonts/kinghwa/${cssFile}";`);
