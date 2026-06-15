import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        void: "#05060a",
        graphite: "#0a0d14",
        "graphite-2": "#11151f",
        fog: "#0d1019",
        obsidian: "#070910",
        chrome: "#c8d0dc",
        silver: "#8b94a6",
        amber: {
          DEFAULT: "#ffb347",
          bright: "#ffc46b",
          deep: "#e0892a",
        },
        gold: "#ffd27f",
        ice: "#7fd1ff",
        ink: {
          white: "#f4f6fb",
          dim: "#9aa3b5",
          mute: "#5b6478",
        },
      },
      animation: {
        "float-slow": "floaty 9s ease-in-out infinite",
        "pulse-amber": "pulseAmber 3.5s ease-in-out infinite",
        "spin-slow": "spin 28s linear infinite",
      },
      keyframes: {
        floaty: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-14px)" },
        },
        pulseAmber: {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
