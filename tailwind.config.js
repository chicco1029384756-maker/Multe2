/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0A0A0A",
        surface: "#161616",
        surface2: "#1D1D1D",
        line: "#2A2A2A",
        redcda: "#C8112B",
        whitecda: "#F5F5F5",
        ink: "#F2F0EA",
        mute: "#8A8A8A",
      },
      fontFamily: {
        display: ["-apple-system", "Helvetica Neue", "Arial", "sans-serif"],
        body: ["-apple-system", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["SFMono-Regular", "Menlo", "Courier New", "monospace"],
      },
    },
  },
  plugins: [],
};
