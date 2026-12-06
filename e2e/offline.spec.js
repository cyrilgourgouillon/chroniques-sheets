import {
  expect, field, openApp, test,
} from './fixtures.js';

test('serves the app shell and lazy markdown preview offline', async ({ page, context }) => {
  await openApp(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const cacheState = await page.evaluate(async () => {
    const shell = await caches.match(`${location.origin}/chroniques-sheets/`);
    const cacheNames = await caches.keys();
    const cache = cacheNames.length ? await caches.open(cacheNames[0]) : null;
    const cachedUrls = cache ? (await cache.keys()).map((request) => request.url) : [];
    return { shellStatus: shell?.status ?? null, cachedUrls };
  });
  expect(cacheState.shellStatus, 'the service worker precaches the app shell').toBe(200);
  expect(cacheState.cachedUrls.some((url) => url.includes('MarkdownPreview-') && url.endsWith('.js'))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(field(page, 'nom_personnage')).toHaveValue('Kaela');

  const notes = page.locator('#section-notes textarea');
  await notes.fill('**Modifiée hors ligne**');
  await page.locator('#section-notes .markdown-toggle').click();
  await expect(page.locator('#section-notes .markdown-preview strong')).toHaveText('Modifiée hors ligne');
});
