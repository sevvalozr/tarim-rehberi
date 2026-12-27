/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        agro: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
          950: '#022c22',
        },
        soil: {
          50: '#faf7f2',
          100: '#f3ece0',
          200: '#e4d5be',
          500: '#9a7b56',
          700: '#6b4f33',
          900: '#3f2e1e',
        },
      },
    },
  },
  plugins: [],
};
