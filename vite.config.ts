import { haloThemePlugin } from "@halo-dev/vite-plugin-halo-theme";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [tailwindcss(), haloThemePlugin()],
  lint: {
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: [".agents", "preview/**"],
  },
  fmt: {
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
    endOfLine: "lf",
    sortPackageJson: true,
    insertFinalNewline: true,
    sortImports: {},
    sortTailwindcss: {},
    // preview/ 是 gen-preview-pages.mjs 生成的静态样张，脚本刻意把长属性拆成多行，
    // 让格式化器合并回去只会每次重新生成都打一遍架，这里直接跳过。
    ignorePatterns: [".agents", "preview/**"],
  },
  staged: {
    // 暂存区只有 md / html 时 vp check 的 lint 阶段会因「没有可 lint 的文件」直接退出 1，
    // 加这个参数让 pre-commit 能正常通过（格式检查照常生效）。
    "*": ["vp check --no-error-on-unmatched-pattern"],
  },
});
