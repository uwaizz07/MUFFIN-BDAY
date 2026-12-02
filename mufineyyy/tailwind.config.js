/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./js/**/*.js", "./README.md"],
  theme: {
    extend: {
      colors: {
        white: "#FFFFFF",
        beige: "#F5EDE3",
        cream: "#FFFAF5",
        blush: "#FCE4EC",
        pink: "#F8C8DC",
        "pink-accent": "#E88BA7",
        "dark-rose": "#B85C7A",
        ink: "#3D2933",
        muted: "#806B73"
      },
      fontFamily: {
        display: ['"Playfair Display"', "Georgia", "serif"],
        script: ['"Dancing Script"', '"Great Vibes"', "cursive"],
        sans: ['"DM Sans"', '"Poppins"', "system-ui", "sans-serif"]
      },
      boxShadow: {
        soft: "0 12px 40px rgba(184, 92, 122, 0.10)",
        float: "0 20px 60px rgba(184, 92, 122, 0.16)",
        glow: "0 0 40px rgba(232, 139, 167, 0.28)"
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.75rem"
      },
      keyframes: {
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" }
        },
        heartbeat: {
          "0%,100%": { transform: "scale(1)" },
          "14%,42%": { transform: "scale(1.12)" },
          "28%,70%": { transform: "scale(1)" }
        },
        fadeUp: {
          from: { opacity: "0", transform: "translateY(24px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% center" },
          "100%": { backgroundPosition: "200% center" }
        }
      },
      animation: {
        floaty: "floaty 5s ease-in-out infinite",
        heartbeat: "heartbeat 1.7s ease-in-out infinite",
        "fade-up": "fadeUp .7s ease-out both",
        shimmer: "shimmer 4s linear infinite"
      }
    }
  },
  plugins: []
};
