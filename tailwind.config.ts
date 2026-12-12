import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0b0d0c",
        paper: "#f4f1e9",
        lime: "#b9ff42",
        line: "#d8d4c9",
        muted: "#6c7068",
        danger: "#d94d3d",
        warning: "#c78118",
        safe: "#2d7d5a",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        accent: ["var(--font-accent)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(11, 13, 12, 0.06), 0 12px 36px rgba(11, 13, 12, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
