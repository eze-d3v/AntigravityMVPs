import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        elevated: 'var(--elevated)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        accent: 'var(--accent)',
        'accent-hover': 'var(--accent-hover)',
        'accent-soft': 'var(--accent-soft)',
        olive: 'var(--olive)',
        'olive-soft': 'var(--olive-soft)',
        border: 'var(--border)',
      },
      fontFamily: {
        serif: [
          'Iowan Old Style',
          'Palatino Linotype',
          'Book Antiqua',
          'Georgia',
          'serif',
        ],
        sans: [
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(28, 25, 23, 0.14)',
        elevated: '0 20px 50px -18px rgba(0, 0, 0, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
