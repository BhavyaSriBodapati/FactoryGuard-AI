/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f5fa',
          100: '#dce8f4',
          200: '#c0d6ea',
          300: '#94b9da',
          400: '#6195c6',
          500: '#3f76ab',
          600: '#2f5d90',
          700: '#284a75',
          800: '#1d3a5f',
          900: '#0c2d5d',
          950: '#081c3a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(12 45 93 / 0.08), 0 1px 2px -1px rgb(12 45 93 / 0.08)',
        'card-hover': '0 6px 16px -4px rgb(12 45 93 / 0.16)',
      },
    },
  },
  plugins: [],
};
