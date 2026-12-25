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
