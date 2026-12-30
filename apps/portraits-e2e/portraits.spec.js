import { readFile } from 'node:fs/promises';
import { expect, test as base } from '@playwright/test';

/** For a test that would find the same on any screen: it only runs on the desktop. */
const ANY_SCREEN = { tag: '@any-screen' };

const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await use(page);
    expect(errors, 'uncaught browser errors').toEqual([]);
  },
});

const button = (page, name) => page.getByRole('button', { name, exact: true });
const people = (page) => page.locator('.group [data-person]');
/** The radios lie under their label. */
const pick = (page, question, answer) => page.getByRole('radiogroup', { name: question, exact: true }).getByRole('radio', { name: answer, exact: true }).check({ force: true });
const part = (page, name) => pick(page, 'Partie du personnage', name);
const drawer = (page, name) => page.getByRole('dialog', { name });
/** What a phone keeps behind the bar at the bottom. Elsewhere it is beside the wall. */
const behindTab = async (page, name) => {
  const tab = page.locator('.tabs').getByRole('button', { name, exact: true });
  if (await tab.isVisible()) await tab.click();
};
const drawAll = async (page, trade) => {
  await behindTab(page, 'Chercher');
  await pick(page, 'Métier', trade);
  const search = drawer(page, 'Chercher');
  await (await search.isVisible() ? search : page).getByRole('button', { name: 'Tirer huit personnes', exact: true }).click();
  await expect(search).toHaveCount(0);
};
const downloaded = async (page, act) => {
  const [download] = await Promise.all([page.waitForEvent('download'), act()]);
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
};
const isPng = ({ bytes }) => bytes.subarray(1, 4).toString() === 'PNG';

test('draws smiths, picks one, dresses them, and finds them again after a reload', async ({ page }) => {
  await page.goto('./');
  await expect(people(page)).toHaveCount(8);
  await drawAll(page, 'Forgeron');
  await expect(people(page).filter({ hasText: /Forgeron/ })).toHaveCount(8);

  await people(page).nth(2).click();
  await pick(page, 'Émotion', 'Tire la tronche');
  await part(page, 'Accessoires');
  await pick(page, 'Dans une main', 'Arc');
  await page.getByRole('button', { name: /^Dans l’autre main/ }).click();
  await expect(page.getByText('Les deux mains sont prises.')).toBeVisible();
  await page.getByRole('button', { name: /^Dans une main/ }).click();
  await pick(page, 'Dans une main', 'Chope');
  await page.getByRole('button', { name: /^Dans l’autre main/ }).click();
  await pick(page, 'Dans l’autre main', 'Bourse');
  await page.getByLabel('Son nom').fill('Maude');
  await button(page, 'Garder').click();
  // The name is not a change like the others: it survives the undo.
  await button(page, 'Annuler').click();
  await expect(page.getByRole('button', { name: /^Dans l’autre main Bourse/ })).toHaveCount(0);
  await expect(page.getByLabel('Son nom')).toHaveValue('Maude');

  await page.reload();
  await expect(people(page).filter({ hasText: 'Maude' })).toHaveCount(1);
  await behindTab(page, 'Gardés');
  await page.getByRole('region', { name: 'Sans dossier' }).getByRole('button', { name: 'Maude' }).click();
  await expect(page.getByRole('button', { name: /^Émotion Tire la tronche/ })).toBeVisible();
  await part(page, 'Accessoires');
  await expect(page.getByRole('button', { name: /^Dans une main Chope/ })).toBeVisible();
});

test('goes back to a group that went by too fast, and draws others of the same kind', ANY_SCREEN, async ({ page }) => {
  await page.goto('./');
  const ids = () => people(page).evaluateAll((all) => all.map(({ dataset }) => dataset.person));
  const first = await ids();
  await button(page, 'Tirer huit personnes').click();
  await expect.poll(ids).not.toEqual(first);
  await button(page, 'Groupe précédent').click();
  await expect.poll(ids).toEqual(first);
  const trade = await people(page).first().locator('b').innerText();
  await people(page).first().click();
  await button(page, 'Dans le même genre').click();
  await expect(people(page)).toHaveCount(8);
  expect((await ids())[0], 'whoever was chosen leads the group').toBe(first[0]);
  await expect(people(page).filter({ hasText: trade.slice(0, 5) })).toHaveCount(8);
  // The keyboard goes back and forth without losing its place.
  await people(page).nth(1).press('Enter');
  await expect(button(page, 'Revenir au groupe')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(people(page).nth(1)).toBeFocused();
});

test('takes a token and a portrait, then a numbered group in one file', async ({ page }) => {
  await page.goto('./');
  await drawAll(page, 'Garde');
  await people(page).first().click();
  await part(page, 'Jeton');
  await pick(page, 'Anneau', 'Ennemi');
  await button(page, 'Un de plus').click();
  await page.getByRole('radiogroup', { name: 'État' }).getByRole('radio').nth(1).check({ force: true });
  await button(page, 'Emporter').click();
  const one = drawer(page, 'Emporter');
  await expect(one.getByRole('button', { name: 'Copier le compagnon' })).toBeDisabled();
  const token = await downloaded(page, () => one.getByRole('button', { name: 'Enregistrer : Jeton' }).click());
  expect([token.name, isPng(token), token.bytes.readUInt32BE(16)]).toEqual(['garde-1-jeton.png', true, 512]);
  const portrait = await downloaded(page, () => one.getByRole('button', { name: 'Enregistrer : Portrait' }).click());
  expect([portrait.name, isPng(portrait), portrait.bytes.readUInt32BE(20)]).toEqual(['garde-1.png', true, 896]);
  await page.keyboard.press('Escape');

  await button(page, 'Revenir au groupe').click();
  await button(page, 'Emporter le groupe').click();
  await expect(drawer(page, 'Emporter').getByRole('switch', { name: /Numéroter/ })).toBeChecked();
  const zip = await downloaded(page, () => drawer(page, 'Emporter').getByRole('button', { name: 'Enregistrer 8 images' }).click());
  expect(zip.name).toBe('portraits-8.zip');
  const text = zip.bytes.toString('latin1');
  for (let guard = 1; guard <= 8; guard += 1) expect(text).toContain(`garde-${guard}-jeton.png`);
});

test('welcomes a character of Sheets, and gives them back', ANY_SCREEN, async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.copied = text; } } }));
  await page.goto('./');
  await button(page, 'Importer un personnage').click();
  const bring = drawer(page, 'Importer');
  await bring.getByLabel('Portrait ou fiche').fill('Salut !');
  await bring.getByRole('button', { name: 'Importer', exact: true }).click();
  await expect(bring.getByRole('status')).toHaveText('Ce n’est ni un portrait ni une fiche.');
  await bring.getByLabel('Choisir un fichier').setInputFiles('docs/exemple-personnage.json');
  await expect(page.getByLabel('Son nom')).toHaveValue('Isolde Brumefer');
  await button(page, 'Emporter').click();
  await drawer(page, 'Emporter').getByRole('button', { name: 'Copier le compagnon' }).click();
  await expect(drawer(page, 'Emporter').getByRole('status')).toContainText('Copié.');
  const code = JSON.parse(await page.evaluate(() => window.copied));
  expect(Object.keys(code)).toEqual(['character', 'life', 'other']);
  expect(code.character.identity).toMatchObject({ characterName: 'Isolde Brumefer' });
  expect(code.other).toMatchObject({ avatar_mood: 'smile', avatar_second_item: 'mug' });
  // A style is for a character who has a name already.
  await drawer(page, 'Emporter').getByRole('button', { name: 'Copier le style' }).click();
  await expect(drawer(page, 'Emporter').getByRole('status')).toContainText('Style copié.');
  const style = JSON.parse(await page.evaluate(() => window.copied));
  expect(style).toEqual({ character: { ...code.character, identity: {} }, other: code.other });
});

test('puts people in folders, saves them, and brings them back in another browser', async ({ browser, page }) => {
  await page.goto('./');
  for (const [seat, name] of [[0, 'Brok'], [1, 'Lys']]) {
    await people(page).nth(seat).click();
    await page.getByLabel('Son nom').fill(name);
    await button(page, 'Garder').click();
    await button(page, 'Dossier : aucun').click();
    // The list closes on the answer.
    if (seat) await page.getByRole('radiogroup', { name: 'Dossier' }).getByRole('radio', { name: 'Le port' }).click({ force: true });
    else {
      await page.getByLabel('Nouveau dossier').fill('Le port');
      await button(page, 'Créer').click();
    }
    await expect(button(page, 'Dossier : Le port')).toBeVisible();
    await button(page, 'Revenir au groupe').click();
  }
  await behindTab(page, 'Gardés');
  const port = page.getByRole('region', { name: 'Le port' });
  await expect(port.locator('[data-person]')).toHaveText(['Brok', 'Lys']);
  await port.getByRole('button', { name: 'Renommer' }).click();
  await page.getByLabel('Nom du dossier').fill('Les docks');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Les docks' })).toBeVisible();
  await expect(page.getByText('Ils ne sont que dans ce navigateur.')).toBeVisible();
  const backup = await downloaded(page, () => button(page, 'Sauvegarder').click());
  expect(backup.name).toMatch(/^chroniques-portraits-\d{4}-\d\d-\d\d\.json$/);
  await expect(page.getByText('Ils ne sont que dans ce navigateur.')).toHaveCount(0);

  const elsewhere = await browser.newPage({ viewport: page.viewportSize(), locale: 'fr-FR' });
  try {
    await elsewhere.goto(page.url());
    await button(elsewhere, 'Réglages').click();
    const file = { name: backup.name, mimeType: 'application/json', buffer: backup.bytes };
    await drawer(elsewhere, 'Réglages').getByLabel('Restaurer un fichier').setInputFiles(file);
    await expect(drawer(elsewhere, 'Réglages').getByRole('status')).toHaveText('2 de retour, 0 déjà là.');
    await drawer(elsewhere, 'Réglages').getByLabel('Restaurer un fichier').setInputFiles(file);
    await expect(drawer(elsewhere, 'Réglages').getByRole('status')).toHaveText('0 de retour, 2 déjà là.');
    await elsewhere.keyboard.press('Escape');
    await behindTab(elsewhere, 'Gardés');
    await expect(elsewhere.getByRole('region', { name: 'Les docks' }).locator('[data-person]')).toHaveText(['Brok', 'Lys']);
  } finally {
    await elsewhere.close();
  }
});

test('speaks English, wears another theme, and works with no network', ANY_SCREEN, async ({ context, page }) => {
  await page.goto('./');
  await pick(page, 'Métier', 'Garde');
  await pick(page, 'Espèce', 'Humain');
  await button(page, 'Tirer huit personnes').click();
  await expect(people(page).first()).toHaveText(/^GardeHumaine?$/);
  await button(page, 'Réglages').click();
  await drawer(page, 'Réglages').getByText('Thème').click();
  await drawer(page, 'Réglages').getByRole('button', { name: 'Barde' }).click();
  await pick(page, 'Langue', 'English');
  await expect(drawer(page, 'Settings')).toBeVisible();
  await page.keyboard.press('Escape');
  // Those who were there already change language as well.
  await expect(people(page)).toHaveText(Array(8).fill('GuardHuman'));
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'bard');
  await button(page, 'Draw eight people').click();
  await expect(people(page)).toHaveCount(8);
  await context.setOffline(false);
});

test('a finger finds everything on a small screen, and nothing sticks out', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  expect(await width()).toBe(320);
  await people(page).first().click();
  for (const name of ['Tenue', 'Accessoires', 'Décor', 'Jeton']) {
    await part(page, name);
    expect(await width(), name).toBe(320);
  }
  await button(page, 'Emporter').click();
  await expect(drawer(page, 'Emporter').getByRole('img')).toHaveCount(2);
  await drawer(page, 'Emporter').getByRole('button', { name: 'Préparer l’avis' }).click();
  await expect(drawer(page, 'Emporter').getByRole('img')).toHaveCount(3);
  expect(await width()).toBe(320);
});

test('puts a price on somebody, and finds the poster as it was left', async ({ page }) => {
  await page.goto('./');
  await people(page).first().click();
  await page.getByLabel('Son nom').fill('Berthe');
  await button(page, 'Garder').click();
  await button(page, 'Emporter').click();
  const take = drawer(page, 'Emporter');
  await take.getByRole('button', { name: 'Préparer l’avis' }).click();
  await pick(page, 'Avis', 'Disparu');
  await take.getByLabel('Pourquoi').fill('Partie chercher du sel');
  await take.getByLabel('Récompense').fill('10 po');
  const poster = take.getByRole('img', { name: /^Disparue?\. .* Berthe\. Partie chercher du sel\. Récompense : 10 po$/ });
  await expect(poster).toBeVisible();
  const file = await downloaded(page, () => take.getByRole('button', { name: 'Enregistrer l’avis' }).click());
  expect([file.name, isPng(file)]).toEqual(['avis-berthe.png', true]);
  await page.reload();
  await people(page).first().click();
  await button(page, 'Emporter').click();
  await expect(poster).toBeVisible();
});

test('finds the characters of Sheets in the same browser, and leaves their sheet alone', ANY_SCREEN, async ({ page }) => {
  const sheets = JSON.stringify({
    schemaVersion: 1,
    characters: { a: { id: 'a', data: { nom_personnage: 'Kaela', classe: 'Guerrière', avatar_race: 'elf', avatar_gender: 'female', notes: 'Un secret.' } } },
  });
  await page.goto('./');
  await button(page, 'Importer un personnage').click();
  await expect(drawer(page, 'Importer').getByText('Vos personnages')).toHaveCount(0);
  await page.evaluate((stored) => localStorage.setItem('perso_characters', stored), sheets);
  await page.reload();
  await button(page, 'Importer un personnage').click();
  await drawer(page, 'Importer').getByRole('button', { name: 'Kaela' }).click();
  await expect(page.getByLabel('Son nom')).toHaveValue('Kaela');
  await part(page, 'Jeton');
  await pick(page, 'Anneau', 'Allié');
  expect(await page.evaluate(() => localStorage.getItem('perso_characters'))).toBe(sheets);
});

test('opens in the language of the browser, and leads to the others of the family', ANY_SCREEN, async ({ browser, baseURL }) => {
  const context = await browser.newContext({ locale: 'en-GB' });
  const page = await context.newPage();
  await page.goto(baseURL);
  await button(page, 'Settings').click();
  const links = drawer(page, 'Settings').getByRole('link');
  await expect(links).toHaveText([/^Chroniques Sheets/, /^Chroniques Dice/]);
  expect(await links.evaluateAll((all) => all.map(({ pathname }) => pathname))).toEqual(['/chroniques-sheets/', '/chroniques-sheets/dice/']);
  await context.close();
});
