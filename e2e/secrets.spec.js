import {
  ANY_SCREEN, clickToolbarAction, editCard, expect, finishPanel, openApp, openChapter, openSettings, panel, restingBox, revealToolbarActions, test,
} from './fixtures.js';
import { runCommand, searchQuery } from './helpers/commands.js';
import { nextRolls, rollNormally } from './helpers/dice.js';

const palette = (page) => page.locator('.palette-body');
const notebook = (page) => page.getByRole('dialog', { name: 'Le carnet' });
const showClues = (page) => notebook(page).getByRole('switch', { name: /^Afficher les indices/ }).check({ force: true });
/** Before the page loads: what the games have already given. */
const withFinds = (page, finds) => page.addInitScript((stored) => {
  if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify(stored));
}, finds);
const finds = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des') ?? '{}'));

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('answers a secret word only once it is said, and writes it in a notebook', ANY_SCREEN, async ({ page }) => {
  await page.clock.install();
  await openApp(page);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 10_000));
  await revealToolbarActions(page);
  await expect(page.locator('#btn-notebook')).toHaveCount(0);
  await page.keyboard.press('Escape');

  // Typed in full, the word gives nothing away.
  const search = await searchQuery(page, 'taverne');
  await expect(palette(page)).toHaveText(/^Rien ne correspond/);
  await search.press('Enter');
  const stage = palette(page).locator('.secret-stage');
  await expect(stage.getByRole('img', { name: 'Une chope et une bougie sur un comptoir' })).toBeVisible();
  const rumour = await stage.getByRole('status').innerText();
  await stage.getByRole('button', { name: 'Écouter à une autre table' }).click();
  await expect(stage.getByRole('status')).not.toHaveText(rumour);

  await runCommand(page, 'mimique');
  await stage.getByRole('button', { name: 'Ouvrir le coffre' }).click();
  await expect(stage.getByRole('status')).toContainText('C’était un mimique');
  await runCommand(page, 'tricher');
  await expect(stage.getByRole('status')).toHaveText('Le dé a tout vu.');
  await page.keyboard.press('Escape');

  const notice = page.locator('#notebook-notice');
  await page.clock.fastForward(4200);
  await expect(notice).toContainText('« Le carnet » est disponible dans le menu en haut de l’écran.');
  await expect(notice.locator('svg')).toBeVisible();
  await page.clock.fastForward(3000);
  await expect(notice).toBeVisible();

  await clickToolbarAction(page, 'Le carnet');
  await expect(notice).toHaveCount(0);
  // Discoveries stay in order and the remaining secrets each get a clue, for who asks for it.
  await showClues(page);
  const secretLists = notebook(page).locator('.postcards--secrets');
  const tiles = secretLists.first().getByRole('listitem');
  await expect(tiles).toHaveCount(12);
  for (const [index, word] of ['taverne', 'mimique', 'tricher'].entries()) {
    await expect(tiles.nth(index)).toContainText(word);
    await expect(tiles.nth(index)).toContainText('avec Kaela');
  }
  await expect(secretLists.first().locator('p small')).toHaveText(Array(9).fill(/\S/));
  await expect(secretLists.last().locator('p small')).toHaveText(Array(16).fill(/\S/));
  await expect(secretLists.first().getByText(/Il reconnaîtrait sa propre voix/)).toBeVisible();
  await expect(secretLists.last().getByText(/Il s’approche quand la table a oublié de bouger/)).toBeVisible();
  await expect(notebook(page).getByRole('heading', { name: 'Secrets' })).toContainText('3 / 28');
  await expect(notebook(page)).toContainText('La recherche comprend encore 9 mots');
  await expect(notebook(page)).toContainText('Il se nourrit de vos échecs.');
  const tavern = tiles.first().getByRole('button');
  await tavern.click();
  await expect(notebook(page).getByRole('heading', { name: 'Le chemin de la découverte' })).toBeVisible();
  await expect(notebook(page)).toContainText('Le nom d’un refuge des voyageurs');
  await expect(notebook(page)).toContainText('Au comptoir, des rumeurs vous attendent.');
  await notebook(page).getByRole('button', { name: 'Retour au carnet' }).click();
  await expect(tavern).toBeFocused();
  await page.keyboard.press('Escape');

  // Later discoveries use the same luminous notice and are not overwritten by a normal status.
  await page.clock.fastForward(7100);
  await expect(notice).not.toBeVisible();
  await runCommand(page, 'nox');
  const secretNotice = page.locator('#secret-notice');
  await expect(secretNotice).toContainText('Il fait bien sombre');
  await page.clock.fastForward(4200);
  await expect(notice).toContainText('Une page de plus dans le carnet');
  await runCommand(page, 'lumos');
  await expect(notice).toBeVisible();
  await expect(secretNotice).toContainText('Et la lumière fut.');
  await expect(secretNotice).toBeVisible();
  const [secretBounds, notebookBounds] = await Promise.all([secretNotice.boundingBox(), notice.boundingBox()]);
  expect(secretBounds.y + secretBounds.height).toBeLessThanOrEqual(notebookBounds.y);
  // The two gold notices coexist; routine commands still use the ordinary status.
  await runCommand(page, '+10 po');
  await expect(page.locator('#save-status')).toBeVisible();
  await expect(notice).toBeVisible();
  await page.clock.fastForward(5000);
  await expect(notice).toBeVisible();
  await page.clock.fastForward(5500);
  await expect(notice).not.toBeVisible();
});

test('the notice of a new page opens the notebook, even over a window', async ({ page, isMobile }) => {
  await withFinds(page, { found: ['ember'], memories: { mellon: { on: '2026-12-22T10:00:00.000Z', who: 'Isolde' } } });
  await openApp(page);
  const notice = page.locator('#notebook-notice');
  await runCommand(page, 'yeepee');
  await openSettings(page, 'Dés');
  await expect(notice).toContainText('Une page de plus dans le carnet', { timeout: 9000 });
  // Nothing outside of the window answers by itself: this goes through to it.
  // It takes a moment before it answers, for who was about to press something else.
  await expect(notice.locator('[data-settled]')).toBeVisible();
  const { x, y, width, height } = await restingBox(notice);
  if (isMobile) await page.touchscreen.tap(x + width / 2, y + height / 2);
  else await page.mouse.click(x + width / 2, y + height / 2);
  await expect(notebook(page)).toBeVisible();
  await expect(notice).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Paramètres de la fiche' })).toBeHidden();
  await page.keyboard.press('Escape');

  // Without any window, it is a button like any other.
  await runCommand(page, 'nox');
  await notice.getByRole('button', { name: /Une page de plus dans le carnet/ }).press('Enter', { timeout: 9000 });
  await expect(notebook(page)).toBeVisible();
  await page.keyboard.press('Escape');

  // Whoever goes there first is not told of what they have just seen.
  await runCommand(page, 'abracadabra');
  await page.keyboard.press('Escape');
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(4600);
  await expect(notice).toHaveCount(0);
});

test('the old code asks first, then reveals everything', ANY_SCREEN, async ({ page }) => {
  await withFinds(page, { found: ['ember'], memories: { nox: { on: '2026-12-22T10:00:00.000Z', who: 'Isolde' } } });
  await openApp(page);
  const typeCode = async () => {
    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(key);
  };
  const seal = page.getByRole('dialog', { name: 'Briser le sceau ?' });
  await typeCode();
  // Seventeen sets, fifteen sights with the cat, twenty-five secrets. The code itself does not count: it has just been found.
  await expect(seal).toContainText('Il en reste 57');
  await expect(seal).toContainText('Tous, sauf un');
  // The letters of the code opened nothing else.
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(seal.getByRole('button', { name: 'Garder le mystère' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(seal).toHaveCount(0);
  expect((await finds(page)).found).toEqual(['ember']);

  await typeCode();
  // The show is over in a few seconds: it is looked for as soon as it starts, not once a busy machine gets there.
  const show = page.locator('.fireworks').waitFor();
  await seal.getByRole('button', { name: 'Tout débloquer' }).click();
  await show;
  await expect(seal).toHaveCount(0);
  await expect(page.locator('#secret-notice')).toContainText('Le sceau est brisé');
  const { found, hasCat, memories } = await finds(page);
  expect([found.length, hasCat, Object.keys(memories).length]).toEqual([18, true, 42]);
  expect(found).not.toContain('eclipse');
  expect([memories.nox.who, memories.dog.who]).toEqual(['Isolde', 'Kaela']);
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page).getByRole('heading', { name: 'Secrets' })).toContainText('27 / 28');
  await expect(notebook(page).getByRole('heading', { name: 'Les dés' })).toContainText('19 / 20');
  await page.keyboard.press('Escape');

  await typeCode();
  await expect(page.locator('#secret-notice')).toContainText('vous aviez déjà tout trouvé');
  await expect(seal).toHaveCount(0);
});

test('a cheated die lands on its 20, then turns over onto its 1 under the storm', ANY_SCREEN, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openApp(page);
  await runCommand(page, 'tricher');
  const table = page.locator('.dice-overlay');
  await expect(table.locator('.dice-flash-total')).toHaveText('20');
  await expect(table.locator('canvas[data-critical-effect]')).toHaveCount(0);
  await expect(table.locator('.dice-flash-total')).toHaveText('1');
  await expect(table.locator('canvas[data-critical-effect="gems-failure"]')).toBeVisible();
  await expect(table).toContainText('Échec critique');
  await expect(table).toHaveCount(0);
  await expect(palette(page).locator('.secret-stage').getByRole('status')).toHaveText('Le dé a tout vu.');
  // None of it was rolled.
  const { deeds = {} } = await finds(page);
  expect(deeds).toEqual({});
});

test('the machine thinks for a while, then answers', ANY_SCREEN, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openApp(page);
  await runCommand(page, '42');
  const status = palette(page).locator('.secret-stage').getByRole('status');
  await expect(status).toHaveText(/^La machine y réfléchit/);
  await expect(status).toHaveText('C’est bien la réponse. Il vous manque la question.');
});

test('the old code can be written in the search, where there are no arrows to press', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const seal = page.getByRole('dialog', { name: 'Briser le sceau ?' });
  for (const code of ['haut haut bas bas gauche droite gauche droite b a', 'up up down down left right left right b a', '⬆️⬆️⬇️⬇️⬅️➡️⬅️➡️🅱️🅰️']) {
    const search = await searchQuery(page, code);
    // Until Enter, it is only a search that finds nothing.
    await expect(page.locator('.palette-row')).toHaveCount(0);
    await expect(seal).toHaveCount(0);
    await search.press('Enter');
    await expect(seal).toBeVisible();
    await expect(palette(page)).toHaveCount(0);
    await seal.getByRole('button', { name: 'Garder le mystère' }).click();
    await expect(seal).toHaveCount(0);
  }
  await runCommand(page, '↑↑↓↓←→←→BA');
  await seal.getByRole('button', { name: 'Tout débloquer' }).click();
  await expect.poll(async () => (await finds(page)).memories?.code?.who).toBe('Kaela');
});

test('a small dog brings the ball back, as often as one likes', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await runCommand(page, 'pixel');
  const stage = palette(page).locator('.secret-stage');
  await expect(stage.getByRole('img', { name: /^Un petit chien sort de son buisson/ })).toBeVisible();
  const ball = stage.getByRole('button', { name: 'Lancer la balle' });
  await ball.click();
  await expect(stage.getByRole('status')).toHaveText(/^Il la rapporte/);
  await expect(ball).toBeFocused();
  expect(Object.keys((await finds(page)).memories)).toContain('dog');
});

test('keeps the caller’s discovery anonymous until the companion joins camp', ANY_SCREEN, async ({ page }) => {
  await withFinds(page, { found: ['night'], deeds: { nights: 9 } });
  await openApp(page);
  const stage = palette(page).locator('.secret-stage');
  for (const word of ['pspsps', 'miaou']) {
    await runCommand(page, word);
    await expect(stage.getByRole('status')).toHaveText('Le lierre a frémi.');
    await expect(stage.getByRole('img', { name: 'Le lierre a frémi.' })).toBeVisible();
  }
  const memory = (await finds(page)).memories.meow;
  expect(memory.who).toBe('Kaela');

  await page.reload();
  await clickToolbarAction(page, 'Le carnet');
  const words = notebook(page).locator('.postcards--secrets').first();
  const ivyCard = words.getByRole('listitem').filter({ hasText: 'Un frémissement dans le lierre' });
  await expect(ivyCard).toContainText('avec Kaela');
  await expect(words.getByText('miaou', { exact: true })).toHaveCount(0);
  const ivyPicture = await ivyCard.locator('canvas').evaluate((canvas) => canvas.toDataURL());
  await ivyCard.getByRole('button').click();
  await expect(notebook(page)).toContainText('Une discrète présence vous a entendu');
  await expect(notebook(page)).not.toContainText('chat');
  await notebook(page).getByRole('button', { name: 'Retour au carnet' }).click();
  await page.keyboard.press('Escape');

  await runCommand(page, 'repos long');
  await page.getByRole('button', { name: 'Finir le repos long' }).click();
  await runCommand(page, 'repos long');
  await expect(page.getByRole('img', { name: /feu de camp/ })).toHaveAccessibleName(/à côté d’un chat/);
  await page.keyboard.press('Escape');

  await runCommand(page, 'pspsps');
  await expect(stage.getByRole('status')).toHaveText('Le chat a entendu.');
  await page.keyboard.press('Escape');
  await clickToolbarAction(page, 'Le carnet');
  const revealedCard = words.getByRole('listitem').filter({ has: page.getByText('miaou', { exact: true }) });
  await expect(revealedCard).toContainText('avec Kaela');
  await expect(ivyCard).toHaveCount(0);
  expect(await revealedCard.locator('canvas').evaluate((canvas) => canvas.toDataURL())).not.toBe(ivyPicture);
  expect((await finds(page)).memories.meow).toEqual(memory);
});

test('a secret word plays above what the sheet has under the same name, and hides none of it', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const stage = palette(page).locator('.secret-stage');
  const result = (name) => palette(page).getByRole('row').filter({ hasText: name });

  await runCommand(page, '+ quête La taverne du Pont');
  await finishPanel(page, 'Ajouter');
  const search = await searchQuery(page, 'taverne');
  await expect(result('La taverne du Pont')).toBeVisible();
  await expect(stage).toHaveCount(0);
  await search.press('Enter');
  await expect(stage).toBeVisible();
  await expect(result('La taverne du Pont')).toBeVisible();
  // Enter once more does what it always does.
  await search.press('Enter');
  await expect(page.locator('.palette')).toHaveCount(0);

  // A word that plays on the page leaves the list open as well.
  await runCommand(page, '+ arme Nox');
  await finishPanel(page, 'Ajouter');
  await runCommand(page, 'nox');
  await expect(page.locator('.night-veil')).toHaveCount(1);
  await expect(page.locator('.dice-flash')).toHaveCount(0);
  await searchQuery(page, 'nox');
  await palette(page).getByRole('row').filter({ hasText: 'Nox' }).first().getByRole('gridcell').first().click();
  await expect(page.locator('.dice-flash-total')).toBeVisible();
  await page.keyboard.press('Enter');

  // On its own, the word closes the search and lets the page play.
  await runCommand(page, 'lumos');
  await runCommand(page, 'yeepee');
  await expect(page.locator('.fireworks')).toBeVisible();
  await expect(page.locator('.palette')).toHaveCount(0);
});

test('a secret word written in a note leads to both', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await editCard(page, 'Épée longue');
  await panel(page).locator('summary', { hasText: 'Propriétés et notes' }).click();
  await panel(page).getByRole('textbox', { name: 'Propriétés et notes' }).fill('Gagnée aux dés à la taverne du port.');
  await finishPanel(page);
  const sword = palette(page).getByRole('row').filter({ hasText: 'Épée longue' });
  const search = await searchQuery(page, 'taverne');
  await expect(sword).toContainText('à la taverne du port');
  await search.press('Enter');
  await expect(palette(page).locator('.secret-stage')).toBeVisible();
  await expect(sword).toContainText('à la taverne du port');

  // Whoever insists has the word alone, as often as they like, whatever is under the mouse.
  await search.fill('taverne !');
  await expect(sword).toHaveCount(0);
  await expect(palette(page)).toHaveText(/^Rien ne correspond/);
  for (let time = 0; time < 2; time += 1) {
    await search.press('Enter');
    await expect(palette(page).locator('.secret-stage')).toBeVisible();
  }
  // It changes nothing to what is not a secret.
  await search.fill('épée !');
  await expect(sword).toBeVisible();
});

test('puts the page in the dark, and brings the light back', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await runCommand(page, 'nox');
  const night = page.locator('.night-veil');
  await expect(night).toHaveCount(1);
  // Nothing is out of reach: the veil lets the clicks through, and the search stays lit.
  await page.getByRole('button', { name: 'Repos court' }).click();
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(night).toHaveCount(0);
  await runCommand(page, 'nox');
  await expect(night).toHaveCount(1);
  await runCommand(page, 'lumos');
  await expect(night).toHaveCount(0);
});

test('gives the cat a name and a coat, from the camp and from the notebook', async ({ page }) => {
  await withFinds(page, { found: [], hasCat: true, deeds: { nights: 12 } });
  await openApp(page);
  await page.getByRole('button', { name: 'Repos long' }).click();
  await panel(page).getByRole('button', { name: 'S’occuper du chat' }).click();
  await panel(page).getByRole('textbox', { name: 'Son nom' }).fill('Moustache');
  await panel(page).getByRole('radio', { name: 'Roux' }).check();
  await panel(page).getByRole('radio', { name: 'Bleu' }).check();
  // Back to the rest it was reached from.
  await panel(page).getByRole('button', { name: 'Terminé' }).click();
  await expect(panel(page).getByRole('button', { name: 'Finir le repos long' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.reload();
  await runCommand(page, 'carnet');
  await notebook(page).getByRole('button', { name: /^Moustache/ }).click();
  await expect(notebook(page)).toContainText('Dix repos longs');
  await notebook(page).getByRole('button', { name: 'S’occuper du chat' }).click();
  await expect(notebook(page)).toHaveCount(0);
  await expect(panel(page).getByRole('radio', { name: 'Roux' })).toBeChecked();
  expect((await finds(page)).cat).toEqual({ name: 'Moustache', coat: 'ginger', collar: 'blue' });
});

test('keeps a postcard of what a rest rarely shows', ANY_SCREEN, async ({ page }) => {
  await withFinds(page, { found: ['night'], hasCat: true, deeds: { nights: 19 } });
  await openApp(page);
  await runCommand(page, 'repos court');
  await expect(page.getByRole('img', { name: /Un dragon passe/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await clickToolbarAction(page, 'Le carnet');
  await notebook(page).getByRole('button', { name: /^Un dragon.*avec Kaela/ }).click();
  await expect(notebook(page).getByRole('img', { name: /Un dragon passe/ })).toBeVisible();
  await expect(notebook(page)).toContainText('Pendant un repos court');
  await notebook(page).getByRole('button', { name: 'Retour au carnet' }).click();
  await showClues(page);
  await expect(notebook(page)).toContainText('Une nuit, peut-être');
});

test('puts a d20 in jail after two natural 1s, until the next roll', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const jail = page.getByRole('img', { name: 'Au cachot jusqu’au prochain lancer' }).filter({ visible: true });
  for (const [value, jailed] of [[1, 0], [1, 1], [12, 0]]) {
    await nextRolls(page, [[value, 20]]);
    await rollNormally(page.getByRole('button', { name: 'Lancer Initiative, +2' }));
    await expect(page.locator('.dice-flash-total')).toHaveText(String(value + 2));
    await page.keyboard.press('Enter');
    await expect(page.locator('.dice-flash')).toHaveCount(0);
    await expect(jail).toHaveCount(jailed);
  }
});

test('a moth leaves with the last coin, and a marshmallow comes to who pokes the fire', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await runCommand(page, '+5 po');
  await openChapter(page, 'Sac');
  await runCommand(page, '-5 po');
  await expect(page.getByRole('img', { name: 'Une mite s’échappe de la bourse vide' })).toBeAttached();

  await openChapter(page, 'Combat');
  await page.getByRole('button', { name: 'Repos long' }).click();
  const fire = panel(page).getByRole('button', { name: 'Attiser le feu' });
  for (let poke = 0; poke < 10; poke += 1) await fire.click();
  await expect.poll(async () => Object.keys((await finds(page)).memories)).toEqual(['moth', 'marshmallow']);
});

test('rolls the credits of the character behind the heart of the footer', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Le mot de la fin' }).click();
  const credits = page.getByRole('dialog', { name: 'Générique' });
  await expect(credits).toContainText('Kaela');
  await expect(credits).toContainText('Guerrière de niveau 5');
  await expect(credits).toContainText('Épée longue');
  await expect(credits.locator('.credits-roll > p').last()).toHaveText('Fait par Cyril');
  await expect(credits).not.toContainText('Gourgouillon');
  await page.keyboard.press('Escape');
  await expect(credits).toHaveCount(0);
});

test('thanks who has found everything, and gathers everybody around the fire', ANY_SCREEN, async ({ page }) => {
  const words = ['meow', 'abracadabra', 'tavern', 'mimic', 'cheat', 'dracarys', 'nox', 'mellon', 'yeepee', 'answer', 'dog', 'insult'];
  const events = ['jail', 'box', 'visit', 'moth', 'hamster', 'lostEye', 'marshmallow', 'whelp', 'nothing', 'grave', 'race', 'everyDie', 'tower'];
  const sights = ['shootingStars', 'fullMoon', 'northernLights', 'bloodMoon', 'dragon', 'crow', 'butterfly', 'cube', 'snow', 'bivouac', 'village', 'dungeon', 'peak', 'baths'];
  const memories = Object.fromEntries(['cat', ...words, ...events, ...sights].map((keepsake, index) => [keepsake, { on: `2026-12-20T10:00:${10 + index}.000Z`, who: 'Kaela' }]));
  const found = ['ember', 'dragon', 'obsidian', 'bone', 'frost', 'night', 'steel', 'fate', 'code', 'billiards', 'glass', 'pixels', 'paper', 'phylactery', 'opal', 'kintsugi', 'jelly', 'forgotten'];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await withFinds(page, { found, hasCat: true, memories });
  await openApp(page);
  const credits = page.getByRole('dialog', { name: 'Générique' });
  const open = async () => {
    await page.getByRole('button', { name: 'Le mot de la fin' }).click();
    await expect(credits.getByRole('img', { name: /Tous ceux que vous avez croisés/ })).toBeVisible();
    await expect(credits.locator('.credits-roll > p').last()).toHaveText('Fait par Cyril');
  };
  await open();
  await expect(credits).toContainText('Merci d’avoir fouillé partout.');
  await expect(credits).not.toContainText('Et même une éclipse');
  await page.keyboard.press('Escape');
  // Unlocked by the old code, it is not quite the same.
  await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('chroniques-des'));
    const same = { on: '2026-12-21T10:00:00.000Z', who: 'Kaela' };
    localStorage.setItem('chroniques-des', JSON.stringify({ ...store, found: [...store.found, 'eclipse'], memories: { ...store.memories, code: same, dog: same } }));
  });
  await page.reload();
  await open();
  await expect(credits).toContainText('Enfin, tout débloqué.');
  await expect(credits).toContainText('Et même une éclipse');
});

test('the third failure leads to a quiet hill, from which one may come back', async ({ page }) => {
  await withFinds(page, { found: [], hasCat: true, deeds: { nights: 12 } });
  await openApp(page);
  const hitPoints = page.getByRole('group', { name: 'Points de vie' });
  const grave = page.getByRole('dialog', { name: 'La tombe de Kaela' });
  await hitPoints.getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' }).fill('99');
  await hitPoints.getByRole('button', { name: 'Dégâts' }).click();
  const roll = async (value) => {
    await nextRolls(page, [[value, 20]]);
    await rollNormally(page.getByRole('button', { name: 'Lancer une sauvegarde contre la mort' }));
    await expect(page.locator('.dice-flash-total')).toHaveText(String(value));
  };
  // At 0 hit points, there is still everything to play for.
  await roll(1);
  await page.keyboard.press('Enter');
  await expect(page.locator('.dice-flash')).toHaveCount(0);
  await expect(grave).toHaveCount(0);
  await roll(4);
  // It waits for the dice to leave the table.
  await expect(grave).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(grave).toContainText('Guerrière de niveau 5');
  await expect(grave.getByRole('img', { name: /Un chat veille/ })).toBeVisible();
  await grave.getByRole('button', { name: 'Laisser reposer' }).click();
  await expect(grave).toHaveCount(0);

  await hitPoints.getByRole('button', { name: 'Se recueillir' }).click();
  await grave.getByRole('button', { name: 'Ramener à la vie' }).click();
  await expect(grave).toHaveCount(0);
  await expect(page.locator('#sheet-band .hp-value b')).toHaveText('1');
  await expect(hitPoints.getByRole('group', { name: /^Échecs/ })).toHaveCount(0);

  // Taking that back is not another death.
  await page.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await expect(page.locator('#sheet-band .hp-value b')).toHaveText('0');
  await expect(hitPoints.getByRole('button', { name: 'Se recueillir' })).toBeVisible();
  await expect(grave).toHaveCount(0);
  await page.reload();
  await expect(hitPoints.getByRole('button', { name: 'Se recueillir' })).toBeVisible();
  await expect(grave).toHaveCount(0);
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page).getByRole('listitem').filter({ hasText: 'La colline' })).toContainText('avec Kaela');
});

test('plays the hill for a third failure ticked by hand, and leaves on Escape', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  const hitPoints = page.getByRole('group', { name: 'Points de vie' });
  await hitPoints.getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' }).fill('99');
  await hitPoints.getByRole('button', { name: 'Dégâts' }).click();
  const failures = hitPoints.getByRole('group', { name: /^Échecs/ });
  const grave = page.getByRole('dialog', { name: 'La tombe de Kaela' });
  for (let failure = 0; failure < 3; failure += 1) {
    await expect(grave).toHaveCount(0);
    await failures.getByRole('button').last().click();
  }
  await expect(grave).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(grave).toHaveCount(0);
  await expect(page.locator('#sheet-band .hp-value b')).toHaveText('0');
});

test('runs from a giant die, and rolls what the sheet knows on contact', async ({ page }) => {
  await openApp(page);
  const race = page.getByRole('dialog', { name: 'Fuyez !!!' });
  /** The sheets, their sessions, the settings: everything but the finds. */
  const saved = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([key]) => key !== 'chroniques-des').sort()));

  // Said without conviction, it is a word like any other.
  const search = await searchQuery(page, 'fuyez');
  await search.press('Enter');
  await expect(race).toHaveCount(0);
  await search.fill('fuyez !!!');
  await expect(palette(page)).toHaveText(/^Rien ne correspond/);
  const before = await saved();
  await search.press('Enter');
  await expect(race).toBeVisible();
  await expect(page.locator('.palette')).toHaveCount(0);

  // The first foe is touched by who does not jump: first a failure without appeal.
  await page.evaluate(() => { Math.random = () => 0.5 / 20; });
  await expect(race.locator('.race-test')).toHaveText(/, DD 10$/, { timeout: 15000 });
  await expect(race.getByRole('status')).toHaveText('1. Même les meilleurs tombent.');
  const again = race.getByRole('button', { name: 'Rejouer' });
  await expect(again).toBeFocused();
  await expect(race).toContainText('Nouveau record');
  const { race: record } = await finds(page);
  expect(record.who).toBe('Kaela');
  expect(record.metres).toBeGreaterThan(10);

  // Then a natural 20, which leads on.
  await page.evaluate(() => { Math.random = () => 19.5 / 20; });
  await again.click();
  await expect(race.getByRole('status')).toContainText('dix secondes d’avance', { timeout: 15000 });
  await expect(race.locator('.race-test')).toHaveCount(0);
  await expect(again).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(race).toHaveCount(0);

  // Neither the sheet nor its session has heard of it.
  expect(await saved()).toBe(before);
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page).getByRole('listitem').filter({ hasText: 'La grande fuite' })).toContainText(`Record : ${record.metres} m, par Kaela`);
});

test('twenty clicks on the logo start the race, and nothing under the mouse says so', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the search takes the place of the logo');
  await openApp(page);
  const logo = page.locator('.bar-brand svg');
  await expect(logo).toHaveCSS('cursor', 'default');
  const race = page.getByRole('dialog', { name: 'Fuyez !!!' });
  for (let click = 0; click < 19; click += 1) await logo.click();
  await expect(race).toHaveCount(0);
  await logo.click();
  await expect(race).toBeVisible();
  // The space bar jumps: it does not close the window, whatever had the focus.
  await page.keyboard.press('Space');
  await expect(race.getByRole('status')).toHaveText('');
  await expect(race).toBeVisible();
  await race.getByRole('button', { name: 'Fermer' }).click();
  await expect(race).toHaveCount(0);
});
