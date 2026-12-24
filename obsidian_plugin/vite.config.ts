import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pathOf = (path: string) => fileURLToPath(new URL(path, import.meta.url));
/** One script, one style and one manifest: all that Obsidian reads. */
export default defineConfig({
  root: pathOf('.'),
  plugins: [{
    // The sheet also lets one throw the dice by hand. There is no use for it here.
    name: 'no-hand',
    enforce: 'pre',
    resolveId: (source) => (source === './manualThrow' ? pathOf('./src/noHand.ts') : null),
  }],
  resolve: { alias: { '@': pathOf('../src') } },
  build: {
    outDir: pathOf('./dist/chroniques-des'),
    emptyOutDir: true,
    // The photographs of the dice go into the script: Obsidian does not serve the other files of a plugin.
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    lib: {
      entry: pathOf('./src/main.ts'), formats: ['cjs'], fileName: () => 'main.js', cssFileName: 'styles',
    },
    rollupOptions: { external: ['obsidian'], output: { exports: 'default' } },
  },
});
