import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

/**
 * The stylesheet comes after what shows while the app opens: a browser paints nothing until it has the ones above.
 * React still waits for it.
 */
const openFirst = (): Plugin => ({
  name: 'open-first',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const sheets = html.match(/\s*<link rel="stylesheet"[^>]*>/g) ?? [];
      return sheets.reduce((page, sheet) => page.replace(sheet, ''), html).replace('</body>', () => `${sheets.map((sheet) => `  ${sheet.trim()}\n`).join('')}  </body>`);
    },
  },
});

export default defineConfig({
  plugins: [react(), openFirst()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  base: '/chroniques-sheets/',
  build: {
    // read by public/sw.js to precache every build file, lazily loaded chunks included
    manifest: 'asset-manifest.json',
  },
});
