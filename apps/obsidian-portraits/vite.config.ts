import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pathOf = (path: string) => fileURLToPath(new URL(path, import.meta.url));
/** One script, one style and one manifest: all that Obsidian reads. */
export default defineConfig({
  root: pathOf('.'),
  build: {
    outDir: pathOf('./dist/chroniques-portraits'),
    emptyOutDir: true,
    lib: {
      entry: pathOf('./src/main.ts'), formats: ['cjs'], fileName: () => 'main.js', cssFileName: 'styles',
    },
    rollupOptions: { external: ['obsidian'], output: { exports: 'default' } },
  },
});
