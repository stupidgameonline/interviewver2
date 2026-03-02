/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effdf7",
          100: "#d8f9ea",
          200: "#b4f2d5",
          300: "#7de7bb",
          400: "#43d499",
          500: "#1cb877",
          600: "#11945f",
          700: "#10764f",
          800: "#125e41",
          900: "#124d37"
        }
      },
      boxShadow: {
        glow: "0 20px 50px rgba(28, 184, 119, 0.25)"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" }
        },
        rise: {
          "0%": { opacity: 0, transform: "translateY(24px)" },
          "100%": { opacity: 1, transform: "translateY(0)" }
        },
        pulseSoft: {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(28, 184, 119, 0.45)" },
          "70%": { boxShadow: "0 0 0 12px rgba(28, 184, 119, 0)" }
        }
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        rise: "rise 0.6s ease-out both",
        pulseSoft: "pulseSoft 2.2s infinite"
      }
    }
  },
  plugins: []
};
