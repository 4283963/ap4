/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fef7ed',
          100: '#fdecd4',
          200: '#f9d5a8',
          300: '#f5b871',
          400: '#ef9038',
          500: '#ea7114',
          600: '#db570a',
          700: '#b63f0b',
          800: '#913210',
          900: '#762b10',
        },
        paper: {
          50: '#fdfaf6',
          100: '#f9f3e8',
          200: '#f5f0e8',
          300: '#e8dcc8',
          400: '#d4c4a8',
          500: '#b8a586',
          600: '#9e8b6a',
          700: '#8b4513',
          800: '#6b3a1a',
          900: '#5a3118',
        },
      },
    },
  },
  plugins: [],
};
