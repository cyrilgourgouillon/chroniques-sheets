import {
  clickToolbarAction, expect, expectSaved, openApp, openSettings, test,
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
  await openSettings(page, 'Dés');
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
  await openSettings(page, 'Dés');
  await expect(sets(page).getByRole('radio')).toHaveCount(3);
  await expect(sets(page).getByRole('radio', { name: 'Braise' })).toBeChecked();
  await expect(notebookHint).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tout débloquer' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  // The search never names a set that is still to be found, not even to who knows it.
  const search = await searchQuery(page, 'Os ancien');
  await expect(page.locator('.palette').getByText('Os ancien')).toHaveCount(0);
  await search.press('Enter');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des')).found)).toEqual(['ember']);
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
  // The notebook remembers the visit.
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('chroniques-des')).memories))).toContain('visit');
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
  await openSettings(page, 'Lancers');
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

test('opens the whole box to who insists on the d20, then forgets it all', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const d20 = page.locator('#dice-launcher, .chapters-die').filter({ visible: true });
  for (let tap = 0; tap < 20; tap += 1) await d20.click();
  const box = page.getByRole('region', { name: 'La boîte à dés' });
  // Sixteen sets, and the place of the one that nothing gives.
  await expect(box.getByRole('listitem')).toHaveCount(19);
  await expect(box.getByRole('listitem').last()).toContainText('Il en manque un');
  // The card has nothing hidden to scroll to, and its pictures are there.
  expect(await box.evaluate((card) => card.scrollHeight - card.clientHeight)).toBeLessThanOrEqual(1);
  expect(await box.locator('.set-photo i').first().evaluate(async (photo) => {
    const image = new Image();
    [, image.src] = /url\("(.+?)"\)/.exec(getComputedStyle(photo).backgroundImage);
    await image.decode();
    return image.naturalWidth;
  })).toBeGreaterThan(400);
  // The taps left the dice panel as it was.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await box.getByRole('button', { name: 'Acier' }).click();
  await expect(box).toHaveCount(0);
  await expectSaved(page, { jeu_de_des: 'steel' });
  // The notebook has kept a tile for it.
  await clickToolbarAction(page, 'Le carnet');
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  await expect(notebook.getByRole('listitem').filter({ hasText: 'La boîte à dés' })).toContainText('avec Kaela');
  await notebook.getByRole('switch', { name: /^Afficher les indices/ }).check({ force: true });
  await expect(notebook.getByText('Il se rapproche, nuit après nuit')).toBeVisible();
  await expect(notebook.getByRole('button', { name: /^Le chat/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(notebook).toHaveCount(0);

  await openSettings(page, 'Dés');
  await expect(sets(page).getByRole('radio')).toHaveCount(20);
  await expect(page.locator('.dice-sets .sealed-set')).toContainText('Le secret le mieux gardé');
  await expect(page.getByText(/à trouver en jouant/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Oublier mes trouvailles' }).click();
  await page.getByRole('button', { name: 'Tout repart de zéro ?' }).click();
  await expect(sets(page)).toHaveCount(0);
  await expectSaved(page, { jeu_de_des: 'gems' });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des')))).toEqual({
    found: [], hasCat: false, cat: { coat: 'grey', collar: 'none', name: '' }, memories: {}, race: null, eclipse: null, lastSight: null, deeds: {}, themes: [], fights: {}, clues: false, read: 0,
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

test('the notebook keeps its size while it is leafed through, without a scrollbar that comes and goes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chroniques-des', JSON.stringify({ found: ['ember'], hasCat: true, memories: { dog: { on: '2026-12-22T10:00:00Z', who: 'Isolde' }, northernLights: { on: '2026-12-22T10:00:00Z', who: 'Isolde' } } })));
  await openApp(page);
  await clickToolbarAction(page, 'Le carnet');
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  await notebook.evaluate((window_) => Promise.all(window_.getAnimations().map(({ finished }) => finished)));
  // Everything that would make it blink, looked at on each frame.
  const seen = await notebook.evaluate(async (dialog) => {
    const body = dialog.querySelector('.app-modal-body');
    const states = new Set();
    let isOver = false;
    const look = () => {
      const { top, height } = dialog.getBoundingClientRect();
      states.add([top, height, body.clientWidth, body.offsetHeight - body.clientHeight].map(Math.round).join(' '));
      if (!isOver) requestAnimationFrame(look);
    };
    look();
    const click = async (selector) => {
      dialog.querySelector(selector).click();
      await new Promise((done) => { setTimeout(done, 400); });
    };
    await click('#notebook-memory-dog');
    for (let turn = 0; turn < 4; turn += 1) await click('.discovery-nav > div > button:last-child');
    await click('.discovery-nav > .quiet');
    isOver = true;
    return [...states];
  });
  expect(seen).toHaveLength(1);
});

test('shows a natural 20 and a natural 1 to who asks, and counts them nowhere', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: ['frost'], deeds: { naturalOnes: 9, naturalTwenties: 9 } }));
  });
  await openApp(page);
  const effect = (set) => page.locator(`.dice-overlay canvas[data-critical-effect="${set}"]`);
  const button = page.getByRole('button', { name: 'Voir le 20 naturel' });
  const failure = page.getByRole('button', { name: 'Voir le 1 naturel' });
  // From the settings, with the dice in hand.
  await openSettings(page, 'Dés');
  await button.click();
  await expect(effect('gems')).toBeVisible();
  await expect(page.locator('.dice-overlay')).toContainText('Essai : Gemmes');
  // Escape sends the die away, and leaves the window open.
  await page.keyboard.press('Escape');
  await expect(page.locator('.dice-overlay')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Paramètres de la fiche' })).toBeVisible();
  // The Gems have the storm.
  await failure.click();
  await expect(effect('rain')).toBeVisible();
  await expect(page.locator('.dice-overlay')).toContainText('Échec critique');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  // From their page, with those that were found.
  await clickToolbarAction(page, 'Le carnet');
  await page.getByRole('dialog', { name: 'Le carnet' }).getByRole('button', { name: 'Givre' }).click();
  await button.click();
  await expect(effect('frost')).toBeVisible();
  // The result is told in the matter of these dice, signed with their emblem.
  const card = page.locator('.dice-overlay .dice-flash-result');
  await expect(card).toHaveAttribute('data-set', 'frost');
  await expect(card.locator('.set-emblem')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.dice-overlay')).toHaveCount(0);
  await failure.click();
  await expect(effect('frost-failure')).toBeVisible();
  await expect(page.locator('.dice-overlay .dice-flash-total')).toHaveText('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.dice-overlay')).toHaveCount(0);
  // One of each: seven dice, their name, and nothing that looks like a result.
  await page.getByRole('button', { name: 'Voir le jeu entier' }).click();
  await expect(page.locator('.dice-overlay canvas[data-dice-count="7"]')).toBeVisible();
  await expect(card).toHaveText('Essai : Givre');
  await expect(page.locator('.dice-overlay canvas')).not.toHaveAttribute('data-critical-effect');
  await page.keyboard.press('Enter');
  await expect(page.locator('.dice-overlay')).toHaveCount(0);
  await page.keyboard.press('Escape');
  const { found, deeds } = await page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des')));
  expect([found, deeds]).toEqual([['frost'], { naturalOnes: 9, naturalTwenties: 9 }]);
  await page.locator('#dice-launcher, .chapters-die').filter({ visible: true }).click();
  await expect(page.locator('.tray-log summary b')).toHaveText('0');
});

test('gives the d20 the colour of its dice, or of a gem, for this character', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: ['steel', 'eclipse'] }));
  });
  await openApp(page);
  const photo = () => page.locator('.set-photo[data-set="steel"] i').evaluate((image) => /([a-z]+)[^/]*\.webp/.exec(getComputedStyle(image).backgroundImage)?.[1]);
  const colors = page.getByRole('radiogroup', { name: 'Couleur du d20' });
  const color = (name) => colors.getByRole('radio', { name });
  await openSettings(page, 'Dés');
  await expect(colors.getByRole('radio')).toHaveCount(8);
  await expect(color('Thème')).toBeChecked();
  expect(await photo()).toBe('ruby');
  // The photographs follow at once.
  await color('Jeu de dés').check({ force: true });
  await expect.poll(photo).toBe('own');
  await expectSaved(page, { couleur_d20: 'set' });
  await color('Saphir').check({ force: true });
  await expect.poll(photo).toBe('sapphire');
  await expectSaved(page, { couleur_d20: 'sapphire' });
  // Another theme changes nothing to it.
  await page.getByRole('tab', { name: 'Apparence' }).click();
  await page.getByRole('radio', { name: 'Druide' }).check({ force: true });
  await page.reload();
  await openSettings(page, 'Dés');
  await expect(color('Saphir')).toBeChecked();
  expect(await photo()).toBe('sapphire');
  // Nothing dyes the sun.
  await sets(page).getByRole('radio', { name: 'Éclipse' }).check({ force: true });
  await expect(color('Saphir')).toBeDisabled();
  await sets(page).getByRole('radio', { name: 'Acier' }).check({ force: true });
  await color('Thème').check({ force: true });
  await expect.poll(photo).toBe('emerald');
  await expectSaved(page, { couleur_d20: 'theme' });
});

test('gives a set of a single colour the one that is asked for, down to its natural 20', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: ['code', 'steel'] }));
  });
  await openApp(page);
  await openSettings(page, 'Dés');
  await sets(page).getByRole('radio', { name: 'Pluie de code' }).check({ force: true });
  const colors = page.getByRole('radiogroup', { name: 'Couleur des dés' });
  const photo = () => page.locator('.set-photo[data-set="code"] i').evaluate((image) => /([a-z]+)[^/]*\.webp/.exec(getComputedStyle(image).backgroundImage)?.[1]);
  /** The light behind the 20 of the set: which of red, green and blue it has the most of. */
  const light = async () => {
    await page.getByRole('button', { name: 'Voir le 20 naturel' }).click();
    const overlay = page.locator('.dice-overlay');
    await expect(overlay.locator('.result-card')).toBeVisible();
    const found = await overlay.evaluate((element) => {
      const card = getComputedStyle(element.querySelector('.dice-flash-result'));
      const strongest = (channels) => ['red', 'green', 'blue'][channels.indexOf(Math.max(...channels))];
      const total = card.getPropertyValue('--card-total').trim();
      return [strongest(element.style.getPropertyValue('--triumph').split(' ').map(Number)), strongest([1, 3, 5].map((at) => Number.parseInt(total.slice(at, at + 2), 16)))];
    });
    await page.keyboard.press('Escape');
    await expect(overlay).toHaveCount(0);
    return found;
  };
  // Whatever the theme, it stays as it was found.
  await expect(colors.getByRole('radio', { name: 'Par défaut' })).toBeChecked();
  expect(await photo()).toBe('own');
  expect(await light()).toEqual(['green', 'green']);
  await colors.getByRole('radio', { name: 'Saphir' }).check({ force: true });
  await expect.poll(photo).toBe('sapphire');
  expect(await light()).toEqual(['blue', 'blue']);
  await expectSaved(page, { couleur_d20: 'sapphire' });
  // With dice that have several colours, the same choice only goes to the d20.
  await sets(page).getByRole('radio', { name: 'Acier' }).check({ force: true });
  await expect(page.getByRole('radiogroup', { name: 'Couleur du d20' }).getByRole('radio', { name: 'Saphir' })).toBeChecked();
});

test('takes other dice for each throw, for who leaves it to chance', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: ['ember', 'frost', 'steel'] }));
  });
  await openApp(page);
  await openSettings(page, 'Dés');
  const chance = page.getByRole('radio', { name: /^Au hasard/ });
  await chance.check({ force: true });
  await expect(chance).toBeChecked();
  await expectSaved(page, { jeu_de_des: 'random' });
  // Whoever wants to see one sees any of them.
  await page.getByRole('button', { name: 'Voir le 20 naturel' }).click();
  await expect(page.locator('.dice-overlay')).toContainText(/Essai : (Gemmes|Braise|Givre|Acier)/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  const seen = [];
  for (let roll = 0; roll < 4; roll += 1) {
    await page.getByRole('button', { name: 'Lancer Initiative, +2' }).click();
    seen.push(await page.locator('.dice-backdrop').getAttribute('data-set'));
    await page.keyboard.press('Enter');
    await expect(page.locator('.dice-flash')).toHaveCount(0);
  }
  expect(seen.every((set) => ['gems', 'ember', 'frost', 'steel'].includes(set))).toBe(true);
  expect(seen.slice(1).every((set, index) => set !== seen[index])).toBe(true);
  // The search knows them too, and any dice chosen by hand end it.
  await runCommand(page, 'Braise');
  await expectSaved(page, { jeu_de_des: 'ember' });
});

test('leafs through what was found, and takes dice from their page', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('chroniques-des')) localStorage.setItem('chroniques-des', JSON.stringify({ found: ['ember', 'frost'], memories: { nox: { on: '2026-12-22T10:00:00Z', who: 'Isolde' } } }));
  });
  await openApp(page);
  await clickToolbarAction(page, 'Le carnet');
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  const title = notebook.locator('.discovery-plate h3');
  await notebook.getByRole('button', { name: 'Givre' }).click();
  await expect(title).toHaveText('Givre');
  await expect(notebook).toContainText('3 / 4');
  await notebook.getByRole('button', { name: 'Les prendre' }).click();
  await expect(notebook).toContainText('Ces dés sont dans votre main.');
  await expectSaved(page, { jeu_de_des: 'frost' });
  await notebook.getByRole('button', { name: 'Page suivante' }).click();
  await expect(title).toHaveText('nox, lumos');
  await expect(notebook.locator('.discovery-plate')).toContainText('avec Isolde');
  // After the last page comes the first one.
  await notebook.getByRole('button', { name: 'Page suivante' }).click();
  await expect(title).toHaveText('Gemmes');
  await notebook.getByRole('button', { name: 'Page suivante' }).click();
  await expect(title).toHaveText('Braise');
  // One comes back to the page that was read last.
  await notebook.getByRole('button', { name: 'Retour au carnet' }).click();
  await expect(notebook.getByRole('button', { name: 'Braise' })).toBeFocused();
});
