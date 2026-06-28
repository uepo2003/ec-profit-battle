import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // 「こんがり商店」— 卓上ボードゲームの世界
        wood: { DEFAULT: "#2b211a", deep: "#1f1813" },
        paper: { DEFAULT: "#efe6d4", edge: "#e2d6bd", ink: "#3a2c22", soft: "#6f5b49" },
        // プレイヤー＝インディゴ/バイオレット一貫
        player: { DEFAULT: "#6366f1", strong: "#5b54d6", soft: "#818cf8" },
        // 意味色（数値・ゲージ・段階3のみ）
        profit: { DEFAULT: "#10b981", ink: "#0e8f6e" },
        loss: { DEFAULT: "#fb7185", ink: "#e11d48" },
        // ライバル識別色
        rival: { discounter: "#c2703a", ad: "#3a8f86", steady: "#9a8f7d" },
        // 真鍮（枠・ツマミ・1位）
        brass: { DEFAULT: "#b08d57", bright: "#c98a3b", deep: "#8a5a2b" },
        // 黒板
        chalkboard: "#243029",
        chalk: "#eef3ec",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "18px",
      },
      keyframes: {
        breathe: {
          "0%,100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.012)" },
        },
      },
      animation: {
        breathe: "breathe 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
