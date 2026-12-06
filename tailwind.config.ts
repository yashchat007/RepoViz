import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        canvas: "var(--bg-canvas)",
        panel: "var(--bg-panel)",
        "text-muted": "var(--text-muted)",
        lime: "var(--accent)",
        peach: "var(--accent)",
      },
      borderRadius: {
        panel: "12px",
        node: "10px",
      },
      boxShadow: {
        glow_peach: "0 0 32px 8px var(--accent-glow)",
      },
    },
  },
  plugins: [],
} satisfies Config;