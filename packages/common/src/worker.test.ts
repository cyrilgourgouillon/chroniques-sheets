import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const SITE = 'https://site.test/chroniques-sheets/';

/** Whether the service worker of Sheets answers for an address, or leaves it to the network. */
function openWorker() {
  const listeners: Record<string, (event: object) => void> = {};
  const source = readFileSync(new URL('../offline/worker.js', import.meta.url), 'utf8').replace('__APP__', JSON.stringify({ name: 'chroniques-sheets', neighbours: ['./dice/', './portraits/'] }));
  const caches = { match: async () => undefined, open: async () => ({ put: async () => {} }) };
  runInNewContext(source, {
    self: { location: new URL(`${SITE}sw.js`), addEventListener: (name: string, listener: (event: object) => void) => { listeners[name] = listener; } },
    URL,
    caches,
    setTimeout,
    fetch: async () => new Response(),
  });
  return (address: string) => {
    let isAnswered = false;
    listeners.fetch({
      request: { method: 'GET', mode: 'navigate', url: new URL(address, SITE).href },
      respondWith: (answer: Promise<unknown>) => { isAnswered = true; answer.catch(() => {}); },
      waitUntil: (work: Promise<unknown>) => { work.catch(() => {}); },
    });
    return isAnswered;
  };
}

test('the other applications of the site are left alone, however their address is written', () => {
  const answers = openWorker();
  for (const address of ['dice/', 'dice', 'dice?from=sheet', 'portraits/', 'portraits', 'portraits/index.html', 'https://elsewhere.test/']) assert.equal(answers(address), false, address);
  for (const address of ['./', 'index.html', 'dice-of-mine', 'portraits.json']) assert.equal(answers(address), true, address);
});
