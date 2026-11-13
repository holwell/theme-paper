// 内置中文衬线字体：京华老宋体 v2.002（TerryWang，免费商用）
// 由 cn-font-split 全量切成 640 个 woff2 分片，每条 @font-face 带 unicode-range，
// 浏览器只下载当前页面命中的分片（首页通常 50 余片）。
// 重新生成：pnpm fonts:build assets/fonts/KingHwa_OldSong.ttf
import "../fonts/kinghwa/result.css";
import "../css/main.css";

/**
 * 主题交互脚本
 * 1. 依据当前路径高亮主导航
 * 2. 文章页点日期展开/收起分类与阅读数
 * 3. 为站外链接补充安全属性
 */

const normalize = (path: string) => path.replace(/\/+$/, "") || "/";

const currentPath = normalize(window.location.pathname);

/**
 * 文章详情页的地址是 /archives/{slug}，和「归档」菜单的 /archives 共享前缀。
 * 按前缀匹配的话，读一篇文章就会把「归档」点亮——这是错的，文章页不属于归档页。
 * 所以这类页面在模板里标了 data-page="post"，此时只做精确匹配。
 */
const exactMatchOnly = document.querySelector("[data-page='post']") !== null;

document.querySelectorAll<HTMLAnchorElement>(".primary-nav a").forEach((link) => {
  const href = link.getAttribute("href");
  if (!href) return;

  let target: URL;
  try {
    target = new URL(href, window.location.origin);
  } catch {
    return;
  }

  if (target.origin !== window.location.origin) return;

  const path = normalize(target.pathname);
  const isActive =
    path === "/"
      ? currentPath === "/"
      : currentPath === path || (!exactMatchOnly && currentPath.startsWith(`${path}/`));

  if (isActive) {
    link.classList.add("is-active");
    link.setAttribute("aria-current", "page");
  }
});

/**
 * 文章页：点日期展开/收起分类与阅读数。
 * 折叠状态由 hidden 属性表达（模板里默认 hidden），不靠 CSS 类，
 * 这样即使脚本没加载，用户看到的也只是「没有这两项」，而不是一条空白。
 */
document.querySelectorAll<HTMLButtonElement>(".article-meta-toggle").forEach((button) => {
  const id = button.getAttribute("aria-controls");
  const panel = id ? document.getElementById(id) : null;
  if (!panel) return;

  button.addEventListener("click", () => {
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    button.setAttribute("aria-expanded", String(willOpen));
    button.title = willOpen ? "隐藏分类与阅读数" : "显示分类与阅读数";
  });
});

/**
 * 瞬间页：点日期把整页所有瞬间的时分一起显示 / 收起。
 * 状态挂在 <html> 上而不是每个按钮上——这是整页开关，不是单条开关，
 * 而且时分的显隐由 CSS 按这个类统一控制，JS 只负责翻状态。
 * 时分本身是独立的链接（进详情页），与日期是兄弟节点，点它不会冒泡到日期。
 */
/* 评论数只在第一次展开时才去问。
   气泡默认不可见（CSS 靠 is-showing-moment-clock 控制），
   为一个看不见的东西在首屏打 N 个请求不值当。 */
let commentCountsRequested = false;
function ensureCommentCounts() {
  if (commentCountsRequested) return;
  commentCountsRequested = true;
  // fillCommentCounts 定义在后面（const），但这里只会在点击之后被调用
  void fillCommentCounts();
}

const momentTimeButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-moment-time]"),
);

if (momentTimeButtons.length) {
  const root = document.documentElement;
  momentTimeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const showing = !root.classList.contains("is-showing-moment-clock");
      root.classList.toggle("is-showing-moment-clock", showing);
      momentTimeButtons.forEach((item) => item.setAttribute("aria-pressed", String(showing)));
      if (showing) ensureCommentCounts();
    });
  });
}

document.querySelectorAll<HTMLAnchorElement>(".site-footer a[target='_blank']").forEach((link) => {
  link.setAttribute("rel", "noopener noreferrer");
});

/* ------------------------------------------------------------------
 * 瞬间：评论气泡
 *
 * 列表页不预渲染 N 个评论区——那样首屏要等 N 次组件初始化。
 * 气泡只带数量，点开时才 import 一次评论组件并 init 到这一条。
 * 评论主体是 moment.halo.run / Moment（插件实现了 CommentSubject），
 * group 写错的话评论发得出去但列表拉不回来。
 * ------------------------------------------------------------------ */

type CommentWidget = {
  init: (selector: string, options: { group: string; kind: string; name: string }) => void;
};

let commentWidgetPromise: Promise<CommentWidget> | null = null;

const loadCommentWidget = () => {
  const url = "/plugins/PluginCommentWidget/assets/static/comment-widget.js";
  commentWidgetPromise ??= import(/* @vite-ignore */ url) as Promise<CommentWidget>;
  return commentWidgetPromise;
};

document.querySelectorAll<HTMLButtonElement>("[data-moment-comments-toggle]").forEach((button) => {
  button.addEventListener("click", async () => {
    const item = button.closest(".moment-item");
    const panel = item?.querySelector<HTMLElement>("[data-moment-comments]");
    if (!panel) return;

    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    button.setAttribute("aria-expanded", String(willOpen));
    button.title = willOpen ? "收起评论" : "展开评论";

    if (!willOpen || panel.dataset.mounted === "1") return;
    panel.dataset.mounted = "1";

    try {
      const widget = await loadCommentWidget();
      widget.init(`#${panel.id}`, {
        group: "moment.halo.run",
        kind: "Moment",
        name: button.dataset.commentName ?? "",
      });
    } catch {
      panel.textContent = "评论组件没加载出来，刷新试试。";
      panel.dataset.mounted = "";
    }
  });
});

/* 评论数量：模板里拿不到。主题模型给的是原始 Moment，没有 stats 字段
   （stats 只挂在 API 层的 ListedMoment / MomentVo 上），模板里写
   ${moment.stats...} 会抛「Property 'stats' cannot be found」，整页渲染中断。
   所以改成页面加载后按条问一次评论公开 API —— 只要 total，size=1 就够。
   失败就安静地不显示数字，气泡本身仍然能点开。 */
const COMMENT_COUNT_API = "/apis/api.halo.run/v1alpha1/comments";

const fillCommentCounts = async () => {
  const buttons = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-moment-comments-toggle]"),
  ).filter((button) => button.dataset.commentName);
  if (buttons.length === 0) return;

  let cursor = 0;
  const worker = async () => {
    while (cursor < buttons.length) {
      const button = buttons[cursor++];
      const countEl = button.querySelector<HTMLElement>("[data-moment-comment-count]");
      if (!countEl) continue;
      try {
        const query = new URLSearchParams({
          group: "moment.halo.run",
          kind: "Moment",
          name: button.dataset.commentName ?? "",
          page: "1",
          size: "1",
        });
        const response = await fetch(`${COMMENT_COUNT_API}?${query}`, {
          credentials: "same-origin",
        });
        if (!response.ok) continue;
        const data = await response.json();
        const total = Number(data?.total);
        if (!Number.isFinite(total) || total <= 0) continue;
        countEl.textContent = String(total);
        countEl.hidden = false;
        button.setAttribute("aria-label", `展开评论，共 ${total} 条`);
      } catch {
        /* 数不出来就不显示数字，不影响展开 */
      }
    }
  };

  // 3 个并发：一页 10 条时既不排队等太久，也不会一口气打满
  await Promise.all(Array.from({ length: Math.min(3, buttons.length) }, () => worker()));
};

/* 触发点在日期开关上（见文件开头的 ensureCommentCounts），
   页面加载时不再预取——气泡本来就不显示。 */

/* 发布完成后跳回列表，用 sessionStorage 带一句话：
   私有瞬间不进公开列表，刷新后页面上看不出任何变化，容易被当成发布失败 */
const publishedNote = document.querySelector<HTMLElement>("[data-moment-published-note]");
if (publishedNote) {
  const message = sessionStorage.getItem("paper:moment-published");
  if (message) {
    publishedNote.textContent = message;
    publishedNote.hidden = false;
    sessionStorage.removeItem("paper:moment-published");
  }
}

/* ------------------------------------------------------------------
 * 瞬间：发布页
 *
 * 入口是列表页的「瞬间」二字，点一下就把全屏覆盖层打开，不跳转。
 * 覆盖层那块挂 sec:authorize，未登录时整个不渲染，点标题就是普通链接。
 *
 * 接口走「个人中心」的 UC 系列，不是控制台接口：
 *   POST /apis/uc.api.moment.halo.run/v1alpha1/moments
 *   GET  /apis/uc.api.moment.halo.run/v1alpha1/tags?name=
 *   POST /apis/uc.api.storage.halo.run/v1alpha1/attachments/-/upload
 * UC 只要求「已登录」，owner / approved 由服务端写。
 * /apis/** 不在 CSRF 保护范围内，所以不用带令牌。
 * ------------------------------------------------------------------ */

const MOMENT_API = "/apis/uc.api.moment.halo.run/v1alpha1/moments";
const MOMENT_TAGS_API = "/apis/uc.api.moment.halo.run/v1alpha1/tags";
const UPLOAD_API = "/apis/uc.api.storage.halo.run/v1alpha1/attachments/-/upload";
const ATTACHMENT_API = "/apis/uc.api.storage.halo.run/v1alpha1/attachments";

/** 九宫格上限：一条瞬间最多 9 张图，附件库也按这个数卡 */
const MAX_MEDIA = 9;

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string,
  );

/* 标签链接的文本不带井号：正文里「# 日常」读起来像标记，
   而这里的链接已经在上下文里了，井号只会把句子切碎。
   结构化标签照样写进 spec.tags，筛选不受影响。 */
const tagHref = (name: string) => `/moments?tag=${encodeURIComponent(name)}`;

const makeTagAnchor = (name: string) => {
  const anchor = document.createElement("a");
  anchor.href = tagHref(name);
  anchor.dataset.tag = name;
  anchor.textContent = name;
  anchor.setAttribute("contenteditable", "false");
  return anchor;
};

/** 从 /moments?tag=xxx 里把标签名读回来（编辑旧瞬间时，正文里的链接没有 data-tag） */
const tagNameFromHref = (href: string) => {
  try {
    const url = new URL(href, window.location.origin);
    return url.pathname === "/moments" ? (url.searchParams.get("tag") ?? "") : "";
  } catch {
    return "";
  }
};

/* ------------------------------------------------------------------
   正文里的两种行内元素，都是 contenteditable=false 的原子：
   标签  手工输入 #名字 + 空格，空格是语法终止符，会被吃掉
   链接  手工输入 [文字](https://…)，右括号自己收口，后面的空格属于正文

   点击其中任意一个都会还原成源码，改完再变回去。
   ------------------------------------------------------------------ */

/** 普通链接：新窗口打开。rel 不能省，否则新页面能用 window.opener 反向操作本页 */
const makeLinkAnchor = (text: string, href: string) => {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.textContent = text || href;
  anchor.dataset.link = "1";
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.setAttribute("contenteditable", "false");
  return anchor;
};

const isExternalHref = (href: string) => /^https?:\/\//i.test(href);

/* 标签终止符被吃掉之后垫的零宽字符。光标需要一个文本节点才能稳定停留，
   否则部分浏览器会把接着打的字塞进标签里（换行那里也用了同一招）。

   用 U+2060 WORD JOINER 而不是更常见的 U+200B：U+200B 在 Unicode 换行算法里
   是个「断行机会」，Chrome 会为它切出一个独立排版单元，光标紧挨在它前面时
   会被算到前一个字的中点——实测偏 8.17px，正好半个汉字。U+2060 的作用正好
   相反（不许断行），同一个位置量出来是准的。 */
const CARET_PAD = "\u2060";

/* 老草稿里存的是 U+200B，读回来要一并当占位符处理 */
const PAD_CHARS = /[\u200b\u2060]/g;

/* 标签：结尾的空格不在正则里，交给调用方先剥掉 */
const TAG_SYNTAX = /#([^\s#]+)$/;
/* 链接：右括号收口，方括号里不能有 ] 或换行，地址必须是 http(s) */
const LINK_SYNTAX = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/;
/* 模板留下的 ) 还停在光标后面时，括号里还没有右括号 */
const LINK_OPEN = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]*)$/;

/**
 * # 前面粘着字母数字或另一个 #，说明它是 URL 的 fragment 或已经打过井号，
 * 不认成标签。反过来，句号、逗号、引号、汉字后面都该认——
 * 中文里「。 #日常」的井号前面常常是标点，用白名单会漏掉一大半。
 */
const gluedToWord = (before: string) =>
  before !== "" && (/[A-Za-z0-9]/.test(before) || before === "#");

const describeFailure = async (response: Response) => {
  if (response.status === 401) {
    return "需要登录后才能发布，请先在后台登录。";
  }
  if (response.status === 403) {
    return "当前账号没有发布瞬间的权限。";
  }
  try {
    const body = await response.json();
    return body?.detail || body?.title || `请求失败（${response.status}）`;
  } catch {
    return `请求失败（${response.status}）`;
  }
};

/**
 * 附件上传是异步的：接口返回的 Attachment 里 status.permalink 可能还是空的，
 * 要等 reconciler 算出来。先看返回值，没有就按名字轮询「我的附件」列表。
 */
const waitForPermalink = async (name: string, tries = 12): Promise<string | null> => {
  const query = `?page=1&size=1&fieldSelector=${encodeURIComponent(`metadata.name=${name}`)}`;
  for (let i = 0; i < tries; i++) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    try {
      const response = await fetch(`${ATTACHMENT_API}${query}`, { credentials: "same-origin" });
      if (!response.ok) continue;
      const data = await response.json();
      const permalink = data?.items?.[0]?.status?.permalink;
      if (permalink) return permalink;
    } catch {
      /* 单次失败不算数，继续重试 */
    }
  }
  return null;
};

const uploadImage = async (file: File): Promise<string> => {
  const body = new FormData();
  body.append("file", file);

  const response = await fetch(UPLOAD_API, { method: "POST", body, credentials: "same-origin" });
  if (!response.ok) throw new Error(await describeFailure(response));

  const attachment = await response.json();
  const direct = attachment?.status?.permalink;
  if (direct) return direct;

  const name = attachment?.metadata?.name;
  const polled = name ? await waitForPermalink(name) : null;
  if (polled) return polled;

  throw new Error("图片传上去了，但一时拿不到访问地址，请稍后再试。");
};

/* ---------- 草稿：文字与图片都存在 IndexedDB ----------
   图片是 File，localStorage 只能存字符串，转 base64 很快超 5MB；
   IndexedDB 能直接存 Blob，所以文字和图片一起放这里。 */

interface ComposeDraft {
  html: string;
  tags: string[];
  region: string;
  place: string;
  locationVisible: boolean;
  visible: string;
  releaseTime: string;
  /* slot 是它在九宫格里的位置。两类图片分开存，靠 slot 拼回原来的顺序 */
  files: { name: string; type: string; blob: Blob; slot?: number }[];
  /* 附件库和外链来的图只有地址，没有 blob，单独存一份 */
  links?: { url: string; originType: string; slot?: number }[];
}

const DRAFT_DB = "paper-moments";
const DRAFT_STORE = "drafts";
const DRAFT_KEY = "compose";

const openDraftDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DRAFT_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DRAFT_STORE)) db.createObjectStore(DRAFT_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const draftStore = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest,
): Promise<T> => {
  const db = await openDraftDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(DRAFT_STORE, mode);
    const request = run(tx.objectStore(DRAFT_STORE));
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
    tx.onabort = () => db.close();
  });
};

const readDraft = () =>
  draftStore<ComposeDraft | undefined>("readonly", (store) => store.get(DRAFT_KEY));
const writeDraft = (draft: ComposeDraft) =>
  draftStore<IDBValidKey>("readwrite", (store) => store.put(draft, DRAFT_KEY));
const dropDraft = () => draftStore<undefined>("readwrite", (store) => store.delete(DRAFT_KEY));

const composePage = document.querySelector<HTMLElement>(".compose-page");

/* 发布页的开关就是一次点击：给 <html> 加/去 is-compose-open，CSS 负责显示。
   不读 URL、不读模板变量、不刷新页面——它本来就是一个全屏悬浮层
   （position: fixed; inset: 0），列表一直在下面，没有任何互斥逻辑。 */
if (composePage) {
  /* 关闭覆盖层时要顺手收掉的浮层（来源菜单、外链行、附件库）。
     真正的实现要等下面那些元素拿到手才写得出来，所以先留钩子。 */
  let closeOverlays: () => void = () => {};

  const setComposeOpen = (open: boolean) => {
    document.documentElement.classList.toggle("is-compose-open", open);
    if (open) {
      composePage.scrollTop = 0;
      ensureLocations();
    } else closeOverlays();
  };

  /* 打开覆盖层之前要做的收尾（从编辑态退回新建态）。
     真正的实现要等下面那些表单元素都拿到手才写得出来，所以留个钩子。 */
  let beforeOpenCompose: () => void = () => {};

  /* 位置补全的数据（「我的瞬间」里出现过的地区 / 地点）只在第一次打开
     覆盖层时才去拉。详情页也挂着这层覆盖层，但多数时候读者只是来看一条
     瞬间的，不该为它多打一个请求。 */
  let ensureLocations: () => void = () => {};

  document.querySelectorAll<HTMLAnchorElement>("[data-compose-open]").forEach((link) => {
    // href 指向 /moments，只给「没登录 / JS 没跑起来」兜底
    link.addEventListener("click", (event) => {
      event.preventDefault();
      beforeOpenCompose();
      setComposeOpen(true);
    });
  });

  document.querySelectorAll<HTMLAnchorElement>("[data-compose-close]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      setComposeOpen(false);
    });
  });

  /* Esc 是三级返回：先关附件库，再关来源菜单/外链行，最后才关整个覆盖层。
     具体判断交给 escapeGuard，它同样要等元素拿到手才能填。 */
  let escapeGuard: () => boolean = () => false;

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (escapeGuard()) return;
    setComposeOpen(false);
  });

  // 静态预览页（preview/moments-compose.html）没有点击入口，用它代替
  if (document.documentElement.dataset.compose === "1") setComposeOpen(true);

  const form = composePage.querySelector<HTMLFormElement>("[data-compose-form]");
  const editor = composePage.querySelector<HTMLElement>("[data-compose-text]");
  const tagSuggest = composePage.querySelector<HTMLElement>("[data-compose-tag-suggest]");
  const grid = composePage.querySelector<HTMLUListElement>("[data-compose-grid]");
  const addButton = composePage.querySelector<HTMLButtonElement>("[data-compose-add]");
  const sourceMenu = composePage.querySelector<HTMLElement>("[data-compose-source]");
  const sourceLocal = composePage.querySelector<HTMLButtonElement>("[data-compose-source-local]");
  const sourceLibrary = composePage.querySelector<HTMLButtonElement>(
    "[data-compose-source-library]",
  );
  const sourceLink = composePage.querySelector<HTMLButtonElement>("[data-compose-source-link]");
  const linkField = composePage.querySelector<HTMLElement>("[data-compose-link]");
  const linkInput = composePage.querySelector<HTMLInputElement>("[data-compose-link-input]");
  const linkAdd = composePage.querySelector<HTMLButtonElement>("[data-compose-link-add]");
  const linkCancel = composePage.querySelector<HTMLButtonElement>("[data-compose-link-cancel]");
  const library = composePage.querySelector<HTMLElement>("[data-compose-library]");
  const libraryMask = composePage.querySelector<HTMLElement>("[data-compose-library-mask]");
  const libraryBody = composePage.querySelector<HTMLElement>("[data-compose-library-body]");
  const libraryCount = composePage.querySelector<HTMLElement>("[data-compose-library-count]");
  const libraryPager = composePage.querySelector<HTMLElement>("[data-compose-library-pager]");
  const libraryPageLabel = composePage.querySelector<HTMLElement>("[data-compose-library-page]");
  const libraryPrev = composePage.querySelector<HTMLButtonElement>("[data-compose-library-prev]");
  const libraryNext = composePage.querySelector<HTMLButtonElement>("[data-compose-library-next]");
  const libraryConfirm = composePage.querySelector<HTMLButtonElement>(
    "[data-compose-library-confirm]",
  );
  const libraryClose = composePage.querySelector<HTMLButtonElement>("[data-compose-library-close]");
  const fileInput = composePage.querySelector<HTMLInputElement>("[data-compose-file]");
  const submitButton = composePage.querySelector<HTMLButtonElement>("[data-compose-submit]");
  const statusEl = composePage.querySelector<HTMLElement>("[data-compose-status]");
  const locationToggle = composePage.querySelector<HTMLButtonElement>(
    "[data-compose-location-toggle]",
  );
  const locationPanel = composePage.querySelector<HTMLElement>("[data-compose-location]");
  const locationLabel = composePage.querySelector<HTMLElement>("[data-compose-location-label]");
  const regionInput = composePage.querySelector<HTMLInputElement>("[data-compose-region]");
  const placeInput = composePage.querySelector<HTMLInputElement>("[data-compose-place]");
  const regionSuggest = composePage.querySelector<HTMLElement>("[data-compose-region-suggest]");
  const placeSuggest = composePage.querySelector<HTMLElement>("[data-compose-place-suggest]");
  const timeInput = composePage.querySelector<HTMLInputElement>("[data-compose-time]");
  const locationVisibleGroup = composePage.querySelector<HTMLElement>(
    "[data-compose-location-visible]",
  );
  const visibleGroup = composePage.querySelector<HTMLElement>("[data-compose-visible]");
  const dangerRow = composePage.querySelector<HTMLElement>("[data-compose-danger]");
  const deleteButton = composePage.querySelector<HTMLButtonElement>("[data-compose-delete]");

  if (
    form &&
    editor &&
    grid &&
    addButton &&
    fileInput &&
    submitButton &&
    statusEl &&
    locationToggle &&
    locationPanel &&
    locationLabel &&
    regionInput &&
    placeInput &&
    timeInput &&
    locationVisibleGroup &&
    visibleGroup &&
    sourceMenu &&
    sourceLocal &&
    sourceLibrary &&
    sourceLink &&
    linkField &&
    linkInput &&
    linkAdd &&
    linkCancel &&
    library &&
    libraryMask &&
    libraryBody &&
    libraryCount &&
    libraryPager &&
    libraryPageLabel &&
    libraryPrev &&
    libraryNext &&
    libraryConfirm &&
    libraryClose &&
    dangerRow &&
    deleteButton
  ) {
    /* 图片有两种来源：新选的本地文件，和编辑时从服务端带回来的地址。
       统一成同一种结构，九宫格的增删与拖动就不用分两套逻辑。 */
    type MediaItem = { url: string; file?: File; originType: string };
    const toMedia = (file: File): MediaItem => ({
      url: URL.createObjectURL(file),
      file,
      originType: file.type || "image/*",
    });

    let media: MediaItem[] = [];
    /** 九宫格还剩几格。三个来源（本地 / 附件库 / 外链）都按它卡上限 */
    const mediaRoom = () => Math.max(MAX_MEDIA - media.length, 0);
    let tags: string[] = [];
    let visible = "PRIVATE";
    let locationVisible = false;
    let locationPool: { region: string; place: string }[] = [];
    /* 正在编辑的瞬间名。null = 新建。
       新建与编辑共用同一个覆盖层：编辑时先按名字把瞬间读回来预填，
       提交时改成 PUT 同一个资源。 */
    let editingName: string | null = null;
    /* 编辑时把服务端返回的整个对象留着，提交时只覆盖我们管的字段——
       直接 PUT 一个自己拼的对象会把 approved / owner 这些抹掉。 */
    let editingMoment: Record<string, unknown> | null = null;

    const setStatus = (message: string, isError = false) => {
      statusEl.textContent = message;
      statusEl.classList.toggle("is-error", isError);
    };

    /* ---------- 草稿读写 ---------- */

    let saveTimer: number | undefined;
    const saveDraft = async () => {
      // 编辑既有瞬间不写草稿：草稿只服务「新建」，混进来会把上次没写完的
      // 内容盖掉，而且远端图片也没法塞进 IndexedDB
      if (editingName) return;
      try {
        await writeDraft({
          html: editor.innerHTML,
          tags,
          region: regionInput.value.trim(),
          place: placeInput.value.trim(),
          locationVisible,
          visible,
          releaseTime: timeInput.value,
          files: media.flatMap((item, slot) =>
            item.file
              ? [{ name: item.file.name, type: item.file.type, blob: item.file, slot }]
              : [],
          ),
          // 附件库 / 外链来的图没有 blob，只能存地址；不存的话重开页面就少了这几张
          links: media.flatMap((item, slot) =>
            item.file ? [] : [{ url: item.url, originType: item.originType, slot }],
          ),
        });
      } catch {
        /* 存不了草稿不影响发布，静默即可 */
      }
    };
    const scheduleSave = () => {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => void saveDraft(), 600);
    };

    /* ---------- 正文编辑器 ---------- */

    // 结构约定：只允许「文本 / <a data-tag> / <a data-link> / <br>」四种节点。
    // 回车、粘贴都由脚本接管，所以序列化时不用解析任意 HTML。

    /** 光标位置。输入法有时把光标停在元素节点里，用前一个文本节点兜底 */
    const caretTextBefore = () => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return null;
      const range = selection.getRangeAt(0);
      const node = range.startContainer;
      if (node.nodeType === Node.TEXT_NODE) {
        return { node: node as Text, offset: range.startOffset };
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        const prev = node.childNodes[range.startOffset - 1];
        if (prev?.nodeType === Node.TEXT_NODE) {
          return { node: prev as Text, offset: (prev.textContent ?? "").length };
        }
      }
      return null;
    };

    /**
     * 把光标所在节点并进它前面的相邻文本节点。
     * 移动端输入法常把「#」和后面的名字拆成两个文本节点，不合并的话
     * 正则永远只看得到半截——这是标签在手机上失效的根因之一。
     * 并完之后光标位置要整体后移，所以把偏移量一起返回。
     */
    const mergePrevText = (node: Text, offset: number) => {
      let current = node;
      let shift = 0;
      while (current.previousSibling?.nodeType === Node.TEXT_NODE) {
        const prev = current.previousSibling as Text;
        shift += prev.data.length;
        prev.appendData(current.data);
        current.remove();
        current = prev;
      }
      return { node: current, offset: offset + shift };
    };

    /** 光标前的一段文字，可以跨节点往前读 */
    const textBeforeCaret = (node: Text, offset: number, back = 64) => {
      let text = node.data.slice(0, offset);
      let prev = node.previousSibling;
      while (prev && prev.nodeType === Node.TEXT_NODE && text.length < back) {
        text = (prev.textContent ?? "") + text;
        prev = prev.previousSibling;
      }
      return text;
    };

    /** 光标前若正好是一个未完成的 #标签，返回查询词 */
    const tagQueryAtCaret = () => {
      const before = caretTextBefore();
      if (!before) return null;
      const match = /#([^\s#]*)$/.exec(textBeforeCaret(before.node, before.offset));
      return match ? { query: match[1] } : null;
    };

    /** 光标前是不是刚打了一个左方括号——用来弹链接模板候选 */
    const linkTriggerAtCaret = () => {
      const before = caretTextBefore();
      if (!before) return false;
      return textBeforeCaret(before.node, before.offset, 4).endsWith("[");
    };

    const hideTagSuggest = () => {
      if (!tagSuggest) return;
      tagSuggest.hidden = true;
      tagSuggest.replaceChildren();
    };

    /* ---------- 语法：文本 ⇄ 元素 ----------
       两条语法共用「光标前是什么」这一层判断：
       标签 #名字 + 空格（空格是终止符，会被吃掉）
       链接 [文字](https://…)（右括号自己收口，后面的空格是正文）
       -------------------------------------------------- */

    type SyntaxHit =
      | { kind: "tag"; name: string; start: number }
      | { kind: "link"; text: string; href: string; start: number; end: number; pad: string };

    /** 判断光标前这段文字是不是刚好写完了一个标签或链接 */
    const matchSyntaxAt = (text: string, nextChar: string): SyntaxHit | null => {
      if (!text) return null;
      const trailingSpace = /\s$/.test(text);
      const head = trailingSpace ? text.slice(0, -1) : text;

      // 链接先判：地址里可能带 #fragment，先认链接才不会把锚点当成标签
      const link = LINK_SYNTAX.exec(head);
      if (link) {
        return {
          kind: "link",
          text: link[1],
          href: link[2],
          start: head.length - link[0].length,
          end: text.length,
          pad: trailingSpace ? " " : "",
        };
      }

      if (trailingSpace) {
        const tag = TAG_SYNTAX.exec(head);
        const name = tag?.[1].trim();
        if (tag && name && !gluedToWord(head.charAt(tag.index - 1))) {
          return { kind: "tag", name, start: tag.index };
        }
      }

      // 模板留下的右括号还停在光标后面：用户点进括号里打字再敲空格，
      // 空格就插到了括号里面。跨过右括号把语法收口，空格再补回去。
      if (trailingSpace && nextChar === ")") {
        const body = head.trimEnd();
        const open = LINK_OPEN.exec(body);
        if (open) {
          return {
            kind: "link",
            text: open[1],
            href: open[2],
            start: body.length - open[0].length,
            end: text.length + 1,
            pad: " ",
          };
        }
      }

      return null;
    };

    /** 用一组节点替换 [start, end) 这段文字，光标放到最后一个节点之后 */
    const replaceRangeWith = (node: Text, start: number, end: number, nodes: Node[]) => {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      range.deleteContents();
      const fragment = document.createDocumentFragment();
      nodes.forEach((item) => fragment.append(item));
      range.insertNode(fragment);

      const last = nodes[nodes.length - 1];
      const caret = document.createRange();
      if (last.nodeType === Node.TEXT_NODE) {
        caret.setStart(last, (last.textContent ?? "").length);
      } else {
        caret.setStartAfter(last);
      }
      caret.collapse(true);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(caret);
    };

    /** 刚由语法变出来的元素。光标在它旁边时先放过一轮，避免「提交即弹回源码」 */
    let justCommitted: HTMLAnchorElement | null = null;

    /**
     * 光标前刚好写完一个标签或链接，就地换成元素。
     * 先在「跨节点的虚拟文本」上判断，命中了才真的并节点——
     * 每次按键都合并 DOM 会把光标弄丢。
     */
    const tryCommitSyntax = () => {
      const before = caretTextBefore();
      if (!before) return false;
      const nextChar = before.node.data.charAt(before.offset);
      if (!matchSyntaxAt(textBeforeCaret(before.node, before.offset), nextChar)) return false;

      const { node, offset } = mergePrevText(before.node, before.offset);
      const hit = matchSyntaxAt(node.data.slice(0, offset), node.data.charAt(offset));
      if (!hit) return false;

      const anchor =
        hit.kind === "tag" ? makeTagAnchor(hit.name) : makeLinkAnchor(hit.text, hit.href);
      // 链接后面也垫一个零宽字符（原本有空格就用那个空格）：
      // 光标因此永远停在「元素的下一个文本节点里」，而不是元素边上。
      const pad = document.createTextNode(hit.kind === "tag" ? CARET_PAD : hit.pad || CARET_PAD);
      if (hit.kind === "tag") {
        replaceRangeWith(node, hit.start, offset, [anchor, pad]);
        if (!tags.includes(hit.name)) tags.push(hit.name);
      } else {
        replaceRangeWith(node, hit.start, hit.end, [anchor, pad]);
      }
      // 光标这时就停在垫的零宽字符里，紧挨着刚变出来的元素。把元素记下来，
      // 下一次贴边判断遇到它当作「刚提交完」放过——否则刚打完就弹回源码。
      // 任何一次按键或点击都会清掉这个标记，之后光标再到末尾就能正常展开。
      justCommitted = anchor;
      hideTagSuggest();
      scheduleSave();
      return true;
    };

    /**
     * 把一个文本节点里所有完整语法都换成元素。
     * 失焦、点击别处、提交前各跑一次——用于收掉「点了还原但没再敲空格」的源码。
     * created 用来回收这一趟造出来的节点，光标贴边判断需要知道「刚变出来的是谁」。
     */
    const parseSyntaxInNode = (node: Text, created?: Node[]) => {
      const text = node.data;
      if (!text) return false;

      const hits: { start: number; end: number; nodes: Node[] }[] = [];
      let match: RegExpExecArray | null;

      const tagRe = /#([^\s#]+)\s/g;
      while ((match = tagRe.exec(text))) {
        // 前面粘着字母数字或另一个 #，多半是 URL 的 fragment 或已经打过的井号
        if (gluedToWord(text.charAt(match.index - 1))) continue;
        hits.push({
          start: match.index,
          end: match.index + match[0].length,
          nodes: [makeTagAnchor(match[1]), document.createTextNode(CARET_PAD)],
        });
      }

      const linkRe = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
      while ((match = linkRe.exec(text))) {
        hits.push({
          start: match.index,
          end: match.index + match[0].length,
          nodes: [makeLinkAnchor(match[1], match[2])],
        });
      }

      if (!hits.length) return false;

      // 去掉重叠的（标签可能落在某条链接的地址里），再从后往前替换，
      // 这样前面的下标不会被后面的替换影响
      hits.sort((a, b) => a.start - b.start || b.end - a.end);
      const kept: typeof hits = [];
      let lastEnd = -1;
      hits.forEach((hit) => {
        if (hit.start < lastEnd) return;
        kept.push(hit);
        lastEnd = hit.end;
      });

      kept
        .sort((a, b) => b.start - a.start)
        .forEach((hit) => {
          const range = document.createRange();
          range.setStart(node, hit.start);
          range.setEnd(node, hit.end);
          range.deleteContents();
          const fragment = document.createDocumentFragment();
          hit.nodes.forEach((item) => fragment.append(item));
          range.insertNode(fragment);
          created?.push(...hit.nodes);
        });
      return true;
    };

    /** 编辑器里所有顶层文本节点过一遍语法 */
    const commitAllSyntax = () => {
      let changed = false;
      Array.from(editor.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE && parseSyntaxInNode(child as Text)) changed = true;
      });
      if (changed) scheduleSave();
    };

    let tagRequestId = 0;
    let tagTimer: number | undefined;

    const renderTagSuggest = (items: string[]) => {
      if (!tagSuggest) return;
      if (!items.length) {
        hideTagSuggest();
        return;
      }
      tagSuggest.replaceChildren(
        ...items.slice(0, 8).map((name) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = `# ${name}`;
          // 按下就 preventDefault，否则输入框先 blur，click 根本不会触发
          button.addEventListener("mousedown", (event) => event.preventDefault());
          button.addEventListener("click", () => completeTag(name));
          return button;
        }),
      );
      tagSuggest.hidden = false;
    };

    const fetchTags = async (query: string): Promise<string[]> => {
      try {
        const response = await fetch(`${MOMENT_TAGS_API}?name=${encodeURIComponent(query)}`, {
          credentials: "same-origin",
        });
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data)
          ? data.filter((item): item is string => typeof item === "string")
          : [];
      } catch {
        return [];
      }
    };

    const queueTagSuggest = (query: string) => {
      window.clearTimeout(tagTimer);
      tagTimer = window.setTimeout(async () => {
        const id = ++tagRequestId;
        const items = await fetchTags(query);
        if (id !== tagRequestId) return;
        renderTagSuggest(items);
      }, 180);
    };

    /** 点候选：把光标前的 #查询词 换成 #完整标签，此时还不算确定，等空格 */
    const completeTag = (name: string) => {
      const before = caretTextBefore();
      if (!before) return;
      const { node, offset } = mergePrevText(before.node, before.offset);
      const match = /#([^\s#]*)$/.exec(node.data.slice(0, offset));
      if (!match) return;
      replaceRangeWith(node, offset - match[0].length, offset, [
        document.createTextNode(`#${name}`),
      ]);
      hideTagSuggest();
      scheduleSave();
    };

    /** 链接模板候选。只有一个条目，本质是「确认我要插一个链接」 */
    const renderLinkSuggest = () => {
      if (!tagSuggest) return;
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.kind = "link";
      button.textContent = "[文字](链接)";
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", insertLinkTemplate);
      tagSuggest.replaceChildren(button);
      tagSuggest.hidden = false;
    };

    /** 插入空模板 []()，光标落在方括号里，直接就能打文字 */
    const insertLinkTemplate = () => {
      const before = caretTextBefore();
      if (!before) return;
      const { node, offset } = mergePrevText(before.node, before.offset);
      if (!node.data.slice(0, offset).endsWith("[")) return;

      const template = document.createTextNode("[]()");
      replaceRangeWith(node, offset - 1, offset, [template]);

      const caret = document.createRange();
      caret.setStart(template, 1);
      caret.collapse(true);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(caret);
      hideTagSuggest();
      scheduleSave();
    };

    const insertPlainText = (text: string) => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      range.deleteContents();

      const lines = text.replace(/\r\n?/g, "\n").split("\n");
      const fragment = document.createDocumentFragment();
      lines.forEach((line, index) => {
        if (index > 0) fragment.append(document.createElement("br"));
        if (line) fragment.append(document.createTextNode(line));
      });
      const last = fragment.lastChild;
      range.insertNode(fragment);

      if (last) {
        const caret = document.createRange();
        caret.setStartAfter(last);
        caret.collapse(true);
        selection.removeAllRanges();
        selection.addRange(caret);
      }
      scheduleSave();
    };

    const insertLineBreak = () => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const br = document.createElement("br");
      range.insertNode(br);

      // 光标必须落在「文本节点里面」，不能停在元素层（<br> 与下一个节点之间）。
      // 停在元素层时浏览器没有现成的文本节点承载组合态，输入法会把拼音的
      // 第一个字母当成普通文本直接上屏——打 hua，h 立刻落地、候选框里只剩 ua。
      // 提交标签 / 链接那条路径之所以没事，是因为它把光标放进了垫的文本节点。
      let host = br.nextSibling;
      let offset = 0;
      if (host && host.nodeType === Node.TEXT_NODE) {
        const text = host as Text;
        if (!text.data) {
          // 拆分文本节点留下的空壳：补一个零宽字符占位，光标落到它后面
          text.data = CARET_PAD;
          offset = CARET_PAD.length;
        }
      } else {
        // 末尾换行时浏览器不会自己补行，垫一个零宽字符，序列化时再滤掉
        const pad = document.createTextNode(CARET_PAD);
        br.after(pad);
        host = pad;
        offset = pad.length;
      }
      // 光标放在占位符「后面」：占位符就留在行首当撑行符，而它唯一会把光标
      // 算错的位置——光标紧挨在它前面、它又正好在文本节点末尾——就碰不到了。
      selection.collapse(host as Text, offset);
      // 下一行紧跟着标签 / 链接时，光标正好贴在它前面，先挡一轮，
      // 否则刚换行就被「贴边展开」弹成源码
      const after = (host as Text).nextSibling;
      if (after instanceof HTMLAnchorElement && (after.dataset.tag || after.dataset.link)) {
        justCommitted = after;
      }
      scheduleSave();
    };

    let composing = false;

    editor.addEventListener("compositionstart", () => {
      composing = true;
    });
    editor.addEventListener("compositionend", () => {
      composing = false;
      // 组合态里动 DOM 会把候选词打散，收尾之后才清多余的占位符
      dropStrayPad();
      // 中文输入法用空格确认候选词时，那个空格是输入法消费掉的，
      // keydown / beforeinput 都拿不到，只能等组合结束再判断一次
      if (tryCommitSyntax()) return;
      const target = tagQueryAtCaret();
      if (target) queueTagSuggest(target.query);
      else hideTagSuggest();
      scheduleSave();
    });

    editor.addEventListener("keydown", (event) => {
      // 中文输入法的组合态里，空格和回车属于输入法，不能抢
      if (event.isComposing || composing) return;
      // 用户动手了，说明「刚提交完」那一轮已经过去，标记可以清掉
      justCommitted = null;

      if (event.key === "Enter") {
        event.preventDefault();
        tryCommitSyntax();
        insertLineBreak();
        return;
      }
      if (event.key === "Escape") {
        hideTagSuggest();
        return;
      }
      // 括号自动跳过：模板里已经写好了 ] 和 )，用户再打一遍时跨过去，
      // 这样「打完文字 → 打 ] → 打 ( → 打网址 → 打 )」是一条自然的输入流
      if (event.key === "]" || event.key === ")" || event.key === "(") {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return;
        const range = selection.getRangeAt(0);
        if (range.startContainer.nodeType !== Node.TEXT_NODE) return;
        const text = range.startContainer as Text;
        if (text.data.charAt(range.startOffset) !== event.key) return;
        event.preventDefault();
        const caret = document.createRange();
        caret.setStart(text, range.startOffset + 1);
        caret.collapse(true);
        selection.removeAllRanges();
        selection.addRange(caret);
        // 跳过模板里自带的右括号不会触发 input（已经 preventDefault 了），
        // 链接的提交判断就断在这里——不补这一下，[文字](地址) 会一直停在源码态，
        // 只有再打个空格才变回元素。括号跳过之后地址已经完整，直接收口。
        if (event.key === ")") tryCommitSyntax();
      }
    });

    editor.addEventListener("input", () => {
      scheduleSave();
      if (composing) return;
      // 空格落地之后才判断：不 preventDefault，是为了让输入法各自的行为都成立
      if (tryCommitSyntax()) return;
      if (linkTriggerAtCaret()) {
        renderLinkSuggest();
        return;
      }
      const target = tagQueryAtCaret();
      if (!target) {
        hideTagSuggest();
        return;
      }
      queueTagSuggest(target.query);
    });

    /** 正在被「还原成源码」的那段文字。光标离开它就变回元素 */
    let revealed: Text | null = null;

    /**
     * 清掉节点两侧的空文本节点。
     * 每次「展开再收回」都会留下一两个空壳（DOM 手术的副产品），它们在正文里
     * 没有任何作用，只会让「贴着」的判定多走几步、越攒越多。光标所在的那个
     * 节点留着——删掉会把光标顶到父元素上去。
     */
    const pruneEmptyAround = (node: Node) => {
      const selection = window.getSelection();
      const caretNode =
        selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startContainer : null;
      const drop = (start: Node | null, step: (node: Node) => Node | null) => {
        let current = start;
        while (
          current &&
          current.nodeType === Node.TEXT_NODE &&
          !(current as Text).data &&
          current !== caretNode
        ) {
          const next = step(current);
          current.parentNode?.removeChild(current);
          current = next;
        }
      };
      drop(node.previousSibling, (sibling) => sibling.previousSibling);
      drop(node.nextSibling, (sibling) => sibling.nextSibling);
    };

    /**
     * 光标紧挨在占位符前面时，把它清掉。
     *
     * 占位符只在「这一行还空着」的时候有用（不垫它，末尾回车不出新行）。
     * 这一行有了字之后它就是累赘：光标停在它前面时，Chrome 会把光标算到
     * 前一个字的中点——像素级验过，偏 8.17px，正好半个汉字。
     *
     * 只清「后面还有别的行」的那些节点。最后一行的占位符是撑行符：清掉
     * 之后这一行被删空，整行会塌掉、光标掉回元素层，又变回输入法丢首字母
     * 的老毛病。留着它，代价只是光标停在它前面时略偏左——比整行塌掉划算。
     */
    const dropStrayPad = () => {
      const before = caretTextBefore();
      if (!before) return;
      const { node, offset } = before;
      if (node.data.charAt(offset) !== CARET_PAD) return;
      if (!node.nextSibling) return;
      const rest = node.data.slice(offset + 1).replace(PAD_CHARS, "");
      if (!rest) return;
      node.deleteData(offset, 1);
    };

    /** 把还露着源码的那段收回去（点击别处、失焦、去点另一个的时候） */
    const flushRevealed = () => {
      if (!revealed) return [];
      const node = revealed;
      revealed = null;
      // 可能已经被 commitAllSyntax 换掉了，脱落的节点不用再管
      const created: Node[] = [];
      if (node.isConnected && parseSyntaxInNode(node, created)) {
        scheduleSave();
        // 每个新造出来的节点都要扫一遍：标签是「元素 + 零宽字符」两个节点，
        // 只扫元素的话，垫在零宽字符后面的空壳就清不掉，每往返一次攒一个
        created.forEach(pruneEmptyAround);
      }
      return created;
    };

    /**
     * 光标紧贴着的那个元素，以及光标贴在它的哪一侧。
     * 「贴着」的判定很窄：中间不能夹任何文本节点，所以提交语法时垫的那个
     * 零宽字符天然把光标挡在外面——刚打完 #标签 不会被立刻弹回源码，
     * 只有光标真的移动过去（左方向键一次）才算贴边。
     *
     * 唯一的例外是空文本节点：还原再收回一次之后，元素两侧会留下
     * 「删掉零宽字符剩下的空壳」，浏览器把光标放到元素后面时，落点是
     * 空壳再往后的那个文本节点。不跳过它们，「贴着」就只在第一次成立，
     * 第二次光标再过来时永远判不出来。
     */
    const anchorBesideCaret = () => {
      if (document.activeElement !== editor) return null;
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return null;
      const range = selection.getRangeAt(0);
      if (!editor.contains(range.startContainer)) return null;

      const pick = (node: Node | null | undefined) =>
        node instanceof HTMLAnchorElement && (node.dataset.tag || node.dataset.link) ? node : null;

      /**
       * 越过「空壳」往一个方向找，返回第一个真正有内容的兄弟。
       *
       * 空壳有两种：彻底空的文本节点，和提交语法时垫的那个零宽字符。
       * 后者看着没宽度，但它在 DOM 里是一个实打实的文本节点——光标停在
       * 正文末尾（链接后面）时，落点就在它后面，不跳过的话「贴着」判不出来，
       * 表现就是「只有第一次能进编辑态」。
       */
      const skipEmpty = (node: Node | null | undefined, direction: "back" | "forward") => {
        let current = node ?? null;
        while (
          current &&
          current.nodeType === Node.TEXT_NODE &&
          /^[\u200b\u2060]*$/.test((current as Text).data)
        ) {
          current = direction === "back" ? current.previousSibling : current.nextSibling;
        }
        return current;
      };

      const container = range.startContainer;
      const offset = range.startOffset;

      if (container.nodeType === Node.TEXT_NODE) {
        const text = container as Text;
        // 光标停在提交时垫的零宽字符里：它紧挨着元素，视觉上就是「元素后面」。
        // 只在它后面什么都没有（正文末尾）时才认——中间还有字的话不能认，
        // 否则光标会迈不过元素：展开、收回、再展开，永远走不到右边去。
        if (
          text.data !== "" &&
          /^[\u200b\u2060]+$/.test(text.data) &&
          !skipEmpty(text.nextSibling, "forward")
        ) {
          const prev = pick(skipEmpty(text.previousSibling, "back"));
          if (prev) {
            // 刚提交完的那一次放过，不然打完就弹回源码
            if (prev === justCommitted) {
              justCommitted = null;
              return null;
            }
            return { anchor: prev, side: "after" as const };
          }
        }
        // 光标压在文字最前面 → 前面就是元素，光标贴在它后面
        if (offset === 0) {
          const prev = pick(skipEmpty(text.previousSibling, "back"));
          if (prev) return { anchor: prev, side: "after" as const };
        }
        // 光标压在文字最后面 → 后面就是元素，光标贴在它前面
        if (offset === text.data.length) {
          const next = pick(skipEmpty(text.nextSibling, "forward"));
          if (next) {
            // 刚换行时这里贴着的是下一行的标签 / 链接，放过一轮
            if (next === justCommitted) {
              justCommitted = null;
              return null;
            }
            return { anchor: next, side: "before" as const };
          }
        }
        return null;
      }

      if (container.nodeType === Node.ELEMENT_NODE) {
        const prev = pick(skipEmpty(container.childNodes[offset - 1], "back"));
        if (prev) return { anchor: prev, side: "after" as const };
        const next = pick(skipEmpty(container.childNodes[offset], "forward"));
        if (next) return { anchor: next, side: "before" as const };
      }
      return null;
    };

    /**
     * side 决定光标落在源码的哪一头：从后面贴上来就落末尾（和点击一致），
     * 从前面贴上来就落开头，不然光标会凭空往后跳一段。
     */
    const revealSource = (anchor: HTMLAnchorElement, side: "before" | "after" = "after") => {
      // 上一条还露着源码就先收回去，否则它会一直停在那里
      flushRevealed();
      const tag = anchor.dataset.tag;
      const source = tag
        ? `#${tag} `
        : `[${anchor.textContent ?? ""}](${anchor.getAttribute("href") ?? ""})`;
      const text = document.createTextNode(source);
      anchor.replaceWith(text);
      // 元素后面原来垫着一个占位符，还原成源码时把它收掉，
      // 否则每次「点开再点走」都会多留一个，越攒越多。
      // 老草稿里的 U+200B 也算，不然重开旧草稿会留一堆看不见的字符。
      const pad = text.nextSibling;
      if (pad && pad.nodeType === Node.TEXT_NODE) {
        const node = pad as Text;
        const head = node.data.charAt(0);
        if (head === CARET_PAD || head === "\u200b") {
          node.deleteData(0, 1);
          if (!node.data) node.remove();
        }
      }
      revealed = text;

      editor.focus();
      const caret = document.createRange();
      caret.setStart(text, side === "before" ? 0 : source.length);
      caret.collapse(true);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(caret);
      scheduleSave();
    };

    /**
     * 点正文里的标签或链接，就地还原成源码。
     * 用 pointerdown 而不是 click：不拦的话 <a> 会真的跳转，
     * 手机上还会先闪一下目标地址。
     */
    editor.addEventListener("pointerdown", (event) => {
      justCommitted = null;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[data-tag], a[data-link]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      event.preventDefault();
      revealSource(anchor);
    });

    /**
     * 光标一贴到元素边上就展开源码，一离开就变回元素——Typora 那套。
     * 这条监听同时负责「收回」和「展开」，顺序不能反：先收，再判贴边。
     */
    document.addEventListener("selectionchange", () => {
      // 输入法组合态里光标是被输入法借走的，这时候换 DOM 会把候选词打散
      if (composing) return;

      // 光标挪到占位符前面时（Home、点到行首）先把它清掉，
      // 否则接下来打的字会落在它左边，光标被算到前一个字的中点
      dropStrayPad();

      let justFlushed: Node[] = [];
      if (revealed) {
        const selection = window.getSelection();
        const at = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
        // 光标还在源码里就保持展开，挪走了才收回去
        if (at && (at.startContainer === revealed || revealed.contains(at.startContainer))) return;
        justFlushed = flushRevealed();
      }

      const beside = anchorBesideCaret();
      if (!beside) return;
      // 收回去的那一刻，光标常常正好又贴在刚变出来的元素上。这一轮放过它，
      // 否则光标永远迈不过去——左方向键会一直把标签弹回来。
      if (justFlushed.includes(beside.anchor)) return;
      revealSource(beside.anchor, beside.side);
    });

    editor.addEventListener("blur", () => {
      flushRevealed();
      commitAllSyntax();
    });

    editor.addEventListener("paste", (event) => {
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain") ?? "";
      if (!text) return;
      insertPlainText(text);
      // 程序化插入不会触发 input，粘进来的 #标签 / [文字](url) 要自己扫一遍
      commitAllSyntax();
    });

    /** 正文 → { raw, html }。raw 是纯文本（含 #标签），html 里的 #标签 是链接 */
    const serialize = () => {
      let raw = "";
      let html = "";

      editor.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = (node.textContent ?? "").replace(PAD_CHARS, "");
          raw += text;
          html += escapeHtml(text);
          return;
        }
        if (node.nodeName === "BR") {
          raw += "\n";
          html += "\n";
          return;
        }
        if (node.nodeName === "A") {
          const anchor = node as HTMLAnchorElement;
          const tag = anchor.dataset.tag;
          if (tag) {
            raw += tag;
            // class="tag" 是插件控制台的约定：它只认 a.tag，
            // 缺了这个类，在控制台保存一次就会把 spec.tags 清空
            html += `<a class="tag" href="${tagHref(tag)}">${escapeHtml(tag)}</a>`;
            return;
          }
          if (anchor.dataset.link !== undefined) {
            const text = anchor.textContent ?? "";
            raw += text;
            // target / rel 必须写进存储的 HTML：前台是 th:utext 直出，
            // 不经过编辑器，只加在 DOM 上不会生效
            html += `<a href="${escapeHtml(anchor.getAttribute("href") ?? "")}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`;
            return;
          }
          return;
        }
        // 兜底：万一浏览器塞了块级元素进来，按换行处理
        raw += `\n${node.textContent ?? ""}`;
        html += `\n${escapeHtml(node.textContent ?? "")}`;
      });

      const paragraphs = html
        .split(/\n{2,}/)
        .map((block) => block.replace(/^\n+|\n+$/g, "").replace(/[ \t]+$/gm, ""))
        .filter((block) => block.length > 0)
        .map((block) => `<p>${block.replace(/\n/g, "<br />")}</p>`)
        .join("");

      return { raw: raw.trim(), html: paragraphs };
    };

    /* ---------- 九宫格相册 ---------- */

    const renderGrid = () => {
      // 重建之前先放掉上一批 objectURL，否则每次增删都漏一个 blob
      // （编辑时带回来的远端图片没有本地对象，跳过）
      grid.querySelectorAll("img").forEach((image) => URL.revokeObjectURL(image.src));
      grid.replaceChildren(
        ...media.map((item, index) => {
          const cell = document.createElement("li");
          cell.className = "compose-grid-item";
          cell.dataset.index = String(index);
          // 留着文件名，排查顺序问题时不用去猜哪张是哪张
          cell.dataset.name = item.file?.name ?? "已上传";

          const image = document.createElement("img");
          image.src = item.url;
          image.alt = "";
          image.draggable = false;

          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "compose-media-remove";
          remove.setAttribute("aria-label", "移除这张图片");
          remove.textContent = "×";
          remove.addEventListener("click", (event) => {
            event.stopPropagation();
            const [dropped] = media.splice(index, 1);
            if (dropped?.file) URL.revokeObjectURL(dropped.url);
            renderGrid();
            scheduleSave();
          });

          cell.append(image, remove);
          return cell;
        }),
      );
      addButton.hidden = media.length >= MAX_MEDIA;
    };

    fileInput.addEventListener("change", () => {
      const picked = Array.from(fileInput.files ?? []);
      const room = mediaRoom();
      if (picked.length > room) setStatus(`一条瞬间最多 ${MAX_MEDIA} 张图片。`, true);
      media = [...media, ...picked.slice(0, Math.max(room, 0)).map(toMedia)];
      renderGrid();
      scheduleSave();
      // 清空 value，选同一批文件也能再次触发 change
      fileInput.value = "";
    });

    /* ---------- 图片来源：本地 / 附件库 / 外链 ----------
       三个来源最后都变成 media 里的一项：本地带 file（提交时才上传），
       附件库和外链只有 url（提交时原样带回）。所以下面的九宫格渲染、
       拖动排序、× 移除都不用为来源分叉。 */

    const setSourceMenu = (open: boolean) => {
      sourceMenu.hidden = !open;
      addButton.setAttribute("aria-expanded", String(open));
    };

    // Boolean() 是给类型检查的：DOM lib 把 hidden 声明成 boolean | "until-found"，
    // 直接传进 setSourceMenu(open: boolean) 会被类型检查拦下
    addButton.addEventListener("click", () => setSourceMenu(Boolean(sourceMenu.hidden)));

    // 点别处关掉菜单。菜单里那一项也会冒泡到这里，所以先判一下来源
    document.addEventListener("click", (event) => {
      if (sourceMenu.hidden) return;
      const target = event.target as Node;
      if (sourceMenu.contains(target) || addButton.contains(target)) return;
      setSourceMenu(false);
    });

    sourceLocal.addEventListener("click", () => {
      setSourceMenu(false);
      fileInput.click();
    });

    /* 外链：就地展开一行输入框，不套弹层——只有一行东西，弹层比输入本身还重 */
    const setLinkField = (open: boolean) => {
      linkField.hidden = !open;
      if (!open) return;
      linkInput.value = "";
      window.setTimeout(() => linkInput.focus(), 0);
    };

    /** 预加载一次再放行：贴错的地址不该在九宫格里留一个破图 */
    const probeImage = (url: string) =>
      new Promise<void>((resolve, reject) => {
        const probe = new Image();
        probe.onload = () => resolve();
        probe.onerror = () => reject(new Error("这个链接打不开，或者不是图片。"));
        probe.src = url;
      });

    const addLink = async () => {
      const raw = linkInput.value.trim();
      if (!raw) {
        setStatus("先贴一个图片地址。", true);
        return;
      }

      let url: URL;
      try {
        url = new URL(raw);
      } catch {
        setStatus("这不是一个有效的链接。", true);
        return;
      }
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        setStatus("只支持 http 或 https 开头的图片地址。", true);
        return;
      }
      if (mediaRoom() === 0) {
        setStatus(`一条瞬间最多 ${MAX_MEDIA} 张图片。`, true);
        return;
      }

      linkAdd.disabled = true;
      setStatus("正在确认这张图…");
      try {
        await probeImage(url.href);
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "这个链接打不开。", true);
        linkAdd.disabled = false;
        return;
      }

      media = [...media, { url: url.href, originType: "image/*" }];
      renderGrid();
      scheduleSave();
      setStatus("");
      linkAdd.disabled = false;
      setLinkField(false);
    };

    sourceLink.addEventListener("click", () => {
      setSourceMenu(false);
      setLinkField(true);
    });
    linkCancel.addEventListener("click", () => setLinkField(false));
    linkAdd.addEventListener("click", () => void addLink());
    linkInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        void addLink();
        return;
      }
      if (event.key === "Escape") {
        // 这里必须拦住冒泡：文档上那个 Esc 监听会把整个覆盖层关掉
        event.preventDefault();
        event.stopPropagation();
        setLinkField(false);
      }
    });

    /* ---------- 附件库 ----------
       GET /apis/uc.api.storage.halo.run/v1alpha1/attachments
       服务端的 accepts（按 mediaType 前缀筛图）和 sort 在这个接口上不生效，
       所以只翻页，筛图和排序都拿回来自己做：按 spec.mediaType 留图片，
       按 metadata.creationTimestamp 倒序。
       已选状态放在 libraryPicked 里，翻页不清空——否则翻到第二页，
       第一页选的图就全丢了。 */

    const LIBRARY_PAGE_SIZE = 12;
    let libraryLoaded = false;
    let libraryPage = 1;
    let libraryPages = 1;
    let libraryItems: { url: string }[] = [];
    const libraryPicked = new Set<string>();

    const libraryNote = (text: string) => {
      const note = document.createElement("p");
      note.className = "compose-library-empty";
      note.textContent = text;
      return note;
    };

    const renderLibraryCount = () => {
      const room = mediaRoom();
      const picked = libraryPicked.size;
      if (room === 0) {
        libraryCount.textContent = `九宫格已满（${MAX_MEDIA} 张）`;
      } else if (picked > 0) {
        libraryCount.textContent = `已选 ${picked} 张 · 还能放 ${Math.max(room - picked, 0)} 张`;
      } else {
        libraryCount.textContent = `还能放 ${room} 张`;
      }
      libraryConfirm.disabled = picked === 0;
    };

    const renderLibrary = () => {
      if (libraryItems.length === 0) {
        // 筛完可能这一页恰好没有图（一页全被非图片附件占满），别当成「库是空的」
        libraryBody.replaceChildren(
          libraryNote(
            libraryPages > 1
              ? "这一页没有图片，翻一页看看。"
              : "附件库还没有图片，先用上传或外链吧。",
          ),
        );
        libraryPager.hidden = libraryPages <= 1;
        libraryPageLabel.textContent = `第 ${libraryPage}/${libraryPages} 页`;
        libraryPrev.disabled = libraryPage <= 1;
        libraryNext.disabled = libraryPage >= libraryPages;
        renderLibraryCount();
        return;
      }

      const list = document.createElement("ul");
      list.className = "compose-library-grid";

      for (const item of libraryItems) {
        const taken = media.some((existing) => existing.url === item.url);
        const picked = libraryPicked.has(item.url);

        const cell = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "compose-library-item";
        button.classList.toggle("is-picked", picked);
        button.classList.toggle("is-taken", taken);
        button.disabled = taken;
        button.title = taken ? "已经在九宫格里了" : picked ? "取消选择" : "选择这张";
        button.setAttribute("aria-pressed", String(picked || taken));

        const image = document.createElement("img");
        image.src = item.url;
        image.alt = "";
        image.loading = "lazy";
        button.append(image);

        button.addEventListener("click", () => {
          if (taken) return;
          if (libraryPicked.has(item.url)) {
            libraryPicked.delete(item.url);
          } else if (libraryPicked.size >= mediaRoom()) {
            setStatus(`一条瞬间最多 ${MAX_MEDIA} 张图片，先在九宫格里删一张。`, true);
            return;
          } else {
            libraryPicked.add(item.url);
          }
          // 一页 12 格，重建比逐个改 class 更好写，也不会漏状态
          renderLibrary();
        });

        cell.append(button);
        list.append(cell);
      }

      libraryBody.replaceChildren(list);
      libraryPager.hidden = libraryPages <= 1;
      libraryPageLabel.textContent = `第 ${libraryPage}/${libraryPages} 页`;
      libraryPrev.disabled = libraryPage <= 1;
      libraryNext.disabled = libraryPage >= libraryPages;
      renderLibraryCount();
    };

    const loadLibraryPage = async (page: number) => {
      libraryBody.replaceChildren(libraryNote("正在读取…"));
      libraryPager.hidden = true;
      try {
        // 只传分页。accepts / sort 这个接口不吃，带上反而会让请求失败
        const query = new URLSearchParams({
          page: String(page),
          size: String(LIBRARY_PAGE_SIZE),
        });
        const response = await fetch(`${ATTACHMENT_API}?${query}`, { credentials: "same-origin" });
        if (!response.ok) throw new Error(await describeFailure(response));

        const data = await response.json();
        type RawAttachment = {
          metadata?: { creationTimestamp?: string };
          spec?: { mediaType?: string };
          status?: { permalink?: string };
        };
        const raw: RawAttachment[] = Array.isArray(data?.items) ? data.items : [];
        libraryItems = raw
          .map((item) => ({
            url: item?.status?.permalink ?? "",
            mediaType: item?.spec?.mediaType ?? "",
            createdAt: item?.metadata?.creationTimestamp ?? "",
          }))
          // 一页里可能混着非图片附件（PDF、压缩包），自己筛掉
          .filter((item) => item.url !== "" && item.mediaType.startsWith("image/"))
          // 新的在前。时间戳是 ISO 字符串，直接比字典序就等于比时间
          .sort((a, b) => (a.createdAt === b.createdAt ? 0 : a.createdAt < b.createdAt ? 1 : -1))
          .map((item) => ({ url: item.url }));
        libraryPage = Number(data?.page ?? page) || page;
        libraryPages = Math.max(Number(data?.totalPages ?? 1) || 1, 1);
        libraryLoaded = true;
        renderLibrary();
      } catch (error) {
        // 最常见的原因是系统设置里没配 UC 存储策略，接口直接 404
        libraryItems = [];
        libraryLoaded = false;
        const reason = error instanceof Error && error.message ? error.message : "请求失败";
        libraryBody.replaceChildren(
          libraryNote(`附件库暂时读不到（${reason}），先用上传或外链吧。`),
        );
        libraryCount.textContent = "";
        libraryConfirm.disabled = true;
      }
    };

    const closeLibrary = () => {
      library.hidden = true;
      libraryPicked.clear();
      libraryBody.replaceChildren();
      libraryConfirm.disabled = true;
    };

    const openLibrary = () => {
      setSourceMenu(false);
      setLinkField(false);
      libraryPicked.clear();
      library.hidden = false;
      renderLibraryCount();
      if (libraryLoaded) renderLibrary();
      else void loadLibraryPage(1);
    };

    sourceLibrary.addEventListener("click", openLibrary);
    libraryClose.addEventListener("click", closeLibrary);
    libraryMask.addEventListener("click", closeLibrary);
    libraryPrev.addEventListener("click", () => {
      if (libraryPage > 1) void loadLibraryPage(libraryPage - 1);
    });
    libraryNext.addEventListener("click", () => {
      if (libraryPage < libraryPages) void loadLibraryPage(libraryPage + 1);
    });

    libraryConfirm.addEventListener("click", () => {
      const urls = Array.from(libraryPicked).slice(0, mediaRoom());
      if (urls.length === 0) return;
      media = [...media, ...urls.map((url) => ({ url, originType: "image/*" }))];
      closeLibrary();
      renderGrid();
      scheduleSave();
      setStatus("");
    });

    // 拖动排序：HTML5 drag & drop 在 iOS 上不可用，所以用 pointer 事件自己做。
    // 超过 6px 才算拖动，避免点一下就被当成拖拽。
    grid.addEventListener("pointerdown", (event) => {
      const item = (event.target as HTMLElement).closest<HTMLElement>(".compose-grid-item");
      if (!item) return;
      if ((event.target as HTMLElement).closest(".compose-media-remove")) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      const from = Number(item.dataset.index);
      const rect = item.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      let ghost: HTMLElement | null = null;
      let moved = false;
      let target = from;

      const clearMarks = () => {
        grid
          .querySelectorAll(".is-drop-target")
          .forEach((el) => el.classList.remove("is-drop-target"));
      };

      const onMove = (moveEvent: PointerEvent) => {
        if (!moved) {
          if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < 6) return;
          moved = true;
          ghost = document.createElement("div");
          ghost.className = "compose-drag-ghost";
          ghost.style.width = `${rect.width}px`;
          ghost.style.height = `${rect.height}px`;
          const image = item.querySelector("img");
          if (image) ghost.append(image.cloneNode(true));
          document.body.append(ghost);
          item.classList.add("is-dragging");
        }
        if (ghost) {
          ghost.style.left = `${moveEvent.clientX}px`;
          ghost.style.top = `${moveEvent.clientY}px`;
        }
        const under = document
          .elementFromPoint(moveEvent.clientX, moveEvent.clientY)
          ?.closest<HTMLElement>(".compose-grid-item");
        clearMarks();
        if (under && under !== item) {
          under.classList.add("is-drop-target");
          target = Number(under.dataset.index);
        } else {
          target = from;
        }
      };

      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
        ghost?.remove();
        item.classList.remove("is-dragging");
        clearMarks();
        if (moved && target !== from) {
          const [picked] = media.splice(from, 1);
          media.splice(target, 0, picked);
          renderGrid();
          scheduleSave();
        }
      };

      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    });

    /* ---------- 位置：地区 / 地点补全 ---------- */

    const loadLocations = async () => {
      try {
        // 位置没有独立的查询接口，就从「我的瞬间」里提取历史值。
        // 只取自己的一页，够补全用；拿不到也只是没有建议，不影响手填。
        const response = await fetch(`${MOMENT_API}?page=1&size=100`, {
          credentials: "same-origin",
        });
        if (!response.ok) return;
        const data = await response.json();
        locationPool = (data.items ?? [])
          .map(
            (item: { moment?: { spec?: { location?: { region?: string; place?: string } } } }) => ({
              region: item?.moment?.spec?.location?.region ?? "",
              place: item?.moment?.spec?.location?.place ?? "",
            }),
          )
          .filter((loc: { region: string; place: string }) => loc.region || loc.place);
      } catch {
        locationPool = [];
      }
    };

    const collectRegions = (query: string) => {
      const keyword = query.trim().toLowerCase();
      const seen = new Set<string>();
      const result: string[] = [];
      for (const loc of locationPool) {
        if (!loc.region || seen.has(loc.region)) continue;
        if (keyword && !loc.region.toLowerCase().includes(keyword)) continue;
        seen.add(loc.region);
        result.push(loc.region);
      }
      return result.slice(0, 30);
    };

    const collectPlaces = (query: string) => {
      const keyword = query.trim().toLowerCase();
      const region = regionInput.value.trim();
      const seen = new Set<string>();
      const result: string[] = [];
      for (const loc of locationPool) {
        if (!loc.place || seen.has(loc.place)) continue;
        if (region && loc.region !== region) continue;
        if (keyword && !loc.place.toLowerCase().includes(keyword)) continue;
        seen.add(loc.place);
        result.push(loc.place);
      }
      return result.slice(0, 30);
    };

    const renderSuggest = (
      container: HTMLElement | null,
      items: string[],
      onPick: (value: string) => void,
      emptyHint: string,
    ) => {
      if (!container) return;
      if (!items.length) {
        if (!emptyHint) {
          container.hidden = true;
          container.replaceChildren();
          return;
        }
        const hint = document.createElement("div");
        hint.className = "compose-suggest-empty";
        hint.textContent = emptyHint;
        container.replaceChildren(hint);
        container.hidden = false;
        return;
      }
      container.replaceChildren(
        ...items.map((value) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = value;
          button.addEventListener("mousedown", (event) => event.preventDefault());
          button.addEventListener("click", () => {
            onPick(value);
            container.hidden = true;
          });
          return button;
        }),
      );
      container.hidden = false;
    };

    const syncLocationLabel = () => {
      const parts = [regionInput.value.trim(), placeInput.value.trim()].filter(Boolean);
      locationLabel.textContent = parts.length ? parts.join(" · ") : "所在位置";
    };

    const showRegions = () => {
      renderSuggest(
        regionSuggest,
        collectRegions(regionInput.value),
        (value) => {
          regionInput.value = value;
          syncLocationLabel();
          scheduleSave();
          placeInput.focus();
        },
        locationPool.length ? "" : "还没有历史地区，直接输入即可",
      );
    };

    const showPlaces = () => {
      renderSuggest(
        placeSuggest,
        collectPlaces(placeInput.value),
        (value) => {
          placeInput.value = value;
          syncLocationLabel();
          scheduleSave();
        },
        "",
      );
    };

    /** 输入框里按回车就选第一条建议，省得去点 */
    const pickFirst = (container: HTMLElement | null, input: HTMLInputElement) => {
      const first = container?.querySelector<HTMLButtonElement>("button");
      if (first && container) {
        input.value = first.textContent ?? "";
        container.hidden = true;
        syncLocationLabel();
        scheduleSave();
      }
    };

    regionInput.addEventListener("focus", showRegions);
    regionInput.addEventListener("input", () => {
      syncLocationLabel();
      showRegions();
      scheduleSave();
    });
    regionInput.addEventListener("keydown", (event) => {
      if (event.key === " ") {
        // 空格在地区里没有意义，用它把查询词清空、列出全部历史地区
        event.preventDefault();
        regionInput.value = "";
        showRegions();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        pickFirst(regionSuggest, regionInput);
        return;
      }
      if (event.key === "Escape" && regionSuggest) regionSuggest.hidden = true;
    });
    regionInput.addEventListener("blur", () => {
      if (regionSuggest) regionSuggest.hidden = true;
    });

    placeInput.addEventListener("focus", showPlaces);
    placeInput.addEventListener("input", () => {
      syncLocationLabel();
      showPlaces();
      scheduleSave();
    });
    placeInput.addEventListener("keydown", (event) => {
      if (event.key === " ") {
        event.preventDefault();
        placeInput.value = "";
        showPlaces();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        pickFirst(placeSuggest, placeInput);
        return;
      }
      if (event.key === "Escape" && placeSuggest) placeSuggest.hidden = true;
    });
    placeInput.addEventListener("blur", () => {
      if (placeSuggest) placeSuggest.hidden = true;
    });

    locationToggle.addEventListener("click", () => {
      const willOpen = locationPanel.hidden;
      locationPanel.hidden = !willOpen;
      locationToggle.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) regionInput.focus();
    });

    /* ---------- 隐私开关 ---------- */

    const syncSeg = (group: HTMLElement, value: string) => {
      group.querySelectorAll<HTMLButtonElement>("button").forEach((button) => {
        const active = button.dataset.value === value;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    };

    visibleGroup.addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
      if (!button) return;
      visible = button.dataset.value ?? "PRIVATE";
      syncSeg(visibleGroup, visible);
      scheduleSave();
    });

    locationVisibleGroup.addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
      if (!button) return;
      locationVisible = button.dataset.value === "true";
      syncSeg(locationVisibleGroup, String(locationVisible));
      scheduleSave();
    });

    /* ---------- 发布时间 ---------- */

    const toLocalInput = (date: Date) => {
      const pad = (value: number) => String(value).padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
        date.getHours(),
      )}:${pad(date.getMinutes())}`;
    };

    const now = new Date();
    timeInput.value = toLocalInput(now);
    timeInput.max = toLocalInput(now);
    timeInput.addEventListener("change", scheduleSave);

    /* ---------- 恢复草稿 ---------- */

    const sanitizeInto = (html: string) => {
      // 只认自己写过的三种节点，其余一律丢掉
      const template = document.createElement("template");
      template.innerHTML = html;
      const fragment = document.createDocumentFragment();
      template.content.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          fragment.append((node.textContent ?? "").replace(PAD_CHARS, ""));
          return;
        }
        if (node.nodeName === "BR") {
          fragment.append(document.createElement("br"));
          return;
        }
        if (node.nodeName === "A") {
          const anchor = node as HTMLAnchorElement;
          const name = anchor.dataset.tag || tagNameFromHref(anchor.getAttribute("href") ?? "");
          if (name) {
            fragment.append(makeTagAnchor(name));
            return;
          }
          const href = anchor.getAttribute("href") ?? "";
          fragment.append(
            isExternalHref(href)
              ? makeLinkAnchor(anchor.textContent ?? "", href)
              : (anchor.textContent ?? ""),
          );
          return;
        }
      });
      editor.replaceChildren(fragment);
    };

    /**
     * 服务端存的正文是 <p> 段落，编辑器内部只认「文本 / a / br」三种节点。
     * 段落之间补两个 <br>：serialize() 正是按「两个换行 = 新段落」还原的，
     * 这样编辑再保存不会把段落结构压平。
     */
    const loadContentIntoEditor = (html: string) => {
      const template = document.createElement("template");
      template.innerHTML = html ?? "";
      const fragment = document.createDocumentFragment();

      const appendInline = (parent: Node) => {
        parent.childNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            fragment.append((node.textContent ?? "").replace(PAD_CHARS, ""));
            return;
          }
          if (node.nodeName === "BR") {
            fragment.append(document.createElement("br"));
            return;
          }
          if (node.nodeName === "A") {
            const anchor = node as HTMLAnchorElement;
            const name = anchor.dataset.tag || tagNameFromHref(anchor.getAttribute("href") ?? "");
            if (name) {
              fragment.append(makeTagAnchor(name));
              return;
            }
            const href = anchor.getAttribute("href") ?? "";
            fragment.append(
              isExternalHref(href)
                ? makeLinkAnchor(anchor.textContent ?? "", href)
                : (anchor.textContent ?? ""),
            );
            return;
          }
          // em / strong / code 这类行内元素退化成纯文本，编辑器不认它们
          if (node.nodeType === Node.ELEMENT_NODE) appendInline(node);
        });
      };

      const blocks = Array.from(template.content.children);
      if (blocks.length === 0) {
        appendInline(template.content);
      } else {
        blocks.forEach((block, index) => {
          if (index > 0)
            fragment.append(document.createElement("br"), document.createElement("br"));
          appendInline(block);
        });
      }
      editor.replaceChildren(fragment);
    };

    const restoreDraft = async () => {
      const draft = await readDraft().catch(() => undefined);
      if (!draft) return;

      sanitizeInto(draft.html ?? "");
      tags = Array.isArray(draft.tags) ? draft.tags : [];
      regionInput.value = draft.region ?? "";
      placeInput.value = draft.place ?? "";
      locationVisible = Boolean(draft.locationVisible);
      visible = draft.visible ?? "PRIVATE";
      if (draft.releaseTime) timeInput.value = draft.releaseTime;
      // 本地文件存的是 blob，附件库 / 外链存的是地址；两边都带 slot，按它拼回原顺序
      const restored: { slot: number; item: MediaItem }[] = [
        ...(draft.files ?? []).map((item) => ({
          slot: item.slot ?? 0,
          item: toMedia(new File([item.blob], item.name, { type: item.type })),
        })),
        ...(draft.links ?? []).map((item) => ({
          slot: item.slot ?? 0,
          item: { url: item.url, originType: item.originType || "image/*" },
        })),
      ];
      media = restored.sort((a, b) => a.slot - b.slot).map((entry) => entry.item);

      renderGrid();
      syncSeg(visibleGroup, visible);
      syncSeg(locationVisibleGroup, String(locationVisible));
      syncLocationLabel();

      if (draft.region || draft.place) {
        locationPanel.hidden = false;
        locationToggle.setAttribute("aria-expanded", "true");
      }
      setStatus("已恢复上次没写完的草稿。");
    };

    /* ---------- 编辑：复用同一个表单 ---------- */

    const setEditing = (name: string | null) => {
      editingName = name;
      submitButton.textContent = name ? "保存" : "发表";
      // 删除只在编辑既有瞬间时出现：新建状态下没有东西可删
      dangerRow.hidden = name === null;
    };

    /** 把表单退回「新建」状态。编辑完取消、或者点标题重新开一张，都走这里 */
    const resetCompose = () => {
      setEditing(null);
      editingMoment = null;
      editor.replaceChildren();
      tags = [];
      media.forEach((item) => item.file && URL.revokeObjectURL(item.url));
      media = [];
      regionInput.value = "";
      placeInput.value = "";
      locationVisible = false;
      visible = "PRIVATE";
      const now = new Date();
      timeInput.value = toLocalInput(now);
      timeInput.max = toLocalInput(now);
      renderGrid();
      syncSeg(visibleGroup, visible);
      syncSeg(locationVisibleGroup, String(locationVisible));
      syncLocationLabel();
      locationPanel.hidden = true;
      locationToggle.setAttribute("aria-expanded", "false");
      closeOverlays();
      setStatus("");
    };

    /** 读出这条瞬间并预填表单。读失败就把错误摆在状态行上，不打开空白框 */
    const openEdit = async (name: string) => {
      resetCompose();
      setEditing(name);
      setComposeOpen(true);
      setStatus("正在读取这条瞬间…");

      try {
        const response = await fetch(`${MOMENT_API}/${name}`, { credentials: "same-origin" });
        if (!response.ok) throw new Error(await describeFailure(response));
        const moment = (await response.json()) as Record<string, any>;
        editingMoment = moment;
        const spec = moment?.spec ?? {};

        loadContentIntoEditor(spec?.content?.html ?? "");
        tags = Array.isArray(spec?.tags) ? spec.tags : [];
        regionInput.value = spec?.location?.region ?? "";
        placeInput.value = spec?.location?.place ?? "";
        // 缺省按「公开」算：模板里判断的是 loc.visible != false，
        // 这里用同一个口径，否则编辑一条老瞬间会顺手把它的位置对访客藏起来
        locationVisible = spec?.location?.visible !== false;
        visible = spec?.visible ?? "PRIVATE";

        const when = spec?.releaseTime
          ? new Date(spec.releaseTime)
          : new Date(moment?.metadata?.creationTimestamp ?? Date.now());
        const now = new Date();
        if (!Number.isNaN(when.getTime())) timeInput.value = toLocalInput(when);
        timeInput.max = toLocalInput(now);

        media = (Array.isArray(spec?.content?.medium) ? spec.content.medium : [])
          .filter((item: { url?: string }) => Boolean(item?.url))
          .map((item: { url: string; originType?: string }) => ({
            url: item.url,
            originType: item.originType || "image/*",
          }));

        renderGrid();
        syncSeg(visibleGroup, visible);
        syncSeg(locationVisibleGroup, String(locationVisible));
        syncLocationLabel();
        if (regionInput.value || placeInput.value) {
          locationPanel.hidden = false;
          locationToggle.setAttribute("aria-expanded", "true");
        }
        setStatus("");
      } catch (error) {
        // 读不出来就退回新建态：留在编辑态的话，用户往空表单里写点东西再提交，
        // 会拿这份空内容把原来那条盖掉
        setEditing(null);
        setStatus(
          error instanceof Error
            ? `没能读到这条瞬间，已取消编辑。${error.message}`
            : "没能读到这条瞬间。",
          true,
        );
      }
    };

    /* 列表页是 <button>，详情页是 <a href="/moments?edit=…">。
       后者那个 href 只是没有脚本时的兜底；有脚本就拦住跳转、就地打开，
       否则点一下编辑会把人从正在读的这条瞬间上带走。 */
    document.querySelectorAll<HTMLElement>("[data-moment-edit]").forEach((element) => {
      element.addEventListener("click", (event) => {
        const name = element.dataset.momentName;
        if (!name) return;
        event.preventDefault();
        void openEdit(name);
      });
    });

    /* 兜底那条路：直接访问 /moments?edit=<name> 时把它接住。
       接住之后立刻把参数从地址栏抹掉——不然保存完回跳会再弹一次编辑，
       刷新也会重新打开。 */
    const editParam = new URLSearchParams(window.location.search).get("edit");
    if (editParam) {
      const clean = new URL(window.location.href);
      clean.searchParams.delete("edit");
      window.history.replaceState(null, "", clean.pathname + clean.search + clean.hash);
      void openEdit(editParam);
    }

    // 点标题「瞬间」= 新建：如果刚从编辑态出来，先把表单清干净
    beforeOpenCompose = () => {
      if (editingName) resetCompose();
    };

    /* ---------- 发表 / 保存 ---------- */

    const buildLocation = () => {
      const region = regionInput.value.trim();
      const place = placeInput.value.trim();
      if (!region && !place) return null;
      return { region: region || null, place: place || null, visible: locationVisible };
    };

    /* 发表 / 保存 / 删除之后要回到的地址：就是当前这一页。
       路径里带着 /page/N，查询里带着 ?tag= 之类的筛选，两者都不该被丢掉。
       ?edit= 在打开编辑时已经从地址栏抹掉了，不会自己再弹一次。 */
    const returnUrl = () => window.location.pathname + window.location.search;

    /* ---------- 发布前：把正文里提到的已有标签接上 ---------- */

    let tagCache: string[] | null = null;

    /** 全部标签（自己所有瞬间用过的），一次会话只拉一次 */
    const loadAllTags = async (): Promise<string[]> => {
      if (tagCache) return tagCache;
      try {
        const response = await fetch(MOMENT_TAGS_API, { credentials: "same-origin" });
        if (!response.ok) return [];
        const data = await response.json();
        tagCache = Array.isArray(data)
          ? data.filter((item): item is string => typeof item === "string")
          : [];
        return tagCache;
      } catch {
        return [];
      }
    };

    /**
     * 在一段文字里找标签的首次出现。
     * 中文没有词边界，只能折中：标签首尾是汉字就不卡边界，是拉丁字母
     * 就必须前后都不是字母数字，否则 Go 会命中 Google 里的 Go。
     *
     * strict 是给单字标签用的：要求前后都是标点、空白或首尾。中文单字没法
     * 判断词边界（「梦」和「梦想」里的「梦」长得一样），所以先找「单独成词」
     * 的那次，找不到再退回宽松匹配——放开单字，但不至于每次都挑中词内那个。
     */
    const firstHit = (text: string, tag: string, strict = false) => {
      const cjk = /[\u4e00-\u9fa5]/;
      const word = /[A-Za-z0-9]/;
      const headCjk = cjk.test(tag.charAt(0));
      const tailCjk = cjk.test(tag.charAt(tag.length - 1));
      const bare = (ch: string) => !ch || (!word.test(ch) && !cjk.test(ch));
      let from = 0;
      while (from <= text.length) {
        const index = text.indexOf(tag, from);
        if (index < 0) return -1;
        const before = text.charAt(index - 1);
        const after = text.charAt(index + tag.length);
        const ok = strict
          ? bare(before) && bare(after)
          : (headCjk || !word.test(before)) && (tailCjk || !word.test(after));
        if (ok) return index;
        from = index + 1;
      }
      return -1;
    };

    /**
     * 扫描正文，把已有标签的首次出现接成标签链接，并写进 spec.tags。
     * 只在「点了发布、还没真正发出去」之间跑，规则保守：
     * 最长优先、每个标签只接一次、已经在 spec.tags 里的跳过
     * （这样编辑保存时不会把用户特意删掉的链接又加回来）。
     *
     * 单字标签也接。中文单字做标签是正常需求（「梦」「春」），早先挡了一道
     * length ≥ 2，结果建了单字标签却永远接不上。代价是它可能命中词内的字，
     * 所以单字走 strict 优先，见 firstHit。
     */
    const autoLinkTags = async () => {
      const all = await loadAllTags();
      const candidates = all
        .map((name) => name.trim())
        .filter((name, index, list) => name.length > 0 && list.indexOf(name) === index)
        .sort((a, b) => b.length - a.length);
      if (!candidates.length) return;

      const used = new Set(tags);
      Array.from(editor.childNodes).forEach((child) => {
        if (child.nodeType !== Node.TEXT_NODE) return;
        const node = child as Text;
        const text = node.data;
        if (!text) return;

        const hits: { start: number; end: number; name: string }[] = [];
        candidates.forEach((name) => {
          if (used.has(name)) return;
          // 单字先找单独成词的位置，找不到再退回宽松匹配
          let index = name.length === 1 ? firstHit(text, name, true) : -1;
          if (index < 0) index = firstHit(text, name);
          // 前面紧挨 # 的，说明用户已经手打过，别再套一层
          if (index < 0 || text.charAt(index - 1) === "#") return;
          hits.push({ start: index, end: index + name.length, name });
        });
        if (!hits.length) return;

        hits.sort((a, b) => a.start - b.start || b.end - a.end);
        const kept: typeof hits = [];
        let lastEnd = -1;
        hits.forEach((hit) => {
          if (hit.start < lastEnd) return;
          kept.push(hit);
          lastEnd = hit.end;
        });

        kept
          .sort((a, b) => b.start - a.start)
          .forEach((hit) => {
            const range = document.createRange();
            range.setStart(node, hit.start);
            range.setEnd(node, hit.end);
            range.deleteContents();
            range.insertNode(makeTagAnchor(hit.name));
            used.add(hit.name);
            if (!tags.includes(hit.name)) tags.push(hit.name);
          });
      });
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submitButton.disabled) return;

      const preview = serialize();
      if (!preview.raw && media.length === 0) {
        setStatus("写点什么，或者放张图。", true);
        return;
      }

      let releaseTime: string | undefined;
      if (timeInput.value) {
        const parsed = new Date(timeInput.value);
        if (Number.isNaN(parsed.getTime())) {
          setStatus("发布时间填得不对。", true);
          return;
        }
        if (parsed.getTime() > Date.now() + 60_000) {
          setStatus("发布时间不能晚于此刻。", true);
          return;
        }
        releaseTime = parsed.toISOString();
      }

      const isEdit = editingName !== null;
      submitButton.disabled = true;
      try {
        // 顺序不能反：先把没收口的源码变成元素，扫描才不会把标签文字
        // 当成普通文本再套一层
        commitAllSyntax();
        await autoLinkTags();
        const { raw, html } = serialize();

        // 远端图片原样带回去，只有新选的文件需要上传
        const pending = media.filter((item) => item.file);
        let uploaded = 0;
        const medium: { type: string; url: string; originType: string }[] = [];
        for (const item of media) {
          if (!item.file) {
            medium.push({ type: "PHOTO", url: item.url, originType: item.originType });
            continue;
          }
          uploaded += 1;
          setStatus(
            pending.length > 1 ? `正在上传图片 ${uploaded}/${pending.length}…` : "正在上传图片…",
          );
          medium.push({
            type: "PHOTO",
            url: await uploadImage(item.file),
            originType: item.originType,
          });
        }

        setStatus(isEdit ? "正在保存…" : "正在发表…");

        const spec: Record<string, unknown> = {
          content: { raw, html, medium },
          visible,
          tags,
        };
        const location = buildLocation();
        if (releaseTime) spec.releaseTime = releaseTime;

        const response = await fetch(isEdit ? `${MOMENT_API}/${editingName}` : MOMENT_API, {
          method: isEdit ? "PUT" : "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(
            isEdit
              ? {
                  // 在原对象上改，别自己拼一个：approved / owner / resourceVersion
                  // 这些字段丢了要么瞬间变回未审核，要么并发校验失败
                  ...editingMoment,
                  spec: {
                    ...(editingMoment?.spec as Record<string, unknown> | undefined),
                    ...spec,
                    // 位置被清空时要显式写 null，否则旧值会被展开保留
                    location: location ?? null,
                  },
                }
              : {
                  apiVersion: "moment.halo.run/v1alpha1",
                  kind: "Moment",
                  // 不给 metadata.name，交给服务端按 generateName 生成
                  metadata: { generateName: "moment-" },
                  spec: location ? { ...spec, location } : spec,
                },
          ),
        });

        if (!response.ok) throw new Error(await describeFailure(response));

        if (isEdit) {
          if (publishedNote) sessionStorage.setItem("paper:moment-published", "已保存修改。");
        } else {
          await dropDraft().catch(() => {});
          if (publishedNote) {
            sessionStorage.setItem(
              "paper:moment-published",
              visible === "PUBLIC" ? "已发表一条瞬间。" : "已存下一条私有瞬间，只有你自己能看到。",
            );
          }
        }
        /* 回到「进来时那一页」：从 /moments/page/3 或带 ?tag= 的列表点发表，
           跳回首页会把阅读位置整个抹掉，看起来像是被踢出了自己刚在看的上下文。
           提示语只在有承载它的页面时才写进 sessionStorage，否则会留到下一次
           访问列表时才冒出来。 */
        window.location.href = returnUrl();
      } catch (error) {
        setStatus(
          error instanceof Error
            ? error.message
            : isEdit
              ? "保存失败，请稍后再试。"
              : "发布失败，请稍后再试。",
          true,
        );
        submitButton.disabled = false;
      }
    });

    /* ---------- 删除 ----------
       只走 UC 接口：它校验「这条是不是你自己的」，控制台接口对普通作者没权限。
       删完不能再停在详情页（那条已经不存在了），一律回列表；
       在列表页上删则留在当前这一页，位置不跳。 */
    deleteButton.addEventListener("click", async () => {
      if (!editingName) return;
      if (!window.confirm("删除后无法恢复，确定删除这条瞬间吗？")) return;

      const name = editingName;
      const fromDetail = document.querySelector(".moment-detail") !== null;
      deleteButton.disabled = true;
      submitButton.disabled = true;
      setStatus("正在删除…");
      try {
        const response = await fetch(`${MOMENT_API}/${name}`, {
          method: "DELETE",
          credentials: "same-origin",
        });
        if (!response.ok) {
          throw new Error(
            response.status === 403
              ? "当前账号没有删除这条瞬间的权限。"
              : await describeFailure(response),
          );
        }
        if (publishedNote) sessionStorage.setItem("paper:moment-published", "已删除这条瞬间。");
        window.location.href = fromDetail ? "/moments" : returnUrl();
      } catch (error) {
        deleteButton.disabled = false;
        submitButton.disabled = false;
        setStatus(error instanceof Error ? error.message : "删除失败，请稍后再试。", true);
      }
    });

    closeOverlays = () => {
      setSourceMenu(false);
      setLinkField(false);
      closeLibrary();
    };

    escapeGuard = () => {
      if (!library.hidden) {
        closeLibrary();
        return true;
      }
      if (!sourceMenu.hidden || !linkField.hidden) {
        setSourceMenu(false);
        setLinkField(false);
        return true;
      }
      return false;
    };

    let locationsRequested = false;
    ensureLocations = () => {
      if (locationsRequested) return;
      locationsRequested = true;
      void loadLocations();
    };

    renderGrid();
    void restoreDraft();
  }
}
