import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef8ff",
          100: "#d9edff",
          200: "#aad6ff",
          300: "#7cb9ff",
          400: "#5399ff",
          500: "#2d6df2",
          600: "#1d4ed8",
          700: "#193fb3",
          800: "#17348f",
          900: "#132865"
        }
      },
      boxShadow: {
        card: "0 10px 30px rgba(15, 23, 42, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
