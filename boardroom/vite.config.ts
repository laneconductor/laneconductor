import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'web',
  plugins: [react()],
  // Fonts stay files: the page's content policy allows nothing inline.
  build: { outDir: '../dist', emptyOutDir: true, assetsInlineLimit: 0 },
});
