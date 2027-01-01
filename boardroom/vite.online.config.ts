import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** The connector's hashing needs Node, and the page never calls it. */
const noNodeHash: Plugin = {
  name: 'no-node-hash',
  enforce: 'pre',
  resolveId: (source, importer) => (source === './blob.mjs' && importer?.includes('/connector/src/') ? path.resolve(import.meta.dirname, 'web/src/online/blob.ts') : undefined),
};

/** The page that is put online: it reads a project from GitHub, and no server stands behind it. */
export default defineConfig({
  root: 'online',
  publicDir: '../web/public',
  plugins: [noNodeHash, react()],
  css: { postcss: path.resolve(import.meta.dirname, 'web') },
  server: { fs: { allow: ['../..'] } },
  build: { outDir: '../dist-online', emptyOutDir: true, assetsInlineLimit: 0 },
});
