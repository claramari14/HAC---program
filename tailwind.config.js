/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Fraunces Variable"', 'Georgia', 'serif'],
      },
      colors: {
        creme: '#faf7f2',
        areia: '#f1ece3',
        borda: '#e7e0d4',
        tinta: '#1f2a2c',
        suave: '#5b6668',
        acento: {
          50: '#eef7f7', 100: '#d5ecec', 200: '#aed9da', 300: '#7dbfc1', 400: '#4f9fa3',
          500: '#337f84', 600: '#28676c', 700: '#235458', 800: '#1f4549', 900: '#1c3a3d',
        },
      },
      boxShadow: { leve: '0 1px 2px rgb(31 42 44 / 0.04), 0 4px 16px rgb(31 42 44 / 0.04)' },
      keyframes: { pulso: { '0%, 100%': { opacity: '1', transform: 'scale(1)' }, '50%': { opacity: '.55', transform: 'scale(1.25)' } } },
      animation: { pulso: 'pulso 2.2s ease-in-out infinite' },
    },
  },
  plugins: [],
};
