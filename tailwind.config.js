/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./*.html",
    "./**/*.html",
    "./assets/**/*.js",
    "!./node_modules/**",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
