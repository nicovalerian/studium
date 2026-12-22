import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Familjen Grotesk: headings. Atkinson: interface and answers. STIX: words from your files.
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['var(--font-source)', 'ui-serif', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'monospace'],
      },
      colors: {
        white: 'hsl(var(--sheet))',
        sheet: 'hsl(var(--sheet))',
        marker: {
          yellow: 'hsl(var(--marker-yellow))',
          pink: 'hsl(var(--marker-pink))',
          green: 'hsl(var(--marker-green))',
          blue: 'hsl(var(--marker-blue))',
          orange: 'hsl(var(--marker-orange))',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        warm: {
          50: 'hsl(var(--warm-50))',
          100: 'hsl(var(--warm-100))',
          200: 'hsl(var(--warm-200))',
          300: 'hsl(var(--warm-300))',
          400: 'hsl(var(--warm-400))',
          500: 'hsl(var(--warm-500))',
          600: 'hsl(var(--warm-600))',
          700: 'hsl(var(--warm-700))',
          800: 'hsl(var(--warm-800))',
          900: 'hsl(var(--warm-900))',
        },
        terracotta: {
          DEFAULT: 'hsl(var(--terracotta))',
          light: 'hsl(var(--terracotta-light))',
          dark: 'hsl(var(--terracotta-dark))',
        },
        sage: {
          DEFAULT: 'hsl(var(--sage))',
          light: 'hsl(var(--sage-light))',
          dark: 'hsl(var(--sage-dark))',
        },
        sand: {
          DEFAULT: 'hsl(var(--sand))',
          light: 'hsl(var(--sand-light))',
          dark: 'hsl(var(--sand-dark))',
        },
      },
      borderRadius: {
        sm: '3px',
        md: 'var(--radius)',
        lg: 'var(--radius)',
        xl: 'var(--radius)',
        '2xl': '0px',
        '3xl': '0px',
      },
      // No shadows: depth is a rule and a paper step. Overlays get a hairline so they stay legible.
      boxShadow: {
        sm: 'none',
        DEFAULT: 'none',
        md: 'none',
        lg: 'none',
        raised: 'none',
        panel: 'none',
        overlay: '0 0 0 2px hsl(var(--warm-900))',
      },
      transitionTimingFunction: {
        DEFAULT: 'var(--ease-out-quint)',
        'out-quint': 'var(--ease-out-quint)',
      },
      animation: {
        typing: 'typing 1s ease-in-out infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
