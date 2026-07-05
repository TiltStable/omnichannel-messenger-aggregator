/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Цвета мессенджеров
        wa: '#25D366',
        tg: '#229ED9',
        mx: '#FF6B35',
      },
    },
  },
  plugins: [],
};
