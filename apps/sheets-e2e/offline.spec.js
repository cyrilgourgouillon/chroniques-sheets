import {
  ANY_SCREEN, characterName, expect, finishPanel, openApp, openChapter, panel, test,
} from './fixtures.js';

test('serves the app shell and lazy markdown preview offline', ANY_SCREEN, async ({ page, context }) => {
  await openApp(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const cacheState = await page.evaluate(async () => {
    const shell = await caches.match(new URL('./', location.href).href);
    const cacheNames = await caches.keys();
    const cache = cacheNames.length ? await caches.open(cacheNames[0]) : null;
    const cachedUrls = cache ? (await cache.keys()).map((request) => request.url) : [];
    return { shellStatus: shell?.status ?? null, cachedUrls };
  });
  expect(cacheState.shellStatus, 'the service worker precaches the app shell').toBe(200);
  expect(cacheState.cachedUrls.some((url) => url.includes('MarkdownPreview-') && url.endsWith('.js'))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(characterName(page)).toHaveText('Kaela');

  await openChapter(page, 'Histoire');
  await page.getByRole('button', { name: 'Modifier : Notes' }).click();
  await panel(page).getByRole('textbox', { name: 'Notes' }).fill('**Modifiée hors ligne**');
  await finishPanel(page);
  await expect(page.locator('#section-notes .prose strong')).toHaveText('Modifiée hors ligne');
});

test('leaves the other applications of the site alone', ANY_SCREEN, async ({ page, context }) => {
  await openApp(page);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.evaluate(() => fetch('./dice/assets/anything.js'));
  expect(await page.evaluate(async () => (await caches.match(new URL('./dice/assets/anything.js', window.location.href).href)) ?? null)).toBeNull();
  await context.setOffline(true);
  // The sheet in its place would be worse than no page at all.
  await expect(page.goto('./dice/')).rejects.toThrow(/ERR_INTERNET_DISCONNECTED/);
});
