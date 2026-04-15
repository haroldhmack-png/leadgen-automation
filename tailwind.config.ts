import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50:  '#FEFCF7',
          100: '#FDF8EE',
          200: '#F9EFDA',
          300: '#F2E0BE',
          400: '#E8CDA0',
          500: '#D4A96A',
          600: '#B8833A',
          700: '#8F5F22',
          800: '#6B4319',
          900: '#3D2408',
        },
        warm: {
          white: '#FEFCF7',
          text:  '#3D2408',
          muted: '#8F6840',
          border: '#E8CDA0',
          bg:    '#FDF8EE',
        },
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: "var(--card)",
        "card-foreground": "var(--card-foreground)",
        popover: "var(--popover)",
        "popover-foreground": "var(--popover-foreground)",
        primary: "var(--primary)",
        "primary-foreground": "var(--primary-foreground)",
        secondary: "var(--secondary)",
        "secondary-foreground": "var(--secondary-foreground)",
        muted: "var(--muted)",
        "muted-foreground": "var(--muted-foreground)",
        accent: "var(--accent)",
        "accent-foreground": "var(--accent-foreground)",
        destructive: "var(--destructive)",
        "destructive-foreground": "var(--destructive-foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '0.625rem',
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
      boxShadow: {
        'cream-sm': '0 1px 3px rgba(61, 36, 8, 0.08)',
        'cream-md': '0 4px 12px rgba(61, 36, 8, 0.10)',
        'cream-lg': '0 8px 24px rgba(61, 36, 8, 0.12)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
export default config;