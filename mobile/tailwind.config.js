/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#F26A21',
        'primary-soft': '#FDEBDD',
        ink: '#1E1E24',
        muted: '#8E9097',
        line: '#ECECEF',
        bg: '#F7F7F8',
        danger: '#D64545',
        success: '#2E9E5B',
      },
    },
  },
  plugins: [],
};