# 纸间 Paper · Halo 主题

单栏阅读向的 Halo 博客主题。视觉参考 [023.me](https://023.me/)：米黄纸底（`#f4edcf`）、金棕强调色（`#9c6c32`）、衬线正文，无侧栏、无卡片阴影，靠留白与字号层级组织信息。

技术栈：Halo Thymeleaf + Vite（`@halo-dev/vite-plugin-halo-theme`）+ **Tailwind CSS v4**。

## 设计令牌

所有配色与版心宽度定义在 `src/css/main.css` 的 `@theme` 中，改一处即可全站生效：

| 令牌                  | 值        | 用途                           |
| --------------------- | --------- | ------------------------------ |
| `--color-paper`       | `#f4edcf` | 页面底色                       |
| `--color-card`        | `#fff9e0` | 卡片底色                       |
| `--color-ink`         | `#322d23` | 标题 / 主文字                  |
| `--color-body`        | `#625b4d` | 首页摘要（暖褐，短句氛围）     |
| `--color-prose`       | `#2d2d2d` | 文章正文（中性深灰，长文阅读） |
| `--color-muted`       | `#786f5e` | 次要信息                       |
| `--color-line`        | `#ded4b8` | 分隔线 / 描边                  |
| `--color-accent`      | `#9c6c32` | 强调色（链接悬停、激活态）     |
| `--color-link`        | `#0c498b` | 正文内链接                     |
| `--container-panel`   | `920px`   | 页头 / 页脚版心                |
| `--container-list`    | `740px`   | 列表 / 内页版心                |
| `--container-article` | `720px`   | 文章版心                       |

因为用了 Tailwind v4 的 `@theme`，同时也会生成 `bg-paper`、`text-ink`、`border-line`、`max-w-list` 等工具类，可直接在模板中使用。

## 字体

主题内置 **京华老宋体**（`KingHwa_OldSong`），复刻参考站 https://023.me/ 的复古铅字宋风格，无需访客本地安装。

- 作者：特里王 / 活字攷古，v2.002（与参考站同版本）
- 协议：**免费商用**，允许网页嵌入与复制传播；但**禁止修改字形、禁止传播修改版文件**。它不是 OFL 这类标准开源协议，而是作者的文字声明，用作个人站点无风险；若要公开分发主题，建议把字体文件排除在仓库外，由使用者自行生成（见下）。
- 形式：由 `cn-font-split` 全量切成 **640 个 woff2 分片**（634 个唯一文件，重复内容被构建合并），每片带 `unicode-range`。浏览器只下载当前页面字符命中的分片——**首页实测 45 片 / 2.31 MB**，比参考站的 54 片 / 3.39 MB 更省。
- 代价：主题包约 28MB（`templates/` 27.9MB）。

### 只有一个字重，字重方案与参考站一致

京华只有 **400**。字重规则沿用参考站：

| 层级                                                              | 字重    | 说明                                              |
| ----------------------------------------------------------------- | ------- | ------------------------------------------------- |
| 站名 / 卡片标题 / 页面 h1 / 文章 h1 / 友链 h2 / 归档年份 / 空状态 | **600** | 京华无粗体，浏览器**合成伪粗**                    |
| 正文内小标题 `.prose h1~h6`                                       | **400** | 与参考站一致，只靠字号（25/21px 对正文 18px）区分 |
| 正文 `<strong>`                                                   | **600** | 同上，合成伪粗。18px 下几乎无损，且符合读者预期   |
| 日期 / 分页 / 页脚 / 角标（`.post-pin`）/ 表头（`.prose th`）     | 400–600 | 无衬线系统字体，有**真粗体**，不涉及合成          |

关于伪粗：它会把宋体「横细竖粗」的对比压平，大字号下能看出笔画发闷。曾试过全部改 400、靠字号和字距补层次，但 20–26px 的卡片标题对 15px 摘要只差 1.5 倍，400 时层次压不住正文——所以最终回到参考站的方案，接受伪粗。

注意：**不要给 `body` 加 `font-synthesis-weight: none`**，那会连参考站风格的标题加粗一起禁掉。

### 重新生成字体分片

源 TTF 不入库（36MB，且协议不允许再分发字体文件）。拿到字体后：

```bash
# 京华老宋体由作者通过微信公众号发布，放到 assets/fonts/ 下
pnpm fonts:build assets/fonts/KingHwa_OldSong.ttf
```

产物落在 `src/fonts/kinghwa/`（`result.css` + woff2），由 `src/js/main.ts` 引入。脚本会自动校验 CSS 引用与实际分片是否一一对应。

不想要内置字体时：删掉 `main.ts` 里的 `import "../fonts/kinghwa/result.css";`，字体栈会自动回退到 `Source Han Serif SC` → `Songti SC` → `SimSun`。

字体栈顺序有一个坑：**中文衬线必须排在 `Georgia` 这类只有拉丁的字体之前**。Georgia 没有汉字字形，若排在前面，拉丁字符会命中 Georgia、汉字回落宋体，一行里出现两种字族——这也是本主题最终把 Georgia 整个删掉的原因。

## 目录结构

```
src/
├── css/main.css          # 设计令牌 + 组件层 + 正文排版
├── js/main.ts            # 导航高亮等交互（并引入 CSS）
├── partials/
│   ├── layout.html       # 全站骨架：head / 页头 / 页脚
│   ├── post-card.html    # 首页与归档共用的文章卡片
│   ├── moment-media.html # 瞬间的图片 / 视频 / 音频版式
│   ├── moment-compose.html # 瞬间发布 / 编辑覆盖层（列表页与详情页共用）
│   └── pagination.html   # 分页
├── index.html            # 首页
├── post.html             # 文章详情
├── page.html             # 独立页面（关于、订阅等）
├── archives.html         # 归档（按年分组）
├── categories.html       # 分类集合（书目录式索引）
├── category.html         # 分类归档
├── tags.html             # 标签集合（字号随篇数浮动的云）
├── tag.html              # 标签归档
├── author.html           # 作者归档
├── moments.html          # 瞬间列表（需安装 plugin-moments）
├── moment.html           # 瞬间详情（需安装 plugin-moments）
├── moment-hidden.html    # 超范围 / 已删除的瞬间（插件渲染，404）
├── links.html            # 友链（自定义页面模板）
└── error/404.html        # 404
preview/                  # 静态设计预览，不参与构建
```

`templates/` 是构建产物，Halo 只读取它，**不要手改**。

## 页面清单

| 路由                 | 模板              | 说明                           |
| -------------------- | ----------------- | ------------------------------ |
| `/`                  | `index.html`      | 文章流                         |
| `/archives/{slug}`   | `post.html`       | 文章详情                       |
| `/archives`          | `archives.html`   | 按年归档                       |
| `/categories`        | `categories.html` | 分类索引                       |
| `/categories/{slug}` | `category.html`   | 分类下的文章                   |
| `/tags`              | `tags.html`       | 标签云                         |
| `/tags/{slug}`       | `tag.html`        | 标签下的文章                   |
| `/authors/{name}`    | `author.html`     | 作者归档                       |
| `/moments`           | `moments.html`    | 瞬间列表，见下                 |
| `/moments/{name}`    | `moment.html`     | 单条瞬间                       |
| `/links`             | `links.html`      | 友链，由「链接」插件提供，见下 |
| `/{slug}`            | `page.html`       | 独立页面                       |

### 列表页的变量是「列表」，不是分页对象

`/categories` 的 `categories` 是 `List<CategoryTreeVo>`，`/tags` 的 `tags` 是 `List<TagVo>`——**都不是分页结果**，没有 `total` / `items` / `hasPrevious()` / `nextUrl`。

按分页对象写会直接 500（`SpelEvaluationException: Property or field 'total' cannot be found`）。正确写法：

```html
<p th:text="|共 ${#lists.size(tags)} 个标签|"></p>
<div th:each="tag : ${tags}">…</div>
```

只有 `/`、`/archives`、`/categories/{slug}`、`/tags/{slug}`、`/authors/{name}`、`/moments` 这些才是 `UrlContextListResult`（有 `items` / `total` / `hasNext()`）。

### 分类页：只做书目式索引

`/categories` 是「序号 + 名称 + 描述 + 子分类」的一行一条，`/categories/{slug}` 是文章列表加一个「← 全部分类」的返回入口。

**不画分隔线、不做 hover 底色、不显示篇数。** 试过「名称 ……… 12 篇」的书目录排法和 chip 筛选条，结论都是冗余：分类本来就没几个，篇数点进去立刻就能看到；线条和色块在这么短的列表里只会制造噪音。真正有用的是「这个分类讲什么」和「下面有哪些子分类」，靠留白区分条目就够了。

### 文章页：分类与阅读数默认收起

标题下面那行只留日期。分类和阅读数对「读这篇文章」没有帮助，但偶尔要核对，所以做成**点日期展开**：

- 折叠状态用 `hidden` 属性表达，不靠 CSS 类。这样脚本没加载时用户看到的只是「没有这两项」，而不是一条空白或一个点了没反应的按钮。
- 按钮带 `aria-expanded` / `aria-controls`，展开时日期变赭石色、title 改成「隐藏分类与阅读数」。
- 分类和阅读数都没有时，日期退化成纯 `<time>`，不渲染按钮。
- 阅读数后面跟一个「编辑」入口（铅笔图标 + 文字），跳 `/console/posts/editor?name=...&returnToView=true`。它挂 `sec:authorize="!isAnonymous()"`，未登录时整个 `<a>` 都不渲染，不会留下一个空位；`returnToView=true` 让 console 保存后能回到这篇文章，`target="_blank"` 是为了不把正在读的页面顶掉。

页面底部同理做了减法：**标签区和上下篇导航都不画上边框**，`.post-nav` 也不留 `padding-top`。正文、标签、翻页三块靠留白分隔，加线只会把本来就短的一页切得零碎。

标签和上下篇都可以在「主题设置 → 基础」里关掉（`show_tags` / `show_post_nav`）。判断写成 `${theme.config.basic?.show_tags != false}`——设置项从未保存过时取到的是 null，用 `!= false` 才能让「没配过」默认等于「显示」。

### 导航高亮的例外

`/archives/{slug}`（文章详情）与 `/archives`（归档）共享前缀。按前缀匹配的话，读文章会把「归档」点亮——这是错的。

处理方式：文章模板的根元素带 `data-page="post"`，`main.ts` 检测到它时只做精确匹配，不做前缀匹配。新增同类页面（如瞬间详情）时，若它的上级菜单不该高亮，加上同样的标记即可。

回归测试：`pnpm test:nav`（需要先 `pnpm build-only`，它直接加载构建产物里的 JS）。

### 瞬间页

`moments.html` / `moment.html` 由 [plugin-moments](https://github.com/halo-sigs/plugin-moments) 调用：插件提供 `/moments` 与 `/moments/{name}` 两个路由，按模板名找主题里的文件。**不装插件时这两个模板不会被用到**，也不会报错。

> 位置（`spec.location`）是本仓库配套的 **fork 版插件**新增的字段，官方版没有。见文末「位置字段与插件 fork」。

模板变量：

| 页面           | 变量                                                                                  |
| -------------- | ------------------------------------------------------------------------------------- |
| `moments.html` | `moments`（`UrlContextListResult<MomentVo>`）、`tags`（`List<MomentTagVo>`）、`title` |
| `moment.html`  | `moment`（`MomentVo`）、`title`                                                       |

几条实现约定：

- 时间取 `spec.releaseTime`，为空时回退 `metadata.creationTimestamp`（前者可选，后者必有）。
- `MomentVo` **没有** `status.permalink`，详情链接只能拼 `/moments/{metadata.name}`。
- 媒体按 `type.name` 分四种：`PHOTO` / `VIDEO` / `AUDIO` / `POST`。前三种直接渲染，`POST` 只有 URL 没有标题，所以渲染成「引用文章」链接。
- **两级点击**：点「日期」→ 整页所有瞬间一起显示 / 收起**时分、评论气泡、编辑入口**（全局开关，不是单条）；时分出现后，点「时分」→ 进这条瞬间的详情页。
  - 做成全局而不是单条，是因为单条各开各的会显得零碎，读者多半是想整体扫一眼「都是什么时候发的」。
  - 日期**刻意不给任何可点击暗示**：没有下划线、没有 hover 变色、`cursor` 保持默认。这个开关是给自己用的，不需要告诉读者这里能点。
  - 时分是 `<button>` 的**兄弟节点**（`<span class="moment-when">` 里并排放 `<button class="moment-time">` 和 `<a class="moment-clock">`），**不能**做成子节点：子节点上的点击会冒泡到日期的 handler，先把时分收起来，链接就永远点不到。
  - 开关状态挂在 `<html>` 的 `is-showing-moment-clock` 类上，CSS 据此统一显示 `.moment-clock` / `.moment-comment-toggle` / `.moment-edit`；JS 只翻这个类，并同步所有按钮的 `aria-pressed`。
  - **时分和编辑入口只给登录用户**：两者都挂 `sec:authorize="!isAnonymous()"`，未登录时根本不渲染——访客既不需要精确到分的时间，也没有东西可编辑。
- **非公开瞬间**在日期后面跟一枚「私有 / 内部」标记：`spec.visible.toString() != 'PUBLIC'` 即显示，用 `toString()` 比较是因为 `visible` 是枚举，直接和字符串 `==` 永远为 false。抬头里那枚标记去掉了描边（日期是一行小字，旁边挂个带框胶囊会抢注意力）。
- 顶部不放标签云——标签一多就成灾。只有从 `?tag=` / `?region=` / `?place=` 进来时才显示当前筛选条件和一个「显示全部」的出口，避免筛完出不去。

#### 每条瞬间的四层结构

一条瞬间自上而下四层：**日期抬头 → 正文 → 媒体 → 页脚**。

```
2026-11-09 21:04   🔒 私有
把书桌收拾干净之后，坐下来写了三百字。……

◎ 杭州市 · 西湖区某公司    # 日常  # 写作    💬 3   ✎
```

- **日期在最上面，不在右下角。** 瞬间是流水账，先看「什么时候」再读内容才顺；而且时间轴上的那个节点正好落在日期这一行，等于给节点配了个刻度。
- **页脚三样东西全部左对齐连成一串**：位置（何地）· 标签（何题）· 评论与编辑（动作）。谁都不靠 `margin-left: auto` 推到远端——三样都是 12px 小字，被大片空白隔开就成了互不相干的碎片。
- 页脚用 `align-items: center` 而不是 `baseline`：位置和评论里各有一个 12px 图标，而 inline-flex 的基线取的是**首个 flex 项（图标）的下边缘**，用 baseline 会让这两块整体抬高近 2px，和纯文字的标签错开一条线。
- 「私有 / 内部」的**文字在窄屏也保留**。它原来在右下角那簇图标里，窄屏挤不下才只留锁图标；现在跟日期单独一行，多两个字完全放得开。

#### 评论：默认连气泡都不显示

列表页不预渲染 N 个评论区——那样首屏要等 N 次组件初始化。气泡只带数量，点开时才动态 `import()` 评论组件：

```js
const { init } = await import("/plugins/PluginCommentWidget/assets/static/comment-widget.js");
init("#moment-comments-xxx", { group: "moment.halo.run", kind: "Moment", name: "moment-xxx" });
```

ES module 只会真正加载一次，后续每条瞬间共用。`haloCommentEnabled` 为 false 时气泡整个不渲染。

**气泡默认是 `display: none`**：大多数瞬间一条评论都没有，行尾挂个「0」纯属碍眼。点日期时 `<html>` 挂上 `is-showing-moment-clock`，气泡才和时分一起出现——两者都是「点开之后才关心」的东西，同进同退才不显得突兀。

**数量不能写在模板里**。主题模型给的是原始 `Moment` 扩展，它**没有 `stats` 字段**——`stats` 只挂在 API 层的 `ListedMoment` / `MomentVo` 上。模板里写 `${moment.stats.totalComment}` 会抛 `Property 'stats' cannot be found`，而 Halo 是流式渲染，异常发生时响应头已经发出去了，浏览器拿到的是**一个空白页**（不是 500 错误页，比报错更难查）。

所以气泡里的数字由脚本补，而且**懒加载**——第一次展开时才去问，不在页面加载时预取（气泡本来就不显示，为一个看不见的东西打 N 个请求不值当）：

```js
GET /apis/api.halo.run/v1alpha1/comments?group=moment.halo.run&kind=Moment&name=<name>&page=1&size=1
// 只取返回里的 total
```

一页 10 条就是 10 个很小的 GET，用 3 个并发跑；任何一条失败就安静地不显示数字，气泡本身照常能点开。0 条时不显示数字，只留图标。

#### 查询参数：`param` 的两个坑

**① 不存在的参数不是 `null`，是空集合。** Halo 里 `${param.tag != null}` 恒为 `true`，紧接着 `${param.tag[0]}` 就抛：

```
EL1025E: The collection has '0' elements, index '0' is invalid
```

而 Halo 是 WebFlux **流式渲染**，异常发生时响应头已经发出，客户端拿到的不是 500 错误页，而是**一个空白页**（日志里那句 `ServerHttpResponse already committed (200 OK)`）。这个坑在本主题里踩了两次：发布页的 `${param.compose != null}` 恒真把列表整块盖掉，筛选参数的 `!= null` 又把列表打成白页。

正确写法是 `#lists.isEmpty()`——`param` 的值类型是 `List<String>`，这个正好对得上：

```html
th:with=" tagParam=${#lists.isEmpty(param.tag) or param.tag[0] == '' ? null : param.tag[0]},
regionParam=${#lists.isEmpty(param.region) or param.region[0] == '' ? null : param.region[0]},
placeParam=${#lists.isEmpty(param.place) or param.place[0] == '' ? null : param.place[0]},
hasLocationFilter=${regionParam != null or placeParam != null}"
```

`or` 是短路的，空集合时 `param.tag[0]` 根本不会被求值；`?tag=`（空串）也挡掉了，否则筛选条会冒出一个空的筛选项。

**页码不要在模板里解析。** `#numbers` 只做格式化（`formatInteger` / `formatDecimal` / `formatCurrency` / `formatPercent` / `sequence`），**没有 `toInteger`**，写 `#numbers.toInteger(...)` 会抛 `EL1004E`。直接借 Halo 注入的 `moments.page`——它是 `ListResult` 上的 `int`，和同样能用的 `moments.total` 是同一个对象：

```html
view=${hasLocationFilter ? momentFinder.list({ page: moments.page, size: 10, region: regionParam,
place: placeParam }) : moments}
```

`momentFinder.list(Map)` 内部是 `JsonUtils.mapToObject(map, MomentQuery)`（Jackson 转 POJO），所以 map 里必须放**已经是对应类型**的值，不要塞字符串指望它转。

**② 模板里读错字段 = 空白页，不是 500。** 同一个原因。`Moment` 扩展没有 `stats`（只有 API 层的 `ListedMoment` / `MomentVo` 有），写 `moment.stats.totalComment` 一样是白页。

#### 位置筛选：文字筛「模糊」，图标筛「精确」

URL 是 `/moments?region=杭州市`、`/moments?place=西湖区某公司`，或两者同时给。走的是插件新增的**字段索引**，不碰标签：

| 点哪里         | 请求                  | 用在哪                                           |
| -------------- | --------------------- | ------------------------------------------------ |
| `杭州市`       | `?region=杭州市`      | 一个地区的全部瞬间                               |
| `西湖区某公司` | `?place=西湖区某公司` | **跨地区**找同名地点（比如「各地区的万达广场」） |
| `◎` 定位图标   | `?region=…&place=…`   | 精确到「这个地区的这个地点」                     |

地点文字刻意只筛地点，不把 region 一起带上：大多数时候要的是模糊匹配，精确反而会漏。图标才是精确入口，所以它必须看得出可点（hover 变赭石，`title` 说明范围），并用 `margin: -4px; padding: 4px` 把 12px 的图标撑成 20×20 的命中区，不影响这一行的排布。

```html
<th:block
  th:with="view=${hasLocationFilter
  ? momentFinder.list({ page: moments.page, size: 10, region: regionParam, place: placeParam })
  : moments}"
></th:block>
```

- `momentFinder.list(Map)` 在模板里返回的是**已经解析好的 `ListResult`**，不是 `Mono`——Halo 的 Finder 代理会解包，所以能直接 `view.items` / `view.page`。
- map 字面量按 Halo 文档的写法 `{ page: 1 }`（键不带引号），**不要**写成 SpEL 的 `{'page': 1}`。
- 筛选结果没有 `prevUrl` / `nextUrl`，分页链接要自己拼，且必须是路径式 `/moments/page/N`（见下一节）。
- `?tag=` 与位置筛选同时给时，map 里要补 `tagName: tagParam`：走 finder 后 `view` 整个换成了 finder 的结果，插件原本在 `moments` 上做的标签筛选就不在了，翻到下一页标签条件会丢。
- 两个位置参数都为空时不调用 finder，直接用 Halo 注入的 `moments`，省一次查询。

#### 翻页 URL 是路径式，不是 `?page=`

`plugin-moments` 的 `MomentRouter` 只注册了两个列表路由：`GET("/moments")` 和 `GET("/moments/page/{page:\d+}")`；`pageNumInPathVariable()` 只从**路径变量**取页码，`request.queryParam("page")` 根本没读。所以 `/moments?page=2` 会被当成第 1 页返回——表现是「下一页」点了没反应、页码一直停在 `1 / N`、`hasNext()` 恒为真。

主题里其他列表页（`/`、`/archives`、`/tags/{slug}` …）用的是 Halo 注入的 `posts.prevUrl` / `posts.nextUrl`，瞬间页同理：

| 场景                     | `view` 是什么                            | 分页链接                                                                                           |
| ------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 无位置筛选（含 `?tag=`） | `moments`（`UrlContextListResult`）      | `@{${moments.prevUrl}}` / `@{${moments.nextUrl}}`，插件已拼好 `/moments/page/N` 并自动带上 `?tag=` |
| `?region=` / `?place=`   | `momentFinder.list(Map)` 的 `ListResult` | 自己拼 `@{/moments/page/{p}(p=${view.page ± 1}, tag=..., region=..., place=...)}`                  |

筛选结果没有 `prevUrl` / `nextUrl`，且筛选后的 `totalPages` 与全量不同，不能拿 `moments.nextUrl` 顶替——必须按 `view.page` 自己算，并把筛选参数一起带到下一页。

`{p}` 是 Thymeleaf 的路径变量占位：同名参数会填进路径、不会再出现在 query 里（`@{/order/{id}/details(id=3,action='show_all')}` → `/order/3/details?action=show_all`）。值为 `null` 的参数 Thymeleaf 会输出成无值参数（如 `?tag`），Halo 当空串处理，模板里的 `#lists.isEmpty` / `== ''` 都会挡掉，不影响筛选。

#### 未登录展示范围（`viewScope`）

插件设置里可以给未登录访客设一个可见范围（不限制 / 最近 N 条 / 某日期之后 / 最近 x 天·月·年）。范围是**读取时派生**的，不改写 `spec.visible`，所以改设置立刻生效、也不会污染数据。主题侧只有两处要配合：

| 位置         | 做法                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| 列表最后一页 | `viewScope.restricted` 且 `not view.hasNext()` 时，在分页下面补一行「作者只展示最近 N 条瞬间 · 更早的不再对外展示」 |
| 详情页       | 插件在超范围（或已删除）时渲染 `templates/moment-hidden.html`，状态码 404，主题提供同名文件即可覆盖                 |

**提示为什么必须放在最后一页**：列表的 `total` 已经按范围收敛，访客翻到底看不到任何「还有更多」的暗示，不补这一行就会误以为作者只写过这些。`viewScope.restricted` 对登录用户恒为 `false`，作者自己永远看不到这句；`viewScope` 为 `null` 时整块不输出。

`moment-hidden.html` 不另起炉灶：仍走 `layout`，内层仍用 `.moment-detail` 的栏宽与留白，只把正文换成一句提示——站点导航、页脚、字号都不变，读者不会觉得自己被弹出了站点。受限时把 `viewScope.text` 原样说出来（读者才知道不是坏了，是作者设了限）；非受限（多半是已删除）则说「它可能已经被删除了」。

#### 图片布局（1–9 张）

按朋友圈的方式排：**网格总宽固定，只改列数**，所以左边缘永远对齐，条目之间不会跳来跳去。

| 张数 | 排法                         | 单元格（桌面 / 移动） |
| ---- | ---------------------------- | --------------------- |
| 1    | 不裁切，按原比例，限高 420px | 560×420 上限 / 容器宽 |
| 2    | 2 列                         | 214 / 158             |
| 3    | 3 列                         | 141 / 103             |
| 4    | 2×2                          | 214 / 158             |
| 5    | 3 + 2                        | 141 / 103             |
| 6–9  | 3 列铺满                     | 141 / 103             |

单图走 `width: auto` 而不是 `width: 100%`：后者会把图片拉伸到容器宽，比例一坏就在两侧留下空条。桌面下单图比多图网格宽（560 vs 432），是故意的——只有一张时应该给足信息量。

共用片段在 `partials/moment-media.html`，`moments.html` 与 `moment.html` 都 `<include src="moment-media.html">`。片段里用 `content.medium.?[type.name == 'PHOTO']` 先把图片筛出来，再按 `#lists.size(photos)` 输出 `is-N` 类。

#### 详情页的页脚

标签和编辑入口都不在顶部：和列表页一样落在正文 / 图片之后那一行（位置 · 标签 · 编辑）。列表页这一行要「点日期才出现」，详情页没有那一层，所以编辑入口常亮——`.moment-detail .moment-edit { display: inline-flex }` 覆盖掉 `.moment-edit` 的 `display: none`。两处共用同一套 class 和同一个行序，读者不会觉得是两套东西。

#### 详情页评论

评论主体不是文章，而是瞬间本身：插件实现了 `CommentSubject<Moment>`，所以 group 是 **`moment.halo.run`**（不是 `content.halo.run`），kind 是 `Moment`。

```html
<div class="moment-detail-comments" th:if="${haloCommentEnabled}">
  <halo:comment group="moment.halo.run" kind="Moment" th:attr="name=${moment.metadata.name}" />
</div>
```

`haloCommentEnabled` 由 Halo 注入，没装评论插件时整块不渲染。样式上**不加分隔线**，只留 44px 上边距，和文章页评论区保持一致。

#### 前台发布页（点「瞬间」弹出的全屏层）

**它不是一个页面，就是一层全屏悬浮层**：`position: fixed; inset: 0; z-index: 60`，盖在列表上面。列表始终正常渲染，从头到尾没有被隐藏过——所以这里**没有任何「页面互斥」逻辑**，也不需要路由、URL 参数或服务端判断。

开关只有一次点击：

```js
document.querySelectorAll("[data-compose-open]").forEach((link) =>
  link.addEventListener("click", (e) => {
    e.preventDefault(); // href 只是 no-JS 兜底
    document.documentElement.classList.add("is-compose-open");
  }),
);
```

```css
.compose-page {
  display: none;
}
html.is-compose-open .compose-page {
  display: block;
}
```

「取消」和 `Esc` 走同一个 class 的反向操作，都不刷新页面，草稿和滚动位置都还在。`href` 指向 `/moments` 只为「没登录 / JS 没跑起来」时兜底。

登录与否由 `sec:authorize="!isAnonymous()"` 管：未登录时这层整个不渲染，点标题就是普通链接，落到列表上。

> **历史教训**：这里最初是用 `${param.compose != null}` + 列表挂 `th:unless` 做的，结果是列表被整块跳过、页面看起来只有发表界面。绕这一圈的起因是我想让「刷新后还停在发布页」，于是引入了 `?compose=1`——**为了一个没人要求的需求，引入了整条服务端判断链路**，还踩了 `param` 返回空集合的坑（见下）。悬浮层本来就不该和服务端状态有关系。

布局照朋友圈，六行：

| 行  | 内容                                                                     |
| --- | ------------------------------------------------------------------------ |
| 1   | 取消 / 发表（吸顶）                                                      |
| 2   | 正文（`contenteditable`）                                                |
| 3   | 九宫格相册，可拖动排序，最多 9 张；「+」里有本地 / 附件库 / 外链三个来源 |
| 4   | 所在位置：地区 / 地点两个输入框，各自带补全                              |
| 5   | 隐私：位置是否公开、这条瞬间是否公开，**都默认私密**                     |
| 6   | 发布时间，最晚到此刻                                                     |

**正文为什么是 `contenteditable` 而不是 `textarea`**：确定标签时要把 `#标签` 就地换成 `<a>`，`textarea` 只能存纯文本做不到。代价是 DOM 结构要自己约束——只允许「文本 / `<a data-tag>` / `<a data-link>` / `<br>`」四种节点，回车和粘贴都由脚本接管，序列化时按这个约定走，不需要解析任意 HTML。

**两条行内语法**：标签和链接共用同一层「光标前是什么」的判断，终止符不同。

|      | 输入                    | 终止符             | 渲染成                                                                             |
| ---- | ----------------------- | ------------------ | ---------------------------------------------------------------------------------- |
| 标签 | `#日常`                 | 空格（**被吃掉**） | `<a data-tag="日常">日常</a>`                                                      |
| 链接 | `[这个视频](https://…)` | 右括号自己收口     | `<a data-link="1" href="…" target="_blank" rel="noopener noreferrer">这个视频</a>` |

标签的空格是语法的一部分，不是内容，所以提交时一并删掉；删完原地垫一个零宽字符（`\u200b`），否则光标没有文本节点可停，接着打的字会被浏览器塞进 `<a>` 里。链接后面的空格属于正文，原样保留——`[a](u) 你好` 里的空格不能被吃掉。

**标签的完整流程**：

1. 输入 `#` → 请求 `GET /apis/uc.api.moment.halo.run/v1alpha1/tags?name=` 拉全部标签；继续输入字符 → 同一个接口做 `containsIgnoreCase` 模糊匹配。没有匹配就不弹候选。
2. 点候选 → 把光标前的 `#查询词` 替换成 `#完整标签`，**此时还不算确定**。
3. 打空格 → 两个事件同时发生：正文里的 `#标签` 换成 `<a class="tag" href="/moments?tag=...">`，同时把标签名写进 `spec.tags`。只补一个会出现「正文有链接但筛选查不到」或反过来的情况。

**标签链接的文本不带井号**：`#` 是输入时的语法标记，确定之后它在句子里就是个多余的符号（列表页的标签仍然显示 `# 日常`，那里是标签区不是正文）。所以 `<a>` 的 `textContent` 是纯标签名，`serialize()` 写出去的 `raw` / `html` 也一样，编辑再保存不会两边不一致。

**链接的输入方式**：打 `[` 会弹一个只有单条的候选 `[文字](链接)`，点它插入空模板 `[]()`，光标落在方括号里。之后 `]`、`(`、`)` 三处都做了**自动跳过**——模板里已经写好了这些符号，用户再打一遍时跨过去，于是「打文字 → `]` → `(` → 网址 → `)` → 空格」是一条连贯的输入流。手打完整语法也照样认。

**点一下就改**：正文里的标签和链接都是 `contenteditable="false"` 的原子，点击时还原成源码（`#日常 ` / `[文字](https://…)`），光标落在末尾；光标一离开就变回元素。用 `pointerdown` 而不是 `click`，否则 `<a>` 会真的跳转。这一层是纯视图变换，不写库——源码是渲染形态的投影，不需要额外存。

**发布前自动关联已有标签**：点「发表」之后、真正发出去之前，扫一遍正文，把**已有标签的首次出现**接成标签链接并并入 `spec.tags`。词表来自 `GET .../tags`（不带 `name`），即自己所有瞬间用过的标签。规则刻意保守：长度 ≥ 2、最长优先（`日常生活` 优先于 `日常`）、每个标签只接一次、已经在 `spec.tags` 里的跳过（否则编辑保存会把用户特意删掉的链接又加回来）、前面粘着字母数字或 `#` 的不认（`Google` 里的 `Go`、URL 的 `#fragment`）。

**`class="tag"` 不能省**：插件控制台保存前会跑 `queryEditorTags()`，只认 `a.tag`，然后把 `spec.tags` **整个覆盖**。缺这个类，在控制台打开一条主题发的瞬间、点保存，标签就被清空了。

> 中文输入法组合态（`isComposing`）里空格和回车属于输入法，脚本直接让行，否则选词会被吞掉。标签的提交判断挂在 `input` 和 `compositionend` 上而不是 `keydown`——Android 输入法在组合态里所有按键都报 `keyCode 229`，`keydown` 根本拿不到空格，这是标签在手机上失效的根因。光标上下文还做了跨文本节点读取：输入法常把 `#` 和后面的名字拆进两个节点，只看当前节点会漏。

**位置的补全数据**：没有独立接口，从 `GET /apis/uc.api.moment.halo.run/v1alpha1/moments?page=1&size=100`（当前用户自己的瞬间）里提取 `spec.location.region` / `.place` 去重。拿不到就只是没有建议，手填照样能用。地区输入框里打空格会把查询词清空、列出全部历史地区。

#### 图片的三个来源

九宫格的「+」不直接开文件选择器，而是弹一个三选一：**上传 / 附件库 / 外链**。

| 来源   | 交互                                     | 落进 `media` 的形态                                |
| ------ | ---------------------------------------- | -------------------------------------------------- |
| 上传   | 直接调起系统文件选择器，多选             | `{ url: blob:, file, originType }`，提交时才上传   |
| 附件库 | 模态弹层，多选 + 翻页 + 「确定」批量加入 | `{ url: status.permalink, originType: "image/*" }` |
| 外链   | 就地展开一行输入框 + 「加入」            | `{ url, originType: "image/*" }`                   |

**为什么三个来源要收在「+」里**：图片是九宫格的属性，不是这条瞬间的元信息。放到位置/隐私/时间下面的话，移动端勾选时九宫格已经在视口外，看不见「刚才那张进没进去」，得额外做已选计数和自动回滚，全是补丁。

几个不能省的细节：

- **「+」是 `<button>` 不是 `<label>`。** 原来 `<label>` 里包着 file input，点 label 内任何位置都会激活它；一旦塞进菜单，点「附件库」会连系统文件选择器一起弹出来。
- **菜单不能放进 `.compose-add` 里。** 那个格子为了裁图片圆角写了 `overflow: hidden`，菜单会被一起裁掉。它挂在 `.compose-field--media`（`position: relative`）上绝对定位，跟着覆盖层一起滚，不需要监听 scroll 重算位置。
- **附件库用「确定」批量提交，不是「选中即加入」。** 它是模态的，九宫格本来就被遮住，实时反馈没有意义；批量提交还能让多选有意义。
- **附件库只让服务端翻页，筛图和排序在客户端做。** 这个接口的 `accepts`（按 `mediaType` 前缀筛）和 `sort` 实测不生效，带上还可能直接报错，所以请求里只有 `page` / `size`；拿回来按 `spec.mediaType` 留 `image/` 开头的，再按 `metadata.creationTimestamp` 倒序。代价是一页里混了非图片附件时会少于 12 张，极端情况下整页被非图片占满——那时面板给的是「这一页没有图片，翻一页看看」，不当成「库是空的」。
- **已选状态跨页保留。** 存在一个 `Set<url>` 里而不是 DOM 上，否则翻到第二页，第一页选的图就全丢了。
- **去重**：已经在九宫格里的附件显示「已加入」、变淡、点不动，避免同一个 URL 占两格。
- **外链必须先预加载**。`new Image()` 的 `onload` 之后才放进九宫格——贴错的地址不该在九宫格里留一个破图，发表后前台也是破图。只接受 `http(s)://`。
- **外链直接存 URL，不走 `upload-from-url` 转存。** 外链的语义就是「不占我的存储」；转存后它和本地上传变成同一件事，还多两个失败点（UC 存储策略没配会抛 `settingsMissing`、防盗链会让服务端抓不到）。代价是对方图床挂了图就没了。

**草稿**：文字、标签、位置、隐私、发布时间和**图片**都存在 IndexedDB（库名 `paper-moments`）。图片是 `File`，localStorage 只能存字符串、转 base64 很快超 5MB；IndexedDB 能直接存 `Blob`。附件库和外链来的图只有地址，单独存在 `links` 里，两边都带 `slot` 记位置，恢复时按 `slot` 排序拼回原顺序。输入停 600ms 后自动保存，进入发布页时自动恢复并提示「已恢复上次没写完的草稿」，发表成功后清掉。

**接口用的是「个人中心」的 UC 系列，不是控制台接口**：

| 用途               | 端点                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| 发布瞬间           | `POST /apis/uc.api.moment.halo.run/v1alpha1/moments`                                                       |
| 读取单条（编辑用） | `GET /apis/uc.api.moment.halo.run/v1alpha1/moments/{name}`                                                 |
| 保存修改           | `PUT /apis/uc.api.moment.halo.run/v1alpha1/moments/{name}`                                                 |
| 删除               | `DELETE /apis/uc.api.moment.halo.run/v1alpha1/moments/{name}`                                              |
| 标签补全           | `GET /apis/uc.api.moment.halo.run/v1alpha1/tags?name=`                                                     |
| 上传图片           | `POST /apis/uc.api.storage.halo.run/v1alpha1/attachments/-/upload`（multipart，字段名 `file`）             |
| 查图片地址         | `GET /apis/uc.api.storage.halo.run/v1alpha1/attachments`（`fieldSelector=metadata.name=...`）              |
| 附件库列表         | `GET /apis/uc.api.storage.halo.run/v1alpha1/attachments?page=&size=12`（**只翻页**，筛图与排序在客户端做） |

- **为什么不用控制台接口**：控制台要 `plugin:moments:manage` 权限，主题端拿不到；UC 接口只要求「已登录」，`owner` / `approved` 由服务端写入。
- **不需要 CSRF 令牌**：Halo 的 `CsrfConfigurer` 把 `/api/**`、`/apis/**` 排除在 CSRF 保护之外，只有页面表单提交才校验。
- **图片地址是异步算出来的**：上传接口返回的 `status.permalink` 可能还是空的，要等 reconciler。拿到 `metadata.name` 后按名字轮询，最多约 5 秒。
- **发表后回到「进来时那一页」，不是回首页**：覆盖层是挂在当前页上的，读者可能正翻在 `/moments/page/3`，也可能带着 `?tag=日常`。提交完一律 `window.location.href = pathname + search`，位置不跳。私有瞬间不进公开列表，刷新后页面上看不出变化，容易被当成失败，所以再用 `sessionStorage` 带一句话回去，在标题下显示。
- **自定义发布时间**：`create()` 只在 `releaseTime` 为 null 时填当前时间，客户端传的值会被保留。前端限制最晚到此刻——列表按 `releaseTime` 倒序，未来时间会把瞬间顶到最前面并立刻公开。

#### 前台编辑瞬间：同一个表单，换一种提交方式

编辑**不是另一个界面**，就是复用上面这层覆盖层：点瞬间页脚里的铅笔（和评论气泡一样，点日期后才出现，且只给登录用户看）→ 读出这条瞬间 → 预填 → 提交时换成 `PUT`。

覆盖层本身抽在 `partials/moment-compose.html`，`moments.html` 与 `moment.html` 都 `<include>` 同一份。详情页的铅笔因此可以**就地打开**，不用先跳回列表——那正是这一版要消掉的割裂感。详情页上它是 `<a href="/moments?edit=<name>">`（没有脚本时的兜底），脚本会 `preventDefault()` 拦住跳转；直接访问带 `?edit=` 的列表页时，脚本接住参数后立刻用 `replaceState` 把参数抹掉，否则保存回跳会再弹一次。

三个不能省的细节：

1. **预填时要把 `<p>` 段落拆回编辑器的节点模型。** 服务端存的是 `<p>第一段</p><p>第二段</p>`，而编辑器内部只认「文本 / `<a data-tag>` / `<a data-link>` / `<br>`」。段落之间补两个 `<br>`——`serialize()` 正是按「两个换行 = 新段落」还原的，这样编辑再保存不会把段落结构压平。
2. **旧链接没有 `data-tag`。** 早先存下的正文里，标签是 `<a href="/moments?tag=日常">日常</a>`，没有 `data-tag` 属性。所以读回来时先从 `data-tag` 取，取不到再从 `href` 的 `?tag=` 里解析，否则这个标签会被当成普通文本，保存后就从 `spec.tags` 里掉了。普通链接同理：认不出标签时再看 `href` 是不是 `http(s)`，是就按链接还原，不是才退化成纯文字——这一步不做，编辑一次就把正文里的链接抹平了。
3. **提交要基于原对象改，不能自己拼一个。** `PUT` 是整体替换，自己拼的对象里没有 `approved` / `owner` / `metadata.resourceVersion`，要么瞬间变回未审核（从列表里消失），要么并发校验失败。所以先 `GET` 拿到完整对象，提交时 `{ ...原对象, spec: { ...原 spec, 改动 } }`。

另外两个行为：

- **图片分三种来源**：新选的本地 `File`、附件库选中的地址、粘贴的外链。统一成同一种结构（`{ url, file?, originType }`），九宫格里增删拖动就不用分几套逻辑；提交时只有本地文件需要上传，另外两类原样带回去。
- **编辑不写草稿**。草稿只服务「新建」，混进来会把上次没写完的内容盖掉，而且远端图片也塞不进 IndexedDB。
- **读失败就退回新建态**。留在编辑态的话，用户往空表单里写点东西再提交，会拿这份空内容把原来那条盖掉。
- 保存成功后同样用 `sessionStorage` 带一句话回去（「已保存修改。」），回到的仍是当前这一页；在详情页就地保存时就是原地刷新。

#### 删除：只在编辑态出现

删除按钮沉在表单最底部、分隔线下面，`setEditing(name)` 时 `hidden` 才放开——新建状态下没有东西可删，而吸顶的顶栏里挂一个常驻的破坏性按钮太容易在点「保存」时误触。

```js
DELETE / apis / uc.api.moment.halo.run / v1alpha1 / moments / { name };
```

走 UC 而不是控制台接口：前者校验「这条是不是你自己的」，后者要 `plugin:moments:manage`。`window.confirm` 先问一次，删完回列表（详情页那条已经不存在了，不能停在原地）；在列表页上删则留在当前这一页。

## 友链（依赖「链接」插件）

友链**不再**从主题设置里读取，改为渲染 [plugin-links](https://github.com/halo-sigs/plugin-links) 的数据。原因很直接：友链需要 logo、分组、排序、链接可用性检测、RSS 聚合，这些自己维护一套配置字段只会重复造轮子。

插件注册 `/links` 路由并渲染主题里的 `templates/links.html`。可用变量：

| 变量           | 类型                | 说明                                                          |
| -------------- | ------------------- | ------------------------------------------------------------- |
| `groups`       | `List<LinkGroupVo>` | 所有分组及其链接；有未分组链接时追加一个 `ungrouped` 虚拟分组 |
| `simpleGroups` | `List<LinkGroupVo>` | 所有分组，**不含** `links[]`，只用来做筛选条                  |
| `links`        | `List<LinkVo>`      | 当前页链接；带 `?group=` 时只含该分组                         |
| `group`        | `String \| null`    | 当前 URL 上的 `group` 查询参数                                |
| `linksTitle`   | `String`            | 插件设置里的页面标题                                          |

字段路径：`link.spec.url` / `spec.displayName` / `spec.logo` / `spec.description`。

几个实现约定：

- 分组多于一个才显示筛选条——只有一个分组时那排 chip 纯属噪音。
- 选中分组走扁平列表（`links`），未选中走分段展示（`groups`），每条卡片抽成 `partials/link-card.html`。
- **不装插件时不会有任何变量**，`groups` 为 null。此时给的是「请安装插件」的提示，而不是报错或空白。
- 因此 `theme.yaml` 里不再有 `customTemplates.page`——`links.html` 现在是插件的路由模板，不该再被当成独立页面的可选模板。

### 卡片为什么能一样大

要求是「所有方框尺寸一致，不能被内容撑开」。三件事叠起来才做得到：

1. `grid-template-columns: repeat(2, minmax(0, 1fr))` —— 列等宽。
2. `grid-auto-rows: 1fr` —— 让**同一个网格**里的行等高。但友链是按分组分成多个网格的，跨分组仍会一高一低。
3. `min-height: 127px` —— 把每个方框的下限钉死，跨分组也就齐了。

127 是算出来的：`22 上内边距 + 26 站点行 + 7 间距 + 48 两行描述 + 22 下内边距 = 125`，加 `1px×2` 边框 = 127（`box-sizing: border-box`，`min-height` 算的是含边框的盒子）。要让这个数成立，站点行 `line-height: 26px`、描述 `line-height: 24px` 都必须写死成整数——继承来的 `normal` 行高带小数，实测会把卡片撑到 127.5，取整后就对不上。

既然高度是死的，内容就必须有上界，否则长文案会把方框撑破：

- 站名：`white-space: nowrap` + `text-overflow: ellipsis`，只占一行。**代价**是 `overflow: hidden` 会裁掉盒子外面的东西，所以原来那条用 `::after` 画在盒底之外的细下划线，改成画在盒内的背景渐变（`background-size: 100% 1px; background-position: 0 100%`），hover 时换一层更实的赭石渐变。
- 描述：`display: -webkit-box` + `-webkit-line-clamp: 2`，最多两行。

## 评论组件配色

评论由 [plugin-comment-widget](https://github.com/halo-dev/plugin-comment-widget) 注入，样式不能直接改，只能通过它暴露的 `--halo-cw-*` 变量调。这些变量定义在 `main.css` 的 `:root` 里，**全部映射到主题已有的令牌**，不另外发明颜色：

| 变量                               | 取自                      | 说明                           |
| ---------------------------------- | ------------------------- | ------------------------------ |
| `--halo-cw-primary-1-color`        | `--color-accent`          | 赭石，按钮底色与输入框聚焦边框 |
| `--halo-cw-primary-2-color`        | accent 16% + 纸底         | 较浅                           |
| `--halo-cw-primary-3-color`        | accent 7% + 纸底          | 最浅，用于 hover 边框          |
| `--halo-cw-primary-contrast-color` | `--color-cream`           | 赭石上的文字用米白，不用纯白   |
| `--halo-cw-text-1/2/3-color`       | prose / body / muted      | 与主题文字三档一致             |
| `--halo-cw-muted-1/2/3-color`      | `--color-line` 向纸底稀释 | 边框、分割线、背景             |
| `--halo-cw-base-rounded`           | 固定 6px                  | 比卡片（8px）略紧，不抢视线    |
| `--halo-cw-base-font-family`       | `--font-ui`               | 见下                           |

两个刻意的选择：

- **字体用 `--font-ui` 而不是衬线**。评论是交互区（按钮、输入框、分页），不是阅读区；京华老宋体在 13–14px 的控件里笔画偏细，读起来吃力。正文色仍然是 `--color-prose`，所以深浅和文章正文一致。
- **按钮文字用米白 `--color-cream` 而不是纯白**。纯白压在赭石上，在这张纸底色的页面里会显得发亮、像贴上去的。

## 独立页面与作者页：两个完全不同的东西

这两个经常被搞混，先分清：

|          | 独立页面                       | 作者页                        |
| -------- | ------------------------------ | ----------------------------- |
| 路由     | `/{slug}`                      | `/authors/{name}`             |
| 模板     | `page.html`                    | `author.html`                 |
| 内容来源 | 控制台「页面」里**你自己建的** | Halo 用户系统，自动生成       |
| 变量     | `singlePage`（`SinglePageVo`） | `author`（`UserVo`）+ `posts` |

### 独立页面（关于、订阅……）

`/{slug}` 是 **Halo 官方路由**，不是主题自定义的。但**页面内容不在主题里**——主题只提供 `page.html` 这个模板，具体「关于」页要你在「控制台 → 页面」新建一个独立页面，并保证它的 slug 是 `about`。

所以：**主题不预置关于页，导航里也不放「关于」入口**。想加就在控制台建页面，再把菜单项指过去。

**访问 `/{slug}` 得到「页面不存在」时的排查顺序**：

1. 后台建的是**页面**还是**文章**？文章走 `/archives/{slug}`，`/about` 打不开。
2. 页面是否**已发布**？草稿状态访问不到。
3. 页面的 slug 是否真的是 `about`（中文标题不会自动变成 `about`）。
4. 主题版本是否过旧：`page.html` 是后来补的，旧 zip 里没有这个文件，Halo 找不到模板同样回落到 404。
5. 仍 404 就到「控制台 → 页面」点该页面的**预览**，看它自己的 permalink 到底是什么——多数时候是 slug 和手输的地址对不上。

### 作者页（`/authors/{name}`）

变量是 `author`（`UserVo`）与 `posts`（`UrlContextListResult<ListedPostVo>`）。字段在 `author.spec.displayName` / `spec.avatar` / `spec.bio`——**不在 `author.displayName`**，直接写后者会抛异常。

这个路由 404 几乎都是同一个原因：**`{name}` 要用「用户名」，不是「显示名称」**。Halo 的用户名是 `metadata.name`（通常是 `admin` 这类 ASCII 标识），显示名称可以是「纸间」。`/authors/纸间` 一定 404，`/authors/admin` 才有。

这两条路由都是「有内容才有页面」：模板存在只是前提，对应的用户/页面不存在时 Halo 照旧返回 404，并且用 `error/404.html` 渲染——它本身也包着 layout，所以看起来像「只有外壳」。

## 开发

```bash
pnpm install
pnpm dev          # = vp build --watch，改动 src/ 后持续重新生成 templates/
pnpm build-only   # 只出产物，不打 zip
pnpm build        # tsc + 构建 + 打包成可上传的 zip
```

`vite.config.ts` 中已注册 `@tailwindcss/vite`。样式扫描范围在 `main.css` 顶部用 `@source` 声明为 `src/**/*.html`。

模板里引用静态资源时，路径按 **`src/` 根**解析（如 `/js/main.ts`），不要写成相对当前文件的路径——`error/404.html` 比根目录深一层，相对路径会解析失败。

## 安装到 Halo

1. `pnpm build` 生成 zip；
2. Halo 控制台 → 主题 → 安装主题 → 上传 zip；
3. 启用后到「主题设置」配置页脚；友链请另外安装「链接」插件。

开发期可把主题目录直接放进 Halo 的 `themes/` 下（目录名需与 `theme.yaml` 的 `metadata.name` 一致），并关闭 Thymeleaf 缓存：`SPRING_THYMELEAF_CACHE=false`。

## 主题设置

| 分组     | 字段            | 说明                                                |
| -------- | --------------- | --------------------------------------------------- |
| 基础     | `read_more`     | 文章卡片右侧文案，留空不显示                        |
| 基础     | `show_tags`     | 是否显示文章底部标签，默认开                        |
| 基础     | `show_post_nav` | 是否显示上一篇 / 下一篇，默认开                     |
| 基础     | `copyright`     | 版权信息，**注入 HTML**                             |
| 基础     | `filing`        | 备案信息，**注入 HTML**                             |
| 社交链接 | `items[]`       | `label` / `url` / `icon`（github、rss、mail、link） |

友链不在这里配置，见上面的「友链（依赖链接插件）」。

修改 `theme.yaml` 或 `settings.yaml` 后需在控制台点「重载主题配置」才会生效。

### 版权与备案：为什么是 HTML 注入

这两处没法用固定字段覆盖。有人只想写一行纯文字，有人要站点名带链接；备案号有人喜欢「图标 公安备案 | 备案号」，有人喜欢「图标 公安备案 - 备案号」，甚至有人要挂公安备案的盾牌图标。字段一多就变成了猜谜，所以直接给一个 HTML 编辑框。

两项都用 `th:utext` 原样输出，信任级别与 `halo:footer` 相同——只有站点管理员能改。

**占位符**（仅 `copyright` 支持）：

| 占位符   | 替换为           |
| -------- | ---------------- |
| `{year}` | 当前年份         |
| `{site}` | 站点名（纯文本） |

`{year}` 是必要的：版权年份写死后逐年失准，而 Thymeleaf 在客户端没法补。

**常见写法**：

```html
<!-- 默认：带链接的站点名 -->
<span>© {year} <a href="/">{site}</a></span>

<!-- 纯文字 -->
© {year} {site}

<!-- 备案：竖线分隔 + 盾牌图标 -->
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6l-8-3Z" />
</svg>
公安备案 |
<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">渝ICP备00000000号</a>

<!-- 备案：短横线分隔 + 图片图标 -->
<img src="图标地址" alt="" /> 公安备案 -
<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">渝ICP备00000000号</a>
```

两个细节：

- 备案行用的是**普通行内流**，不是 flex。flex 会吞掉元素之间的空白文本节点，「图标 公安备案 | 备案号」会挤成一团。
- 注入的 `img` / `svg` 会被强制为 `display: inline-block`。Tailwind Preflight 默认把它们设成 `block`，不改回来的话图标会被顶到左边独占一行。

## 静态预览

`preview/` 下是脱离 Halo 的设计稿，直接用浏览器打开即可：

```bash
# 改了 CSS / 字体后同步一次预览用的资源快照（会把字体分片一起拷过去）
pnpm build-only && pnpm preview:sync

# 重新生成分类 / 标签 / 瞬间 / 友链四个预览页（会覆盖 preview/ 下这四个文件）
pnpm preview:pages
```

发布页另有两个预览页：`moments-compose.html`（空表单）和 `moments-library.html`（附件库弹层展开的静态版，格子里是占位图，只为了看版式——线上那些格子由 `main.ts` 按接口数据生成）。

截图与量测：

```bash
node scripts/shot.mjs categories --width=1280 --height=1500   # 快速截图（桌面宽度够用）
node scripts/cdp-shot.mjs moments --width=390 --measure        # 真移动端：CDP 强制设备尺寸
```

**测移动端不要用 `--window-size=390`。** Chrome headless 的窗口最小约 512px，390 会被钳到 512，
截出来的是裁切图、量出来的宽度全是 512——会得出「文字溢出、图片超宽」这种完全错误的结论。
`cdp-shot.mjs` 用 `Emulation.setDeviceMetricsOverride` 才能真正把视口设成 390。

**截 `<dialog>` 这类顶层元素要加 `--viewport-only`。** 默认走 `captureBeyondViewport` 截整页，
Chrome 会把顶层元素按视口原点摆放，截出来弹窗歪在左上角、还带滚动条，看着像布局崩了——
其实只是截图方式的问题。`--viewport-only` 只截当前视口，弹窗位置才是真的。

**要预览的是 `preview/*.html`，不是 `src/*.html`。** `src/` 下是 Thymeleaf 片段（只有
`<include>`，没有 `<head>` 和样式引用），单独打开必然是无样式的；`templates/` 下是构建产物，
资源路径是 `/themes/<主题名>/assets/...` 这种 Halo 部署路径，脱离 Halo 也会 404。

预览用的样式文件带内容哈希（`assets/style-<hash>.css`），`preview:sync` 会自动回写各页面的
`<link>` 引用。这样做是为了避免浏览器长期缓存旧的 `style.css`——固定文件名下改了样式却看不到
变化，很容易误判成"改动没生效"。

交互脚本同理：`preview:sync` 会把 `main-<hash>.js` 拷进 `preview/assets/`，并在每个预览页的
`</body>` 前注入 `<script type="module">`。不注入的话，导航高亮、文章页展开元信息这些行为在
预览里根本看不到效果。

预览目录里的 `assets/` 是生成产物，已加入 `.gitignore`。

## 位置字段与插件 fork

瞬间的位置（`spec.location`）官方 plugin-moments 没有，本主题配套一个 **fork 版插件**（本地路径 `D:/MyProjects/HaloTheme/plugin-moments`）。主题端一旦写 `moment.spec.location`，服务器上就必须是这个 fork 版，否则 Thymeleaf 找不到属性会直接 500。

改了四个文件：

| 文件                                 | 改动                                                                               |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| `Moment.java`                        | `MomentSpec` 加 `location`，新增内部类 `MomentLocation { region, place, visible }` |
| `MomentsPlugin.java`                 | 给 `spec.location.region` / `spec.location.place` 建索引                           |
| `MomentPublicQuery.java`             | 公开 API 支持 `?region=` / `?place=`                                               |
| `finders/impl/MomentFinderImpl.java` | `MomentQuery`（Finder 的 Map 版本）支持 `region` / `place`                         |

**为什么 Finder 那层不能省**：`momentFinder.list(Map)` 只把 Map 映射到 `MomentFinderImpl.MomentQuery`，光在 `MomentPublicQuery` 里加字段，主题模板仍然查不到——模板走的是 Finder，不是 HTTP API。

字段定义：

```yaml
spec:
  location:
    region: 杭州市 # 地区，如「杭州市」
    place: 西湖区某公司 # 地点，可空
    visible: false # 是否对外展示，默认私密
```

- `visible` 为 `false` 时主题不渲染位置、也不参与筛选入口，但**筛选本身不拦**——数据仍在索引里，只是没有可点的入口。真要严格隔离，需要在查询层再过滤一次。
- 两者都空时不写 `location`，避免产生一堆空对象。

构建（WSL，无需 sudo 装系统包）：

```bash
# JDK 21（build.gradle 里锁了 JavaLanguageVersion.of(21)）
mkdir -p ~/.local/jdk21
curl -fL -o /tmp/jdk21.tar.gz "https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse"
tar -xzf /tmp/jdk21.tar.gz -C ~/.local/jdk21 --strip-components=1
export JAVA_HOME="$HOME/.local/jdk21"
export PATH="$JAVA_HOME/bin:$PATH"

cd /mnt/d/MyProjects/HaloTheme/plugin-moments
bash ./gradlew build -x test -x processUiResources --console=plain
```

- `-x processUiResources` 跳过控制台前端（它要 Node 20 + pnpm）。代价是 jar 里没有 `console/` 静态资源，Halo 控制台里这个插件的管理界面会打不开，**主题端不受影响**。
- 产物在 `build/libs/plugin-moments-*.jar`，Halo 控制台 → 插件 → 上传。
- 新增了索引字段，装完后如果按位置查不到数据，去控制台「系统 → 索引」对 `Moment` 触发一次重建。
- **在 `/mnt/d` 上编译会慢**：WSL2 访问 Windows 盘走 9p 协议，编译是成千上万次小文件读写。忍不了就把源码拷到 `~/build/` 再编，但记得每次改完重新同步，否则编的是旧副本。

> 官方插件升级时，这四个文件的改动会丢。升级后要重新打一遍，或者把改动提成 PR。

## 已知边界

- **不提供暗色模式**：与参考站一致，只做浅色。`:root` 上声明了 `color-scheme: light`，避免移动端浏览器强制反色导致配色失真。
- **瞬间页依赖 plugin-moments，且必须是 fork 版**：模板用到的 `spec.location` 与 `?region=` / `?place=` 查询是 fork 新增的。装官方版时 `/moments` 能打开，但位置相关的那几处会报错。
- **瞬间详情评论依赖 plugin-comment-widget**：没装时 `haloCommentEnabled` 为 false，评论区整块不出现。
- **前台发布瞬间有两个前提**：① 当前浏览器已登录 Halo（否则点「瞬间」只是普通链接，落到列表上）；② 后台「设置 → 附件」里配了**用户中心上传策略**（`systemSetting.attachment.uc.policyName`）。没配时上传会返回 `problemDetail.attachment.settingsMissing`，发布页里会直接显示这条错误。
- **「附件库」和「上传」共用同一个前提**：附件库读的是同一个 UC 附件接口，没配上传策略时列表会 404，面板里给的是「附件库暂时读不到（…），先用上传或外链吧」。外链不依赖任何服务端配置，永远可用。
- **友链依赖 plugin-links**：`/links` 由插件注册，不装插件时该路由不存在。页面内已做降级提示。
- **模板报错 = 空白页，不是 500**：Halo 用 WebFlux 流式渲染，模板抛异常时响应头已经发出，浏览器只会收到一个空页面（日志里是 `ServerHttpResponse already committed (200 OK)`）。遇到「某个页面突然全白」，先看日志里 `Exception evaluating SpringEL expression` 那一行指向哪个表达式，别去怀疑路由。两个已踩过的坑见上文「查询参数：`param` 的两个坑」。
- **搜索页**：Halo 没有内置的搜索模板契约，未实现。
- 响应式断点只有一个：`≤ 767px`（与参考站一致），移动端会压缩字号与间距，文章列表改为整宽。
