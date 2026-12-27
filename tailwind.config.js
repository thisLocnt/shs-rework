const colors = require('./theme/colors');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // the web build crashes with the default, 'media'
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors,
      fontFamily: {
        display: ['PressStart2P'], // titles and numbers, no Vietnamese letters
        body: ['VT323'], // everything else, covers Vietnamese
      },
    },
  },
  plugins: [],
};
