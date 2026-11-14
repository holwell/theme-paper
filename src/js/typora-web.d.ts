declare module "typora-web" {
  export interface TyporaWebEditor {
    getMarkdown(): string;
    setMarkdown(markdown: string): void;
    toggleSource(): void;
    isSourceMode(): boolean;
    focus(): void;
    destroy(): void;
    /** 底层 ProseMirror 的 EditorView，库不保证它的稳定性，只用来做调试 */
    view: unknown;
  }

  export interface TyporaWebOptions {
    initialContent?: string;
    onChange?: (markdown: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
  }

  export function createEditor(host: Element, options?: TyporaWebOptions): TyporaWebEditor;
}

declare module "typora-web/widgets.css";
