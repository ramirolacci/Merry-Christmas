/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pine: {
          950: '#0b2b1d',
          900: '#13422c',
          800: '#1b573b',
          700: '#236c49',
          600: '#2f825a',
          500: '#3f996d',
        },
        festive: {
          gold: '#facc15',
          goldDark: '#eab308',
          red: '#dc2626',
          redDark: '#b91c1c',
          cream: '#fefce8',
          navy: '#172554',
        },
      },
      fontFamily: {
        display: ['"Fredoka"', 'system-ui', 'sans-serif'],
        festive: ['"Berkshire Swash"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        festive: '0 12px 32px -8px rgba(7, 25, 16, 0.55)',
        glow: '0 0 20px rgba(250, 204, 21, 0.35)',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.45', transform: 'scale(0.85)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        twinkle: 'twinkle 1.8s ease-in-out infinite',
        float: 'float 3.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
