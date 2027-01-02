import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** The connector's hashing needs Node, and the page never calls it. */
const noNodeHash: Plugin = {
  name: 'no-node-hash',
  enforce: 'pre',
  resolveId: (source, importer) => (source === './blob.mjs' && importer?.includes('/connector/src/') ? path.resolve(import.meta.dirname, 'web/src/online/blob.ts') : undefined),
};

/** The public part of the GitHub app, which the function reads too, written into the page. */
const githubApp: Plugin = {
  name: 'github-app',
  transformIndexHtml: () => {
    const { clientId, slug, origin } = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'function/app.json'), 'utf8')) as { clientId: string; slug: string; origin: string };
    return [{ tag: 'meta', attrs: { name: 'github-app', 'data-client-id': clientId, 'data-slug': slug, 'data-origin': origin }, injectTo: 'head' }];
  },
};

/** One stamp for each build, in the page's code and in version.json, so that an open page can tell that a newer one is live. */
const build = new Date().toISOString();
const versionFile: Plugin = {
  name: 'version-file',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) }); },
};

/** The page that is put online: it reads a project from GitHub, and no server stands behind it. */
export default defineConfig({
  root: 'online',
  publicDir: '../web/public',
  plugins: [noNodeHash, githubApp, versionFile, react()],
  define: { __BUILD__: JSON.stringify(build) },
  css: { postcss: path.resolve(import.meta.dirname, 'web') },
  // The sign-in function does not run here: only the deployed page signs in.
  server: { fs: { allow: ['../..'] } },
  build: { outDir: '../dist-online', emptyOutDir: true, assetsInlineLimit: 0 },
});
