import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#52765F',
          dark: '#385A45',
          soft: '#EAF1E9',
        },
        ink: '#26382C',
        muted: '#64726A',
        surface: '#F6F8F5',
        line: '#E1E9E1',
        canvas: '#F4F6F1',
        forest: {
          950: '#07130C',
          900: '#0B1D13',
          800: '#10281A',
          700: '#173523',
          600: '#1F4530',
          500: '#2A5A3E',
        },
        grass: {
          DEFAULT: '#8FD46A',
          50: '#F3FBED',
          100: '#E5F6D9',
          200: '#CBEDB4',
          300: '#ACE189',
          400: '#8FD46A',
          500: '#6FBE45',
          600: '#549B31',
          700: '#3F7A24',
          800: '#2F5C1C',
          900: '#1F3D13',
        },
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
        display: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [typography],
};

export default config;
