function token(name) {
  const color = `var(--${name})`;
  return ({ opacityValue }) => opacityValue === undefined
    ? color
    : `color-mix(in oklch, ${color} calc(${opacityValue} * 100%), transparent)`;
}

module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: { 50: "#fff1f2", 500: "#f43f5e", 600: "#e11d48", 700: "#be123c" },
        dark: {
          800: token("surface-raised"),
          850: token("card"),
          900: token("surface-deep"),
          950: token("background"),
        },
        slate: {
          200: token("foreground"),
          300: "oklch(0.85 0.008 285)",
          400: token("muted-foreground"),
          500: "oklch(0.64 0.012 285)",
          600: "oklch(0.52 0.012 285)",
          700: "oklch(0.38 0.012 285)",
          800: token("border"),
          900: token("surface-deep"),
          950: token("background"),
        },
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "sans-serif"],
        mono: ["Consolas", "monospace"],
      },
    },
  },
};
