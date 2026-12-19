/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pine: {
          950: '#081d14',
          900: '#0d291d',
          850: '#103122',
          800: '#143c2a',
          700: '#1d5039',
          600: '#27674a',
          500: '#35805e',
        },
        festive: {
          gold: '#ecc44d',
          goldDark: '#d4a72c',
          red: '#8f1d23',
          redDark: '#6b1217',
          cream: '#f7f3e3',
          navy: '#152245',
        },
      },
      fontFamily: {
        display: ['"Fredoka"', 'system-ui', 'sans-serif'],
        festive: ['"Berkshire Swash"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        festive: '0 20px 44px -16px rgba(3, 14, 9, 0.72)',
        glow: '0 6px 24px -6px rgba(236, 196, 77, 0.35)',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '0.95', transform: 'scale(1)' },
          '50%': { opacity: '0.45', transform: 'scale(0.88)' },
        },
      },
      animation: {
        twinkle: 'twinkle 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
