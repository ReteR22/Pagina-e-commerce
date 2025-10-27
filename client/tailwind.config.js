/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Inspirado en paleta suave tipo blanquería para bebés
        primary: {
          DEFAULT: '#F7BFC7',
          50: '#FFF1F3',
          100: '#FFE4E8',
          200: '#FDD0D7',
          300: '#F7BFC7',
          400: '#EFA7B3',
          500: '#E38EA0',
          600: '#D36E84',
          700: '#B3516A',
          800: '#8E3C52',
          900: '#6F2D40',
        },
        secondary: {
          DEFAULT: '#EAE6DA',
          50: '#FBFAF7',
          100: '#F6F4ED',
          200: '#EDE9DE',
          300: '#EAE6DA',
          400: '#D9D3C4',
          500: '#C8C1AE',
          600: '#A39D8B',
          700: '#7F7A6B',
          800: '#5F5C50',
          900: '#4A473F',
        },
      },
      boxShadow: {
        soft: '0 2px 10px rgba(0,0,0,0.06)',
      },
    },
  },
  plugins: [],
}