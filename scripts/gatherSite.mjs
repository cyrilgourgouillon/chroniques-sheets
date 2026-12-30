/**
 * Puts the builds of the web applications together, as GitHub Pages serves them: Sheets at the root, the others in a
 * folder of their own.
 *
 *   npm run build:site
 */
import { cp, readFile, rm } from 'node:fs/promises';

const pathOf = (path) => new URL(`../${path}`, import.meta.url);
const SITE = 'dist/site/';
const APPS = [
  { from: 'apps/sheets/dist/', to: '' },
  { from: 'apps/dice/dist/', to: 'dice/' },
  { from: 'apps/portraits/dist/', to: 'portraits/' },
];

await rm(pathOf(SITE), { recursive: true, force: true });
for (const { from, to } of APPS) {
  // A page that asks for its files elsewhere would stay blank once it is online.
  const page = await readFile(pathOf(`${from}index.html`), 'utf8');
  if (!page.includes(`="/chroniques-sheets/${to}assets/`)) throw new Error(`${from} was not built for /chroniques-sheets/${to}`);
  await cp(pathOf(from), pathOf(SITE + to), { recursive: true });
  console.log(`${SITE}${to}`);
}
