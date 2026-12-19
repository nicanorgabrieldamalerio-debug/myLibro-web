import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  build: {
    // The PDF.js reader is loaded only when someone opens an e-book, so its large file does not slow the app.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      // Save the PDF.js worker as .js (not .mjs): some servers, including older Nginx, send .mjs with the wrong type and the reader would not start.
      output: { assetFileNames: a => (a.names?.[0] || a.name || '').endsWith('.mjs') ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]' },
    },
  },
});
