import {
  clickToolbarAction, expect, expectSaved, openApp, test,
} from './fixtures.js';
import { runCommand, searchQuery } from './helpers/commands.js';
import { nextRolls } from './helpers/dice.js';

const gift = (page) => page.getByRole('region', { name: 'Braise' });
const sets = (page) => page.getByRole('radiogroup', { name: 'Jeu de dés' });

test('finds dice by playing and points to the notebook for the rest', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: [], deeds: { naturalOnes: 9 } }));
  });
  await openApp(page);
  // Nothing gives the collection away before its first find.
  const notebookHint = page.getByText('Des indices vous attendent dans le carnet.', { exact: true });
  await clickToolbarAction(page, 'Paramètres');
  await expect(sets(page)).toHaveCount(0);
  await expect(notebookHint).toHaveCount(0);
  await page.keyboard.press('Escape');

  await nextRolls(page, [[1, 20]]);
  await page.getByRole('button', { name: 'Lancer Initiative, +2' }).click();
  await expect(page.locator('.dice-flash').getByRole('status')).toContainText('Initiative');
  // The card waits for the dice to leave the table.
  await expect(gift(page)).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(gift(page)).toContainText('Dix 1 naturels');
  await gift(page).getByRole('button', { name: 'Les prendre' }).click();
  await expect(gift(page)).toHaveCount(0);
  await expectSaved(page, { jeu_de_des: 'ember' });

  await page.reload();
  await clickToolbarAction(page, 'Paramètres');
  await expect(sets(page).getByRole('radio')).toHaveCount(2);
  await expect(sets(page).getByRole('radio', { name: 'Braise' })).toBeChecked();
  await expect(notebookHint).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tout débloquer' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await searchQuery(page, 'dés secrets');
  await expect(page.getByText('Débloquer tous les jeux de dés')).toHaveCount(0);
  await runCommand(page, 'Os ancien');
  await expect(sets(page).getByRole('radio')).toHaveCount(3);
  await expect(notebookHint).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des')).hasCat)).toBe(false);
  await sets(page).getByRole('radio', { name: 'Os ancien' }).check();
  await expectSaved(page, { jeu_de_des: 'bone' });
});

test('rewards who uses the search, and lets a cat in after ten nights', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: ['night'], deeds: { commands: 23, nights: 9 } }));
  });
  await openApp(page);
  const camp = page.getByRole('img', { name: /feu de camp/ });
  await runCommand(page, 'repos long');
  // It watches from the woods before it dares to come.
  await expect(camp).toHaveAccessibleName('Votre personnage s’endort près d’un feu de camp. Deux yeux brillent dans le bois');
  await page.getByRole('button', { name: 'Finir le repos long' }).click();
  // Typing is not enough: only what is carried out counts.
  await searchQuery(page, 'repos long');
  await page.keyboard.press('Escape');
  const code = page.getByRole('region', { name: 'Pluie de code' });
  await expect(code).toHaveCount(0);
  await runCommand(page, 'repos long');
  await expect(camp).toHaveAccessibleName(/à côté d’un chat/);
  await code.getByRole('button', { name: 'Les prendre' }).click();
  await expectSaved(page, { jeu_de_des: 'code' });
});

test('a short rest is a meal, that rarely shows something else', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('chroniques-des', JSON.stringify({ found: ['night'], hasCat: true, deeds: { nights: 19 } })));
  await openApp(page);
  const meal = page.getByRole('img', { name: /casse la croûte/ });
  await runCommand(page, 'repos court');
  await expect(meal).toHaveAccessibleName(/sous l’œil d’un chat\. Un dragon passe/);
  // The same rest, whether it is looked at once or twice.
  await page.keyboard.press('Escape');
  await expect(meal).toHaveCount(0);
  await runCommand(page, 'repos court');
  await expect(meal).toHaveAccessibleName(/Un dragon passe/);
  // The dice change the sheet, not what goes by.
  await page.getByRole('button', { name: /Lancer un dé de vie/ }).click();
  await expect(page.locator('.dice-flash-total')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.drawer')).toContainText('2 / 5');
  await expect(meal).toHaveAccessibleName(/Un dragon passe/);
});

test('the cat comes to sit by the dice when nobody plays, purrs, then runs away for good', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => localStorage.setItem('chroniques-des', JSON.stringify({ found: ['night'], hasCat: true, deeds: { nights: 10 } })));
  await openApp(page);
  const cat = page.getByRole('button', { name: 'Caresser le chat' });
  await page.clock.runFor(60_000);
  await expect(cat).toHaveCount(0);
  // Something moved: the wait starts over.
  await page.mouse.move(60, 300);
  await page.clock.runFor(60_000);
  await expect(cat).toHaveCount(0);
  await page.clock.runFor(60_000);
  await expect(cat).toBeVisible();
  await cat.click();
  await page.clock.runFor(3000);
  await expect(cat).toBeVisible();
  await page.keyboard.press('Shift');
  await page.clock.runFor(10_000);
  await expect(cat).toHaveCount(0);
  await page.clock.runFor(200_000);
  await expect(cat).toHaveCount(0);
});

test('rewards a throw by hand, a copy of the sheet, and the care of a portrait', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) {
      localStorage.setItem('chroniques-des', JSON.stringify({ found: [], deeds: { handThrows: 29, copies: 2, touches: 19 } }));
    }
  });
  await openApp(page);
  const card = (name) => page.getByRole('region', { name });
  const leave = (name) => card(name).getByRole('button', { name: 'Plus tard' }).click();
  await clickToolbarAction(page, 'Paramètres');
  await page.getByRole('switch', { name: 'Lancer les dés à la main' }).check();
  await page.getByRole('button', { name: 'Terminé' }).click();
  // Dice put back on the table were not thrown.
  const die = page.locator('.dice-manual-die');
  await runCommand(page, 'd6');
  await expect(die).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(die).toHaveCount(0);
  await expect(card('Billard')).toHaveCount(0);
  await runCommand(page, 'd6');
  await die.press('Space');
  await expect(page.locator('.dice-flash-total')).toBeVisible();
  await page.keyboard.press('Enter');
  await leave('Billard');

  await Promise.all([page.waitForEvent('download'), runCommand(page, 'exporter ce personnage')]);
  await leave('Papier quadrillé');

  await page.keyboard.press('a');
  await page.getByRole('group', { name: 'Genre' }).getByRole('button', { name: 'Féminin' }).click();
  await expect(card('Pixels')).toContainText('Vingt retouches');
  await leave('Pixels');
});

test('opens the whole box to who knows a secret, then forgets it all', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  if (isMobile) {
    const d20 = page.locator('.chapters-die');
    for (let tap = 0; tap < 20; tap += 1) await d20.click();
  } else {
    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(key);
  }
  const box = page.getByRole('region', { name: 'La boîte à dés' });
  await expect(box.getByRole('listitem')).toHaveCount(15);
  // The card has nothing hidden to scroll to, and its pictures are there.
  expect(await box.evaluate((card) => card.scrollHeight - card.clientHeight)).toBeLessThanOrEqual(1);
  expect(await box.locator('.set-photo i').first().evaluate(async (photo) => {
    const image = new Image();
    [, image.src] = /url\("(.+?)"\)/.exec(getComputedStyle(photo).backgroundImage);
    await image.decode();
    return image.naturalWidth;
  })).toBeGreaterThan(400);
  // The letters of the code opened nothing else, and the taps left the dice panel as it was.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await box.getByRole('button', { name: 'Acier' }).click();
  await expect(box).toHaveCount(0);
  await expectSaved(page, { jeu_de_des: 'steel' });
  // The notebook has kept a tile for it.
  await clickToolbarAction(page, 'Le carnet');
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  await expect(notebook.getByRole('listitem').filter({ hasText: 'La boîte à dés' })).toContainText('avec Kaela');
  await expect(notebook.getByText('Il se rapproche, nuit après nuit')).toBeVisible();
  await expect(notebook.getByRole('button', { name: /^Le chat/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(notebook).toHaveCount(0);

  await clickToolbarAction(page, 'Paramètres');
  await expect(sets(page).getByRole('radio')).toHaveCount(16);
  await page.getByRole('button', { name: 'Oublier mes trouvailles' }).click();
  await page.getByRole('button', { name: 'Tout repart de zéro ?' }).click();
  await expect(sets(page)).toHaveCount(0);
  await expectSaved(page, { jeu_de_des: 'gems' });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des')))).toEqual({
    found: [], hasCat: false, cat: { coat: 'grey', collar: 'none', name: '' }, memories: {}, race: null, deeds: {}, themes: [],
  });
});

test('the notebook can erase all finds and secrets with confirmation', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: ['ember'], hasCat: true, deeds: { naturalOnes: 10 }, memories: { meow: { on: '2026-12-22T10:00:00Z', who: 'Kaela' } } }));
  });
  await openApp(page);
  await clickToolbarAction(page, 'Le carnet');
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  await notebook.getByRole('button', { name: 'Effacer toutes les trouvailles et les secrets' }).click();
  await expect(notebook).toBeVisible();
  await notebook.getByRole('button', { name: 'Tout repart de zéro ?' }).click();
  await expect(notebook).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des')))).toMatchObject({ found: [], hasCat: false, deeds: {}, memories: {}, themes: [], race: null });
});

test('opens the story and critical effect of a discovered dice set without spoiling missing sets', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chroniques-des', JSON.stringify({ found: ['ember'] })));
  await openApp(page);
  await clickToolbarAction(page, 'Le carnet');
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  await expect(notebook.getByRole('button', { name: 'Braise' })).toBeVisible();
  await expect(notebook.getByRole('button', { name: 'Acier' })).toHaveCount(0);
  await notebook.getByRole('button', { name: 'Braise' }).click();
  await expect(notebook).toContainText('Dix 1 naturels obtenus');
  await expect(notebook).toContainText('Les lancers libres ne les attisent pas.');
  await expect(notebook).toContainText('Au 20 naturel, le sol se fissure');
  await expect(notebook).toContainText('ne change ni les résultats ni les probabilités');
  await notebook.getByRole('button', { name: 'Retour au carnet' }).click();
  await expect(notebook.getByRole('button', { name: 'Braise' })).toBeFocused();
  await expect(notebook).not.toContainText('Dix 1 naturels obtenus');
});
