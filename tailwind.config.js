/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Rubik', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: '#FBF6EE',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#2C2A28',
          soft: '#6B655E',
          faint: '#A69F96',
        },
        coral: { light: '#FFE4DC', DEFAULT: '#FF6F5E', dark: '#E24B39' },
        peach: { light: '#FFEAD6', DEFAULT: '#FFA45B', dark: '#E8822F' },
        amber: { light: '#FFF3D1', DEFAULT: '#FFC531', dark: '#E0A500' },
        mint: { light: '#D6F5E6', DEFAULT: '#3FCF8E', dark: '#26A96C' },
        sky: { light: '#DCF0FF', DEFAULT: '#4DB2F5', dark: '#2A8FD4' },
        blue: { light: '#DEE7FF', DEFAULT: '#5B7CFA', dark: '#3D5BD9' },
        grape: { light: '#EBE2FF', DEFAULT: '#9A7BF0', dark: '#7A56D9' },
        success: { light: '#D6F5E6', DEFAULT: '#3FCF8E', dark: '#26A96C' },
        warning: { light: '#FFEFD1', DEFAULT: '#FF9F1C', dark: '#E08600' },
        danger: { light: '#FFE0DE', DEFAULT: '#F0453E', dark: '#CC2E28' },
      },
      boxShadow: {
        soft: '0 2px 12px rgba(44, 42, 40, 0.06)',
        card: '0 4px 20px rgba(44, 42, 40, 0.08)',
        float: '0 8px 30px rgba(255, 111, 94, 0.35)',
      },
      borderRadius: {
        xl: '1.1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      keyframes: {
        'pop-in': {
          '0%': { transform: 'scale(0.92)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
      },
      animation: {
        'pop-in': 'pop-in 0.22s ease-out',
        'slide-up': 'slide-up 0.25s ease-out',
        'fade-in': 'fade-in 0.2s ease-out',
        'sheet-up': 'sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
