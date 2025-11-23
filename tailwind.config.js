/** @type {import('tailwindcss').Config} */
import forms from '@tailwindcss/forms';
import typography from '@tailwindcss/typography';

export default {
  content: [
    "./index.html",
    "./src/renderer/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./electron/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // 🌻 Sunflower Suite - Figma Design System
        sunflower: {
          gold: '#E3A008',
          soft: '#F4C867',
          dark: '#B57F00',
        },
        cream: {
          bg: '#FFFDF7',
          DEFAULT: '#FFFDF7',
        },
        oatmeal: {
          DEFAULT: '#F7F3E8',
        },
        brown: {
          text: '#3A3128',
          muted: '#574C43',
          caption: '#7A6E63',
        },
        divider: {
          DEFAULT: '#E1DACF',
        },
        sidebar: {
          base: '#FFF8E9',
          hover: '#FBEBC8',
          active: '#E6C88F',
        },
        // Status colors (softened)
        sage: {
          DEFAULT: '#6EA072',
        },
        coral: {
          DEFAULT: '#C8655D',
        },
        sky: {
          DEFAULT: '#4C8DCA',
        },
        amber: {
          DEFAULT: '#D9A441',
        },
        // Semantic color system using your preferred warm palette
        border: "rgb(var(--border))",
        input: "rgb(var(--input))",
        background: "rgb(var(--background))",
        foreground: "rgb(var(--foreground))",
        primary: {
          DEFAULT: "rgb(var(--primary))",
          foreground: "rgb(var(--primary-foreground))",
          // Your sunflower yellow scale
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a', 
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#E3A008', // Your main sunflower yellow
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        secondary: {
          DEFAULT: "rgb(var(--secondary))",
          foreground: "rgb(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "rgb(var(--muted))",
          foreground: "rgb(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "rgb(var(--accent))",
          foreground: "rgb(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "rgb(var(--card))",
          foreground: "rgb(var(--card-foreground))",
        },
        destructive: {
          DEFAULT: "rgb(var(--destructive))",
          foreground: "rgb(var(--destructive-foreground))",
        },
        // Your specific color palette
        sunflower: {
          brown: '#492610',     // Your main text color
          'soft-brown': '#633112', // Your sidebar color
          cream: '#FFF8E7',     // Light cream
          taupe: '#D7CCC8',     // Your warm taupe/border
          yellow: '#E3A008',    // Your main sunflower yellow
          'light-yellow-1': '#FFECB3', // Your light yellow
          'light-yellow-2': '#FFF9C4', // Your light yellow-2
          bg: '#FFFBEB',        // Your background
        },
        soft: {
          red: '#F8B4B4',       // Your soft red
          'red-dark': '#C62828',
          blue: '#C3DDFD',      // Your soft blue
        },
        // Professional grays
        gray: {
          25: '#fcfcfd',
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
          500: '#6b7280',
          600: '#4b5563',
          700: '#374151',
          800: '#1f2937',
          900: '#111827',
        },
        // Soft status colors
        status: {
          red: {
            bg: '#F8B4B4',
            text: '#991b1b'
          },
          blue: {
            bg: '#C3DDFD', 
            text: '#1e40af'
          },
          green: {
            bg: '#DCFCE7',
            text: '#065f46'
          },
          yellow: {
            bg: '#FFF9C4',
            text: '#92400e'
          }
        },
        // Standard colors for fallback (softer versions) - OVERRIDDEN WITH DESIGN SYSTEM
        red: {
          500: '#C8655D', // Design system coral
          600: '#C8655D', // Design system coral
          700: '#C8655D', // Design system coral
        },
        blue: {
          500: '#4C8DCA', // Design system sky
          600: '#4C8DCA', // Design system sky
          700: '#4C8DCA', // Design system sky
        },
        green: {
          500: '#6EA072', // Design system sage
          600: '#6EA072', // Design system sage
          700: '#6EA072', // Design system sage
        },
        yellow: {
          100: '#F4C867', // Design system soft gold
          500: '#E3A008', // Design system sunflower gold
          600: '#E3A008', // Design system sunflower gold
          700: '#B57F00', // Design system dark gold
          800: '#B57F00', // Design system dark gold
        },
        orange: {
          500: '#f97316',
          600: '#ea580c',
        },
        purple: {
          100: '#f3e8ff',
          500: '#a855f7',
          800: '#7c3aed',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'md': '0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -1px rgba(0, 0, 0, 0.04)',
        'lg': '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04)',
        'xl': '0 20px 25px -5px rgba(0, 0, 0, 0.08), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      },
      fontSize: {
        xs: '0.75rem',
        sm: '0.875rem',
        base: '0.9375rem', // Slightly larger base
        lg: '1.125rem',
        xl: '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
      boxShadow: {
        // Professional shadow system
        'sm': '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        'DEFAULT': '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        'md': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
        'lg': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        'xl': '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
        'card': '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        'dropdown': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
      },
      borderRadius: {
        'sm': '0.25rem',
        'DEFAULT': '0.375rem',
        'md': '0.5rem',
        'lg': '0.75rem',
        'xl': '1rem',
      },
    },
  },
  plugins: [forms, typography],
}