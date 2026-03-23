/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif:  ['Instrument Serif', 'Georgia', 'serif'],
        mono:   ['DM Mono', 'Courier New', 'monospace'],
        sans:   ['Plus Jakarta Sans', 'sans-serif'],
      },
      colors: {
        bg:      '#07080a',
        bg2:     '#0d0f12',
        bg3:     '#141618',
        accent:  '#3b82f6',
        accent2: '#60a5fa',
      },
    },
  },
  plugins: [],
}
