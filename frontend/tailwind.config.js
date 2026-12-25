export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        panel: "var(--bg-surface)",
        border: "var(--border-subtle)",
        borderHover: "rgba(255,255,255,0.16)",
        ink: "var(--text-primary)",
        inkSecondary: "var(--text-secondary)",
        inkMuted: "var(--text-muted)",
        accent: "var(--accent-primary)",
        accentHover: "#5558E8",
        accentBg: "rgba(99,102,241,0.14)",
        accentBgHover: "rgba(99,102,241,0.2)",
        error: "#F87171",
        errorBg: "rgba(248,113,113,0.1)",
        errorBorder: "rgba(248,113,113,0.28)",
        success: "var(--status-ready)",
        successBg: "rgba(16,185,129,0.1)",
        successBorder: "rgba(16,185,129,0.28)",
        warning: "#FBBF24",
        warningBg: "rgba(251,191,36,0.1)",
        warningBorder: "rgba(251,191,36,0.28)",
      },
      fontFamily: { sans: ["Inter", "sans-serif"], mono: ["JetBrains Mono", "monospace"] },
    },
  },
  plugins: [],
}
