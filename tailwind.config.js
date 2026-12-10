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
        brand: { DEFAULT: '#6E1424', dark: '#4A0E1A', ink: v('brand-ink') }, // ink = brand color for text (lighter in Dark mode)
        accent: '#F2B705',
        surface: v('surface'), // cards, tables, inputs, header
        stone,
      },
      borderColor: { DEFAULT: v('stone-200') },
    },
  },
};
