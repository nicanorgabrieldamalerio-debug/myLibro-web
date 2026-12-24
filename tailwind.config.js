// Theme colors come from CSS variables (see src/index.css), so Light and Dark mode
// switch every page at once when <html> gets the "dark" class.
const v = name => `rgb(var(--${name}) / <alpha-value>)`;
const stone = Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map(n => [n, v(`stone-${n}`)]));

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#FFBCD9', dark: '#5C2340', on: '#4A0E2A', ink: v('brand-ink') }, // ink = brand color for text (lighter in Dark mode)
        accent: '#FF8FC3',
        surface: v('surface'), // cards, tables, inputs, header
        stone,
      },
      borderColor: { DEFAULT: v('stone-200') },
    },
  },
};
