import MarkdownIt from "markdown-it";

/**
 * 正文的两套表示，边界只有这一处：
 *
 *   raw  = Markdown   编辑器读写的就是它
 *   html = 渲染结果   站上显示的是它，发布时由 raw 现算
 *
 * 所以这个模块只做「raw → html」，完全不碰编辑。同一个 raw 永远渲染出同一个
 * html，标签改了重发一次就对了——不存在「删了标签正文里还留着」这种增量修改
 * 留下的残渣。
 */

/** 标签链接的地址，和主题里其它地方保持一致 */
const tagHref = (name: string) => `/moments?tag=${encodeURIComponent(name)}`;

const md = new MarkdownIt({
  // 正文里写 <script> 一律当文本，markdown 的 HTML 块也一并关掉
  html: false,
  // 裸链接自动变链接会和「标签匹配」抢文本，关掉更可预测
  linkify: false,
  // 编辑器用空行分段（Enter 就是新段落），不需要把单个换行当 <br>
  breaks: false,
});

/* 外链新窗口打开，和站内其它链接保持一致 */
md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
  const href = String(tokens[idx].attrGet("href") ?? "");
  if (/^https?:\/\//i.test(href)) {
    tokens[idx].attrSet("target", "_blank");
    tokens[idx].attrSet("rel", "noopener noreferrer");
  }
  return self.renderToken(tokens, idx, options);
};

const CJK = /[\u4e00-\u9fa5]/;
const WORD = /[A-Za-z0-9]/;

/**
 * 从 from 开始扫一遍，strict 要求前后都是标点、空白或首尾。
 * 中文没有词边界，只能折中：标签首尾是汉字就不卡边界，是拉丁字母就必须前后
 * 都不是字母数字，否则 Go 会命中 Google 里的 Go。
 */
const scan = (text: string, tag: string, from: number, strict: boolean) => {
  const headCjk = CJK.test(tag.charAt(0));
  const tailCjk = CJK.test(tag.charAt(tag.length - 1));
  const bare = (char: string) => !char || (!WORD.test(char) && !CJK.test(char));
  let cursor = from;
  while (cursor <= text.length) {
    const index = text.indexOf(tag, cursor);
    if (index < 0) return -1;
    const before = text.charAt(index - 1);
    const after = text.charAt(index + tag.length);
    const ok = strict
      ? bare(before) && bare(after)
      : (headCjk || !WORD.test(before)) && (tailCjk || !WORD.test(after));
    if (ok) return index;
    cursor = index + 1;
  }
  return -1;
};

/**
 * 找标签在纯文本里的首次出现。
 *
 * 单字标签走 strict 优先：中文单字没法判断词边界（「梦」和「梦想」里的「梦」
 * 长得一样），先找单独成词的那次，找不到再退回宽松匹配——放开单字，但不至于
 * 每次都挑中词内那个。
 */
export const findTagHit = (text: string, tag: string, from = 0) => {
  if (!tag) return -1;
  const strict = tag.length === 1;
  const hit = strict ? scan(text, tag, from, true) : -1;
  return hit >= 0 ? hit : scan(text, tag, from, false);
};

/** 去空、去重，长的排前面：这样「杭州西湖」不会被「杭州」先咬掉一口 */
const prepare = (tags: string[]) =>
  tags
    .map((tag) => tag.trim())
    .filter((tag, index, list) => tag.length > 0 && list.indexOf(tag) === index)
    .sort((a, b) => b.length - a.length);

/** HTML → 纯文本。块级元素之间补换行，否则两段的末尾和开头会粘成一个词 */
const toPlainText = (html: string) => {
  const template = document.createElement("template");
  template.innerHTML = html.replace(/<\/(p|h[1-6]|li|blockquote|pre|div)>/gi, "\n");
  return template.content.textContent ?? "";
};

/**
 * 正文里出现了哪些已有标签，按首次出现的顺序返回。
 * 标签栏的「匹配到」那组就是它，和发布时真正接链接的是同一套判定。
 */
export const matchedTags = (markdown: string, all: string[]) => {
  if (!markdown || !all.length) return [];
  const text = toPlainText(md.render(markdown));
  const claimed: boolean[] = new Array(text.length).fill(false);
  const hits: { name: string; index: number }[] = [];

  prepare(all).forEach((name) => {
    let from = 0;
    while (from <= text.length) {
      const index = findTagHit(text, name, from);
      if (index < 0) return;
      let free = true;
      for (let i = index; i < index + name.length; i += 1) {
        if (claimed[i]) {
          free = false;
          break;
        }
      }
      if (free) {
        for (let i = index; i < index + name.length; i += 1) claimed[i] = true;
        hits.push({ name, index });
        return;
      }
      from = index + 1;
    }
  });

  return hits.sort((a, b) => a.index - b.index).map((hit) => hit.name);
};

/** 这些标签不碰：代码里出现「梦」不该变成链接，已有的链接也不该被套娃 */
const SKIP = new Set(["CODE", "PRE", "A"]);

const collectTextNodes = (root: DocumentFragment) => {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    if (!text.data.trim()) continue;
    let blocked = false;
    for (let el = text.parentElement; el; el = el.parentElement) {
      if (SKIP.has(el.tagName)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) nodes.push(text);
  }
  return nodes;
};

/**
 * 给标签在 HTML 文本节点里接上链接。
 *
 * 必须在渲染后的 HTML 上做，不能在 Markdown 源码里做替换：源码里 `` `梦` ``
 * 和 [梦](url) 里的「梦」长得一模一样，纯文本替换会连代码和链接一起改坏。
 * 改文本节点就天然绕开了代码块、已有链接和所有属性。
 */
const injectTagLinks = (root: DocumentFragment, tags: string[]) => {
  const nodes = collectTextNodes(root);
  const done = new Set<string>();

  prepare(tags).forEach((name) => {
    if (done.has(name)) return;
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      const index = findTagHit(node.data, name);
      if (index < 0) continue;

      const anchor = document.createElement("a");
      anchor.href = tagHref(name);
      anchor.dataset.tag = name;
      anchor.textContent = name;

      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + name.length);
      range.deleteContents();
      range.insertNode(anchor);

      // 插入后原文本节点被拆成前后两段，后半段要接着参与后面标签的匹配
      const rest = anchor.nextSibling;
      if (rest?.nodeType === Node.TEXT_NODE) nodes.splice(i + 1, 0, rest as Text);
      done.add(name);
      return;
    }
  });
};

/** 发布时用：Markdown 渲染成 HTML，再把标签接上 */
export const renderMomentHtml = (markdown: string, tags: string[]) => {
  const html = md.render(markdown ?? "");
  if (!tags.length) return html;
  const template = document.createElement("template");
  template.innerHTML = html;
  injectTagLinks(template.content, tags);
  return template.innerHTML;
};
