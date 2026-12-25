import { ANY_SCREEN, characterName, expect, test } from './fixtures.js';
import { serveBuild } from './helpers/server.js';

const opening = (page) => page.locator('#opening');
const entryOf = (page) => page.locator('script[type="module"]').getAttribute('src');
const SHEET = { nom_personnage: 'Kaela', classe: 'Guerrière', niveau: '5', theme: 'wizard' };

let server;
test.beforeEach(async ({ page }) => {
  server = await serveBuild();
  await page.addInitScript((sheet) => {
    if (!localStorage.getItem('perso_sheet')) localStorage.setItem('perso_sheet', JSON.stringify(sheet));
    // Only the network counts here. Without a graphics card, the dice that get ready hold back the page that comes next.
    if (!localStorage.getItem('perso_preferences')) localStorage.setItem('perso_preferences', JSON.stringify({ animatedDice: false }));
  }, SHEET);
});
test.afterEach(() => server.close());

/** Opens the app, and waits for the whole of it to be kept. */
async function visit(page) {
  await page.goto(server.url);
  await expect(characterName(page)).toHaveText('Kaela');
  await expect.poll(() => page.evaluate(async () => {
    const manifest = await caches.match(new URL('./asset-manifest.json', window.location.href).href);
    return Boolean(manifest && navigator.serviceWorker.controller);
  }), { timeout: 20_000 }).toBe(true);
}

/** The entry of the page that is kept for the next time. */
const keptEntry = (page) => page.evaluate(async () => /assets\/[^"]+\.js/.exec(await (await caches.match(new URL('./', window.location.href).href)).text())[0]);

test('opens at once on a network that drags, and on one that fails', ANY_SCREEN, async ({ page }) => {
  await visit(page);
  server.network.pageDelay = 15_000;
  await page.reload({ waitUntil: 'commit', timeout: 5000 });
  await expect(characterName(page)).toHaveText('Kaela', { timeout: 5000 });
  server.network.pageDelay = 0;
  server.network.isLost = () => true;
  await page.reload({ waitUntil: 'commit' });
  await expect(characterName(page)).toHaveText('Kaela');
});

test('a new version waits until all of it is there, and leaves the one before it whole', ANY_SCREEN, async ({ page }) => {
  await visit(page);
  const first = await entryOf(page);

  // It comes too late, and one of its files does not come at all.
  Object.assign(server.network, { version: 'New', pageDelay: 2000, isLost: (file) => /index-.*New\.js/.test(file) });
  await page.reload();
  await expect(characterName(page)).toHaveText('Kaela');
  expect(await entryOf(page)).toBe(first);
  await page.waitForTimeout(2500);
  expect(first).toContain(await keptEntry(page));

  // Then all of it does, while the one before is still in use.
  server.network.isLost = () => false;
  await page.reload();
  await expect(characterName(page)).toHaveText('Kaela');
  expect(await entryOf(page)).toBe(first);
  await expect.poll(() => keptEntry(page), { timeout: 20_000 }).toContain('New.js');
  // What it had not asked for yet is still there for it.
  server.network.isLost = () => true;
  expect(await page.evaluate(async (file) => Boolean(await caches.match(new URL(file, window.location.href).href)), first)).toBe(true);
  await page.reload();
  await expect(characterName(page)).toHaveText('Kaela');
  expect(await entryOf(page)).toContain('New.js');
});

test('never keeps a page that is not the app, such as that of a hotel', ANY_SCREEN, async ({ page }) => {
  await visit(page);
  const kept = await keptEntry(page);
  server.network.isPortal = true;
  // It is shown: one has to sign in.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Bienvenue' })).toBeVisible();
  await page.waitForTimeout(500);
  expect(await keptEntry(page)).toBe(kept);
  Object.assign(server.network, { isPortal: false, isLost: () => true });
  await page.reload();
  await expect(characterName(page)).toHaveText('Kaela');
});

test('a die rolls until the sheet is there, in the colours and the language of the last visit', ANY_SCREEN, async ({ page }) => {
  await page.goto(server.url);
  await expect(characterName(page)).toHaveText('Kaela');
  await expect(opening(page)).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('chroniques-language', 'en'));
  const [blue] = await page.evaluate(() => [getComputedStyle(document.body).getPropertyValue('--page-a').trim()]);

  // As on a first visit, with a poor connection.
  await page.evaluate(async () => {
    await Promise.all((await navigator.serviceWorker.getRegistrations()).map((worker) => worker.unregister()));
    await Promise.all((await caches.keys()).map((key) => caches.delete(key)));
  });
  server.network.filesDelay = 2500;
  await page.reload({ waitUntil: 'commit' });
  await expect(opening(page).getByText('Rolling the dice…')).toBeVisible();
  await expect(opening(page).getByText('On lance les dés…')).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--opening-a').trim())).toBe(blue);
  await expect(characterName(page)).toHaveText('Kaela', { timeout: 30_000 });
  await expect(opening(page)).toHaveCount(0);
});
