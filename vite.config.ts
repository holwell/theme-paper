import { haloThemePlugin } from "@halo-dev/vite-plugin-halo-theme";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [tailwindcss(), haloThemePlugin()],
  lint: { options: { typeAware: true, typeCheck: true }, ignorePatterns: [".agents"] },
  fmt: {
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
    endOfLine: "lf",
    sortPackageJson: true,
    insertFinalNewline: true,
    sortImports: {},
    sortTailwindcss: {},
    ignorePatterns: [".agents"],
  },
  staged: {
    // 暂存区只有 md / html 时 vp check 的 lint 阶段会因「没有可 lint 的文件」直接退出 1，
    // 加这个参数让 pre-commit 能正常通过（格式检查照常生效）。
    "*": ["vp check --no-error-on-unmatched-pattern"],
  },
});
