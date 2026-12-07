import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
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
