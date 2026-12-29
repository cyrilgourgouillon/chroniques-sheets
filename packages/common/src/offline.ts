import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

interface OfflineOptions {
  /** Begins the name of its cache. Two applications of the same site never share one. */
  'name': string;
  /** The folders of the other applications published inside this one. */
  neighbours?: readonly string[];
}

/** Writes the service worker of an application next to its page, and the list of files that it keeps. */
export const offline = ({ name, neighbours = [] }: OfflineOptions): Plugin => ({
  name: 'offline',
  apply: 'build',
  config: () => ({ build: { manifest: 'asset-manifest.json' } }),
  generateBundle() {
    const worker = readFileSync(new URL('../offline/worker.js', import.meta.url), 'utf8');
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker.replace('__APP__', () => JSON.stringify({ name, neighbours })) });
  },
});
