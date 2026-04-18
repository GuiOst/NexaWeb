/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#07111d",
        sand: "#edf6ff",
        coral: "#29c7d8",
        gold: "#7df9ff",
        mist: "#9fb8d4",
        plum: "#0f1d30",
        rose: "#1c7ed6"
      },
      boxShadow: {
        glow: "0 24px 60px rgba(6, 25, 45, 0.34)"
      },
      backgroundImage: {
        mesh: "radial-gradient(circle at top left, rgba(125, 249, 255, 0.16), transparent 30%), radial-gradient(circle at bottom right, rgba(28, 126, 214, 0.2), transparent 26%), radial-gradient(circle at center, rgba(41, 199, 216, 0.1), transparent 36%)"
      },
      animation: {
        float: "float 8s ease-in-out infinite",
        fadeUp: "fadeUp 0.7s ease forwards"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-12px)" }
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      }
    }
  },
  plugins: []
};
