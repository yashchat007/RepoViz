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
        canvas: "var(--canvas-ivory-sand)",
        panel: "var(--panel-frosted-ivory)",
        "text-muted": "var(--text-muted)",
        "file-node": "var(--file-node-fill)",
        "class-node": "var(--class-node-fill)",
        peach: "var(--accent-peach)",
      },
      borderRadius: {
        panel: "12px",
        node: "10px",
      },
      boxShadow: {
        glow_peach: "0 0 32px 8px var(--glow-peach)",
      },
    },
  },
  plugins: [],
} satisfies Config;