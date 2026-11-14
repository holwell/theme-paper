// 生成 categories / tags / moments 三个静态预览页，并统一更新所有预览页的导航
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const previewDir = join(root, "preview");

const NAV = [
  ["博文", "./index.html"],
  ["归档", "./archives.html"],
  ["分类", "./categories.html"],
  ["标签", "./tags.html"],
  ["瞬间", "./moments.html"],
  ["友链", "./links.html"],
];

const navHtml = (active) =>
  `<nav class="primary-nav" aria-label="主导航">\n` +
  NAV.map(
    ([label, href]) =>
      `              <a${label === active ? ' class="is-active"' : ""} href="${href}">${label}</a>`,
  ).join("\n") +
  `\n            </nav>`;

const shell = readFileSync(join(previewDir, "index.html"), "utf8");
const headEnd = shell.indexOf('<main class="site-main">');
const head = shell.slice(0, headEnd);
const tail = shell.slice(shell.indexOf("</main>"));

const page = (title, active, body) =>
  `${head
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(
      /<nav class="primary-nav"[\s\S]*?<\/nav>/,
      navHtml(active),
    )}<main class="site-main">\n${body}\n        ${tail}`;

// ---------- 分类（含子分类） ----------
const CATS = [
  {
    name: "随笔",
    count: 12,
    desc: "随手写下的碎片、念头和没头没尾的句子。",
    children: [
      ["日常", 7],
      ["深夜", 5],
    ],
  },
  {
    name: "写作",
    count: 9,
    desc: "关于写字这件事本身：工具、习惯、以及为什么还要写。",
    children: [
      ["排版", 5],
      ["字体", 4],
    ],
  },
  { name: "阅读", count: 7, desc: "", children: [] },
  { name: "技术", count: 4, desc: "折腾过程中留下的笔记，大多是踩坑记录。", children: [] },
];

const categories = page(
  "分类 - 纸间",
  "分类",
  `          <header class="page-heading">
            <p class="eyebrow">Categories</p>
            <h1>分类</h1>
            <p>共 ${CATS.length} 个分类</p>
          </header>

          <section class="page-content" aria-label="分类列表">
            <ol class="cat-index">
${CATS.map(
  (c, i) => `              <li class="cat-row" style="animation-delay: ${i * 50}ms">
                <span class="cat-index-no">${String(i + 1).padStart(2, "0")}</span>
                <span class="cat-body">
                  <a class="cat-name" href="./archives.html">${c.name}</a>${
                    c.desc ? `\n                  <span class="cat-desc">${c.desc}</span>` : ""
                  }${
                    c.children.length
                      ? `\n                  <span class="cat-children">${c.children
                          .map(([n]) => `<a href="./archives.html">${n}</a>`)
                          .join("")}</span>`
                      : ""
                  }
                </span>
              </li>`,
).join("\n")}
            </ol>
          </section>`,
);

// ---------- 标签 ----------
const TAGS = [
  ["写作", 14],
  ["读书", 11],
  ["日常", 9],
  ["随笔", 8],
  ["Vite", 6],
  ["Halo", 5],
  ["排版", 5],
  ["字体", 4],
  ["CSS", 4],
  ["深夜", 3],
  ["工具", 3],
  ["摄影", 2],
  ["旅行", 2],
  ["手冲咖啡", 1],
];

const tags = page(
  "标签 - 纸间",
  "标签",
  `          <header class="page-heading">
            <p class="eyebrow">Tags</p>
            <h1>标签</h1>
            <p>共 ${TAGS.length} 个标签</p>
          </header>

          <section class="page-content" aria-label="标签列表">
            <div class="tag-cloud">
${TAGS.map(
  ([name, count], i) => `              <a
                class="tag-chip"
                href="./archives.html"
                style="animation-delay: ${i * 25}ms; --w: ${count}"
              >
                <span class="tag-chip-hash" aria-hidden="true">#</span>
                <span class="tag-chip-name">${name}</span>
                <span class="tag-chip-count">${count}</span>
              </a>`,
).join("\n")}
            </div>
          </section>`,
);

// ---------- 瞬间 ----------
const HUES = [
  "d8cba6",
  "cbbf9d",
  "c2b493",
  "ded4b8",
  "cfc3a2",
  "bfb08c",
  "e0d6bd",
  "c8bb98",
  "d3c7a8",
];

const photo = (i) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 320 240"><rect width="320" height="240" fill="#${HUES[i % HUES.length]}"/><circle cx="230" cy="70" r="34" fill="#fffaf0" opacity=".55"/><path d="M0 190 L90 120 L170 190 L240 140 L320 200 L320 240 L0 240Z" fill="#fffaf0" opacity=".35"/></svg>`,
  )}`;

const PIN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>`;

const BUBBLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-3.8-.9L3 20.5l1.5-4.6a8.4 8.4 0 0 1-.9-3.9 8.4 8.4 0 0 1 8.4-8.4h.5a8.4 8.4 0 0 1 8.5 8.4Z" /></svg>`;

const LOCK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>`;

const PENCIL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>`;

const MOMENTS = [
  {
    when: "2026-11-09 21:04",
    html: `<p>把书桌收拾干净之后，坐下来写了三百字。原来我一直在等一个"可以开始"的信号，而那个信号就是收拾桌子。</p>`,
    photos: 0,
    tags: ["日常", "写作"],
    location: { region: "杭州市", place: "西湖区某公司" },
    comments: 3,
  },
  {
    when: "2026-11-06 18:40",
    html: `<p>傍晚的光从窗帘缝里漏进来，正好落在键盘上。拍了张照，什么也没写。</p>`,
    photos: 1,
    tags: ["日常", "摄影"],
    location: { region: "杭州市" },
    comments: 0,
  },
  {
    when: "2026-11-02 09:12",
    html: `<p>读到一句喜欢的话：<em>「写作不是把想法倒出来，是把想法想清楚。」</em>出处是<a href="#">这一篇</a>，顺手记下。</p>`,
    photos: 2,
    tags: ["读书"],
    location: { region: "上海市", place: "徐汇区某咖啡馆" },
    comments: 1,
  },
  {
    when: "2026-10-28 23:51",
    html: `<p>深夜调字距，调到最后发现真正舒服的那一版，是最初的那一版。</p>`,
    photos: 3,
    tags: ["排版", "字体", "深夜"],
    comments: 6,
  },
  {
    when: "2026-10-24 16:20",
    html: `<p>四张。</p>`,
    photos: 4,
    tags: ["日常"],
    location: { region: "杭州市", place: "西湖区某公司" },
    comments: 0,
    private: true,
  },
  {
    when: "2026-10-19 11:05",
    html: `<p>五张，最后一行两张。</p>`,
    photos: 5,
    tags: ["旅行"],
    location: { region: "成都市", place: "青城山" },
    comments: 2,
  },
  {
    when: "2026-10-12 08:30",
    html: `<p>九张，正好铺满 3×3。</p>`,
    photos: 9,
    tags: ["旅行", "摄影"],
    location: { region: "成都市" },
    comments: 0,
  },
];

// 位置有两种筛法：
//   文字链接 → 只筛地点（模糊，想要「各地区的万达广场」时用它）
//   定位图标 → 地区 + 地点一起筛（精确，只想要这一个地方时用它）
// 地区文字链接仍然只筛地区。
const placeHtml = (loc) => {
  if (!loc) return "";
  const q = (params) =>
    "./moments.html?" +
    Object.entries(params)
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join("&");
  const label = [loc.region, loc.place].filter(Boolean).join(" · ");
  const pin = `<a class="moment-pin" href="${q({ region: loc.region, place: loc.place })}" title="只看「${label}」" aria-label="只看「${label}」">${PIN}</a>`;
  const region = loc.region ? `<a href="${q({ region: loc.region })}">${loc.region}</a>` : "";
  const sep = loc.region && loc.place ? `<span class="moment-place-sep">·</span>` : "";
  const place = loc.place ? `<a href="${q({ place: loc.place })}">${loc.place}</a>` : "";
  return `
                  <span class="moment-place">${pin}${region}${sep}${place}</span>`;
};

// 一条瞬间的阅读顺序：日期 → 正文 → 图片 → 位置/标签/评论。
// 日期独立成行放在最上面（时间轴的节点就落在这一行），
// 底部那行三样东西全部左对齐，谁都不靠 margin-left:auto 推到远端。
const momentItem = (
  m,
  i,
) => `              <li class="moment-item" style="animation-delay: ${i * 60}ms">
                <div class="moment-head">
                  <span class="moment-when">
                    <button type="button" class="moment-time" data-moment-time aria-pressed="false">
                      <time datetime="${m.when.slice(0, 10)}">${m.when.slice(0, 10)}</time>
                    </button>
                    <a class="moment-clock" href="./post.html" title="查看这条瞬间 · ${m.when}">${m.when.slice(11)}</a>
                  </span>${
                    m.private
                      ? `
                  <span class="moment-visibility" title="这条瞬间不公开">
                    ${LOCK}
                    <span>私有</span>
                  </span>`
                      : ""
                  }
                </div>
                <div class="moment-content">${m.html}</div>${
                  m.photos
                    ? `\n                <div class="moment-media">
                  <div class="moment-photos is-${m.photos}">${Array.from(
                    { length: m.photos },
                    (_, k) =>
                      `\n                    <img src="${photo(k)}" alt="" loading="lazy" />`,
                  ).join("")}
                  </div>
                </div>`
                    : ""
                }
                <div class="moment-foot">${placeHtml(m.location)}
                  <span class="moment-tags">${m.tags
                    .map((t) => `<a href="./moments.html"># ${t}</a>`)
                    .join("")}</span>
                  <button type="button" class="moment-comment-toggle" aria-expanded="false" aria-label="展开评论" title="展开评论">
                    ${BUBBLE}
                    <span data-moment-comment-count>${m.comments ?? 0}</span>
                  </button>
                  <button type="button" class="moment-edit" data-moment-edit data-moment-name="moment-preview-${i}" aria-label="编辑这条瞬间" title="编辑这条瞬间">
                    ${PENCIL}
                  </button>
                </div>
              </li>`;

const moments = page(
  "瞬间 - 纸间",
  "瞬间",
  `          <header class="page-heading">
            <p class="eyebrow">Moments</p>
            <h1><a href="./moments-compose.html">瞬间</a></h1>
            <p class="page-count">共 ${MOMENTS.length} 条</p>
            <p class="moment-published-note" data-moment-published-note hidden></p>
          </header>

          <section class="page-content" aria-label="瞬间列表">
            <ol class="moment-list">
${MOMENTS.map((m, i) => momentItem(m, i)).join("\n")}
            </ol>

            <nav class="pagination" aria-label="分页">
              <span class="pagination-link is-disabled">上一页</span>
              <span class="pagination-status">1 / 1</span>
              <span class="pagination-link is-disabled">下一页</span>
            </nav>

            <p class="moment-scope-note">
              <span>作者只展示最近 20 条瞬间</span>
              <span class="moment-scope-tail">· 更早的瞬间不再对外展示</span>
            </p>
          </section>`,
);

// ---------- 瞬间详情 ----------
// 页脚和列表页同一套结构（位置 · 标签 · 编辑），只是编辑入口常亮：
// 详情页没有「点日期展开」那一层，读者到这里就是要看这一条。
const detail = MOMENTS[0];
const momentDetail = page(
  "瞬间 - 纸间",
  "瞬间",
  `          <article class="moment-detail">
            <a class="back-link" href="./moments.html">← 返回瞬间</a>
            <p class="moment-published-note" data-moment-published-note hidden></p>

            <div class="moment-meta">
              <span class="moment-time">
                <time datetime="${detail.when.slice(0, 10)}">${detail.when}</time>
              </span>
            </div>

            <div class="moment-content">${detail.html}</div>
            <div class="moment-foot">${placeHtml(detail.location)}
              <span class="moment-tags">${detail.tags
                .map((t) => `<a href="./moments.html"># ${t}</a>`)
                .join("")}</span>
              <a class="moment-edit" href="./moments.html" data-moment-edit data-moment-name="moment-preview-0" aria-label="编辑这条瞬间" title="编辑这条瞬间">
                ${PENCIL}
              </a>
            </div>
          </article>`,
);

// ---------- 瞬间发布页（点「瞬间」二字弹出的全屏覆盖层） ----------
// 线上靠点击给 <html> 挂 is-compose-open；静态页没有点击入口，
// 写 data-compose="1" 让 main.ts 在初始化时直接打开（仅预览用）
const shot = (ch, hue) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" fill="#${hue}"/><text x="60" y="76" font-family="serif" font-size="44" fill="#4a4232" text-anchor="middle">${ch}</text></svg>`,
  )}`;

const composePage = page(
  "发表瞬间 - 纸间",
  "瞬间",
  `          <section class="compose-page">
            <form class="compose" data-compose-form novalidate>
              <header class="compose-head">
                <a class="compose-cancel" href="./moments.html">取消</a>
                <button class="compose-submit" type="submit" data-compose-submit>发表</button>
              </header>

              <div class="compose-main">
                <div class="compose-field compose-field--text">
                  <div class="compose-editor" data-compose-editor data-placeholder="此刻……"></div>
                </div>

                <div class="compose-field compose-field--media" data-compose-media>
                  <ul class="compose-grid" data-compose-grid></ul>
                  <input type="file" accept="image/*" multiple data-compose-file hidden />
                  <button type="button" class="compose-add" data-compose-add title="添加图片" aria-label="添加图片" aria-haspopup="menu" aria-expanded="false">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </button>
                  <div class="compose-source" data-compose-source role="menu" hidden>
                    <button type="button" role="menuitem" data-compose-source-local>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 15V4M8 8l4-4 4 4" />
                        <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
                      </svg>
                      上传
                    </button>
                    <button type="button" role="menuitem" data-compose-source-library>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="8" width="13" height="13" rx="2" />
                        <path d="M7 4h11a2 2 0 0 1 2 2v11" />
                      </svg>
                      附件库
                    </button>
                    <button type="button" role="menuitem" data-compose-source-link>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
                        <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
                      </svg>
                      外链
                    </button>
                  </div>
                </div>

                <div class="compose-field" data-compose-link hidden>
                  <div class="compose-link">
                    <input class="compose-input" type="url" inputmode="url" autocomplete="off" placeholder="https://… 图片地址" aria-label="图片外链" data-compose-link-input />
                    <button type="button" class="compose-link-add" data-compose-link-add>加入</button>
                    <button type="button" data-compose-link-cancel>取消</button>
                  </div>
                </div>

                <div class="compose-field compose-field--block compose-field--tags">
                  <div class="compose-row compose-row--static">
                    <svg class="compose-row-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8Z" />
                      <circle cx="7" cy="7" r="1.2" />
                    </svg>
                    <div class="compose-tags" data-compose-tags>
                      <div class="compose-taglist" data-compose-taglist></div>
                      <span class="compose-tag-empty" data-compose-tag-empty>正文里的标签会自动出现在这里，也可以手动添加</span>
                      <input class="compose-tag-input" type="text" autocomplete="off" aria-label="添加标签" data-compose-tag-input />
                    </div>
                  </div>
                  <div class="compose-suggest" data-compose-tag-suggest hidden></div>
                </div>

                <div class="compose-field compose-field--block">
                  <button type="button" class="compose-row" data-compose-location-toggle aria-expanded="false">
                    <svg class="compose-row-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span class="compose-row-label" data-compose-location-label>所在位置</span>
                    <svg class="compose-row-chevron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </button>

                  <div class="compose-location" data-compose-location hidden>
                    <div class="compose-location-field">
                      <input class="compose-input" type="text" autocomplete="off" placeholder="地区，如 杭州市" aria-label="地区" data-compose-region />
                      <div class="compose-suggest" data-compose-region-suggest hidden></div>
                    </div>
                    <div class="compose-location-field">
                      <input class="compose-input" type="text" autocomplete="off" placeholder="地点，如 西湖区某公司" aria-label="地点" data-compose-place />
                      <div class="compose-suggest" data-compose-place-suggest hidden></div>
                    </div>
                  </div>
                </div>

                <div class="compose-field compose-field--block">
                  <div class="compose-row compose-row--static">
                    <svg class="compose-row-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <rect x="4" y="10" width="16" height="10" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                    <span class="compose-row-label">位置可见</span>
                    <div class="compose-seg" role="group" aria-label="位置是否公开" data-compose-location-visible>
                      <button type="button" class="is-active" data-value="false" aria-pressed="true">私密</button>
                      <button type="button" data-value="true" aria-pressed="false">公开</button>
                    </div>
                  </div>
                  <div class="compose-row compose-row--static">
                    <svg class="compose-row-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <span class="compose-row-label">这条瞬间</span>
                    <div class="compose-seg" role="group" aria-label="瞬间可见性" data-compose-visible>
                      <button type="button" class="is-active" data-value="PRIVATE" aria-pressed="true">私密</button>
                      <button type="button" data-value="PUBLIC" aria-pressed="false">公开</button>
                    </div>
                  </div>
                </div>

                <div class="compose-field compose-field--block">
                  <label class="compose-row">
                    <svg class="compose-row-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                    <span class="compose-row-label">发布时间</span>
                    <input class="compose-datetime" type="datetime-local" aria-label="发布时间" data-compose-time />
                  </label>
                </div>
              </div>

              <p class="compose-status" data-compose-status role="status" aria-live="polite"></p>

              <!-- 预览里刻意让删除一直亮着：静态页没有「编辑态」，
                   想看它的样子只能让它常驻（线上由 main.ts 按 editingName 切换） -->
              <div class="compose-danger" data-compose-danger>
                <button type="button" class="compose-delete" data-compose-delete>删除这条瞬间</button>
              </div>
            </form>

            <div class="compose-library" data-compose-library hidden>
              <div class="compose-library-mask" data-compose-library-mask></div>
              <div class="compose-library-card" role="dialog" aria-modal="true" aria-label="从附件库选择图片">
                <header class="compose-library-head">
                  <span class="compose-library-title">附件库</span>
                  <button type="button" class="compose-library-close" data-compose-library-close aria-label="关闭">×</button>
                </header>
                <div class="compose-library-body" data-compose-library-body></div>
                <footer class="compose-library-foot">
                  <span class="compose-library-count" data-compose-library-count></span>
                  <nav class="compose-library-pager" data-compose-library-pager hidden>
                    <button type="button" data-compose-library-prev>上一页</button>
                    <span data-compose-library-page></span>
                    <button type="button" data-compose-library-next>下一页</button>
                  </nav>
                  <button type="button" class="compose-library-confirm" data-compose-library-confirm disabled>确定</button>
                </footer>
              </div>
            </div>
          </section>`,
);

// ---------- 友链（数据来自「链接」插件，按分组分段） ----------
const logo = (ch, hue) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#${hue}"/><text x="32" y="44" font-family="serif" font-size="30" fill="#4a4232" text-anchor="middle">${ch}</text></svg>`,
  )}`;

const LINK_GROUPS = [
  {
    name: "常读",
    links: [
      { name: "少数派", desc: "高效工作，品质生活。", ch: "少", hue: "e6dcc0" },
      { name: "阮一峰的网络日志", desc: "每周分享科技动态与开发工具。", ch: "阮", hue: "dfd3b4" },
      { name: "潮汐", desc: "专注、冥想与白噪音。", ch: "潮", hue: "d8cba6" },
    ],
  },
  {
    name: "同行",
    links: [
      { name: "纸飞机的记事本", desc: "写字、拍照、偶尔做饭。", ch: "纸", hue: "e2d7bb" },
      { name: "南方以南", desc: "一个关于城市与散步的博客。", ch: "南", hue: "cdc0a0" },
      { name: "未命名", desc: "", ch: "未", hue: "d5c9ab" },
    ],
  },
];

const linkCard = (l, i) => `                <a
                  class="friend-link"
                  href="#"
                  rel="noopener noreferrer"
                  target="_blank"
                  style="animation-delay: ${i * 60}ms"
                >
                  <div class="friend-link-header">
                    <span class="friend-link-identity">
                      <img class="friend-link-logo" src="${logo(l.ch, l.hue)}" alt="" loading="lazy" />
                      <span class="friend-link-name">${l.name}</span>
                    </span>
                    <svg
                      class="friend-link-arrow"
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M7 17 17 7" />
                      <path d="M7 7h10v10" />
                    </svg>
                  </div>${l.desc ? `\n                  <p>${l.desc}</p>` : ""}
                </a>`;

const links = page(
  "友链 - 纸间",
  "友链",
  `          <header class="page-heading">
            <p class="eyebrow">Links</p>
            <h1>友链</h1>
            <p>共 ${LINK_GROUPS.length} 个分组</p>
          </header>

          <section class="page-content" aria-label="友情链接">
            <nav class="filter-bar" aria-label="分组筛选">
              <a class="filter-chip is-active" href="./links.html" aria-current="true">
                <span class="filter-chip-name">全部</span>
              </a>
${LINK_GROUPS.map(
  (g) => `              <a class="filter-chip" href="./links.html">
                <span class="filter-chip-name">${g.name}</span>
              </a>`,
).join("\n")}
            </nav>
${LINK_GROUPS.map(
  (g) => `
            <section class="link-group">
              <h2 class="group-title">${g.name}</h2>
              <div class="links-grid">
${g.links.map((l, i) => linkCard(l, i)).join("\n")}
              </div>
            </section>`,
).join("")}
          </section>`,
);

writeFileSync(join(previewDir, "categories.html"), categories);
writeFileSync(join(previewDir, "tags.html"), tags);
writeFileSync(join(previewDir, "moments.html"), moments);
writeFileSync(join(previewDir, "moment.html"), momentDetail);
writeFileSync(
  join(previewDir, "moments-compose.html"),
  composePage.replace("<html ", '<html data-compose="1" '),
);

// 附件库弹层的静态预览：直接复用发布页，把弹层打开、塞几张示例图进去。
// 线上这些格子由 main.ts 按接口数据生成，这里只是为了看版式。
const SHOTS = [
  ["雨", "dfd3b4"],
  ["窗", "d8cba6"],
  ["书", "e6dcc0"],
  ["路", "cfc6ab"],
  ["茶", "ded2b6"],
  ["灯", "cbbfa2"],
  ["云", "e2d8bd"],
  ["桌", "d4c9ad"],
  ["山", "c9be9f"],
];

const shotGrid = `                  <ul class="compose-library-grid">
${SHOTS.map(
  ([ch, hue], i) => `                    <li>
                      <button type="button" class="compose-library-item${i === 0 || i === 3 ? " is-picked" : ""}${i === 5 ? " is-taken" : ""}">
                        <img src="${shot(ch, hue)}" alt="" />
                      </button>
                    </li>`,
).join("\n")}
                  </ul>`;

const libraryPage = composePage
  .replace("data-compose-library hidden", "data-compose-library")
  .replace(
    '<div class="compose-library-body" data-compose-library-body></div>',
    `<div class="compose-library-body" data-compose-library-body>${shotGrid}</div>`,
  )
  .replace(
    '<span class="compose-library-count" data-compose-library-count></span>',
    '<span class="compose-library-count" data-compose-library-count>已选 2 张 · 还能放 7 张</span>',
  )
  .replace(
    '<nav class="compose-library-pager" data-compose-library-pager hidden>',
    '<nav class="compose-library-pager" data-compose-library-pager>',
  )
  .replace(
    "<span data-compose-library-page></span>",
    "<span data-compose-library-page>第 1/7 页</span>",
  )
  .replace("data-compose-library-confirm disabled", "data-compose-library-confirm");

writeFileSync(
  join(previewDir, "moments-library.html"),
  libraryPage.replace("<html ", '<html data-compose="1" '),
);
writeFileSync(join(previewDir, "links.html"), links);

// 统一更新已有预览页的导航
const ACTIVE = {
  "index.html": "博文",
  "archives.html": "归档",
  "post.html": null,
  "font-test.html": null,
};

for (const [file, active] of Object.entries(ACTIVE)) {
  const p = join(previewDir, file);
  let s;
  try {
    s = readFileSync(p, "utf8");
  } catch {
    continue;
  }
  if (!/<nav class="primary-nav"[\s\S]*?<\/nav>/.test(s)) continue;
  writeFileSync(p, s.replace(/<nav class="primary-nav"[\s\S]*?<\/nav>/, navHtml(active)));
}

console.log("预览已生成：categories.html / tags.html / moments.html / moment.html / links.html");
console.log("发布页：moments-compose.html / moments-library.html");
console.log("导航已统一为：" + NAV.map(([l]) => l).join(" · "));
