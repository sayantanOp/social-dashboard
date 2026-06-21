/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F7FB',
        surface: '#FFFFFF',
        ink: '#15161A',
        muted: '#6B6F7B',
        line: '#E4E4EC',
        indigo: {
          DEFAULT: '#5B5BD6',
          dark: '#4646B5',
          light: '#EEEEFC',
        },
        coral: {
          DEFAULT: '#FF6B5B',
          dark: '#E04F40',
          light: '#FFEDEA',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 16px rgba(21, 22, 26, 0.05)',
        card: '0 1px 2px rgba(21,22,26,0.04), 0 8px 24px rgba(21,22,26,0.06)',
      },
    },
  },
  plugins: [],
};
