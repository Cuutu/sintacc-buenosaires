import type { Config } from "tailwindcss"

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    // Clases del admin que viven en lib (antes no se escaneaban y dependían de que
    // alguien más usara la misma clase en components/).
    './lib/admin-ui.ts',
    './lib/place-completeness.ts',
	],
  prefix: "",
  theme: {
    fontFamily: {
      sans: ["var(--font-nunito-ext)", "var(--font-nunito)", "Nunito Fallback", "system-ui", "sans-serif"],
      serif: ["var(--font-fraunces)", "Fraunces Fallback", "Georgia", "serif"],
      display: ["var(--font-nunito-ext)", "var(--font-nunito)", "Nunito Fallback", "system-ui", "sans-serif"],
    },
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      // Opacidades que el código ya usa (bg-olive/8, bg-terracotta/12, bg-[#F8F5EF]/88…)
      // y que no están en la escala de Tailwind: sin esto esas clases no generaban
      // nada (badges sin fondo, skeleton del mapa invisible, botones de la ficha
      // transparentes sobre la foto, pastilla "Ver lugares" sin fondo).
      opacity: {
        6: "0.06",
        8: "0.08",
        12: "0.12",
        18: "0.18",
        22: "0.22",
        78: "0.78",
        88: "0.88",
        92: "0.92",
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        olive: {
          DEFAULT: "hsl(var(--olive))",
          foreground: "hsl(var(--olive-foreground))",
        },
        cream: {
          DEFAULT: "hsl(var(--cream))",
          card: "var(--color-cream-card)",
        },
        // Interfaz de trabajo (admin): ver app/globals.css. Sin modificador de opacidad (son hex).
        line: "var(--color-line)",
        ink: {
          muted: "var(--color-ink-muted)",
        },
        success: {
          DEFAULT: "var(--color-success)",
          soft: "var(--color-success-soft)",
        },
        warning: {
          DEFAULT: "var(--color-warning)",
          soft: "var(--color-warning-soft)",
          bar: "var(--color-warning-bar)",
        },
        danger: {
          DEFAULT: "var(--color-danger)",
          soft: "var(--color-danger-soft)",
        },
        terracotta: {
          DEFAULT: "hsl(var(--terracotta))",
          foreground: "hsl(var(--terracotta-foreground))",
          strong: "var(--color-terracotta-strong)",
          hover: "var(--color-terracotta-hover)",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius-lg)",
        md: "calc(var(--radius-lg) - 2px)",
        sm: "calc(var(--radius-lg) - 4px)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-xl)",
      },
      boxShadow: {
        soft: "var(--shadow-soft)",
        card: "0 8px 28px -18px rgba(45, 74, 52, 0.28)",
      },
      spacing: {
        18: "4.5rem",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
