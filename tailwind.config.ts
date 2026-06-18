import type { Config } from "tailwindcss";

// 设计方向:不走 AI 常见的"奶油底+衬线大标题"模板。
// 主题取自"墨水与纸张笔记"——深墨绿(ink)作为主色,沿用纸张暖白与朱砂强调点。
// Display 用 Fraunces(光学尺寸衬线,带个性),Body 用 Inter,Mono 用 JetBrains Mono(拼写/音标场景)。

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FBF9F4", // 背景纸白(微暖)
        ink: {
          DEFAULT: "#1F2A24", // 主文本/主色 深墨绿
          soft: "#3A4640",
          faint: "#6B756F",
        },
        sage: {
          50: "#F1F3EE",
          100: "#E3E8DD",
          200: "#C8D2BD",
          300: "#A7B79A",
          400: "#869874",
          500: "#6B7C5A", // 强调辅助
          600: "#54663F",
        },
        clay: "#C7522A", // 朱砂强调(用于 Again / 关键动作,克制使用)
        amber: "#D9A441", // Hard / 提示
        ok: "#5E8C61", // Good
        sky: "#4E7CA1", // Easy
        line: "#E7E2D7", // 分割线
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "14px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(31,42,36,0.04), 0 8px 24px -12px rgba(31,42,36,0.12)",
        lift: "0 2px 4px rgba(31,42,36,0.06), 0 16px 40px -16px rgba(31,42,36,0.18)",
      },
    },
  },
  plugins: [],
};

export default config;
