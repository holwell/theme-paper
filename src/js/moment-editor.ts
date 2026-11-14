import "typora-web/widgets.css";

/**
 * typora-web 的薄封装。
 *
 * 库本身 424 KB（gzip 149 KB），是现在整站 main.js 的十几倍，所以这里只导出
 * 一个异步挂载函数——真正的 import 在函数里，打包时会拆成独立 chunk，只有
 * 打开发布页时才下载。文章页、列表页一分钱都不用付。
 *
 * 不用它的 theme-typora.css：那套是 GitHub 蓝，和纸感主题冲突。编辑区的样式
 * 写在 main.css 里，跟着主题色走。
 */

export interface MomentEditor {
  getMarkdown(): string;
  setMarkdown(markdown: string): void;
  focus(): void;
  destroy(): void;
}

interface MountOptions {
  initialContent?: string;
  onChange?: (markdown: string) => void;
}

export const mountMomentEditor = async (
  host: HTMLElement,
  options: MountOptions = {},
): Promise<MomentEditor> => {
  const { createEditor } = await import("typora-web");
  const editor = createEditor(host, {
    initialContent: options.initialContent ?? "",
    onChange: options.onChange,
  });

  return {
    getMarkdown: () => editor.getMarkdown(),
    setMarkdown: (markdown) => editor.setMarkdown(markdown),
    focus: () => editor.focus(),
    destroy: () => editor.destroy(),
  };
};
