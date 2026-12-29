import {
  ANY_SCREEN, expect, openApp, openChapter, openDice, openSettings, readActiveCharacter, test,
} from './fixtures.js';
import { runCommand } from './helpers/commands.js';
import { keepResults, nextRolls, rollNormally } from './helpers/dice.js';
import { clickLikeSafari } from './helpers/safari.js';

const flash = (page) => page.locator('.dice-flash');
const announced = (page) => flash(page).getByRole('status');

test.describe('results', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page);
  });

  test('offers the damage after an attack, already critical after a natural 20, without imposing it', ANY_SCREEN, async ({ page }) => {
    const attack = page.getByRole('button', { name: 'Lancer Épée longue · attaque, +6' });
    await nextRolls(page, [[12, 20]]);
    await rollNormally(attack);
    await expect(announced(page)).toHaveText('Épée longue · attaque : 18');
    await nextRolls(page, [[5, 8]]);
    await flash(page).getByRole('button', { name: 'Lancer les dégâts', exact: true }).click();
    await expect(announced(page)).toHaveText('Épée longue · dégâts : 8');
    await expect(flash(page).locator('.dice-follow-up')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(flash(page)).toHaveCount(0);

    await nextRolls(page, [[20, 20]]);
    await rollNormally(attack);
    await nextRolls(page, [[5, 8], [7, 8]]);
    await flash(page).getByRole('button', { name: 'Lancer les dégâts critiques' }).click();
    await expect(announced(page)).toHaveText('Épée longue · dégâts critiques : 15');
    await page.keyboard.press('Enter');

    await nextRolls(page, [[1, 20]]);
    await rollNormally(attack);
    await expect(announced(page)).toContainText('Échec critique');
    await expect(flash(page).locator('.dice-follow-up')).toHaveCount(0);
  });

  test('throws an attack and its damage together, then completes a critical hit', async ({ page }) => {
    await nextRolls(page, [[20, 20], [6, 8]]);
    await rollNormally(page.getByRole('button', { name: 'Lancer ensemble l’attaque et les dégâts de Épée longue' }));
    await expect(flash(page).locator('canvas[data-dice-count="2"]')).toBeVisible();
    await expect(announced(page)).toHaveText('Épée longue · attaque : 26, Critique, Épée longue · dégâts : 9');
    await nextRolls(page, [[4, 8]]);
    await flash(page).getByRole('button', { name: 'Ajouter les dés du critique' }).click();
    await expect(announced(page)).toHaveText('Épée longue · dégâts critiques : 13');
  });

  test('sets an advantage aside for the next d20, or picks it on the roll itself', async ({ page, isMobile }) => {
    const pick = async (mode) => {
      const picker = page.getByRole('radiogroup', { name: 'Prochain d20' }).filter({ visible: true });
      if (!isMobile) return picker.getByRole('radio', { name: mode, exact: true }).check({ force: true });
      const tray = await openDice(page);
      await picker.getByRole('radio', { name: mode, exact: true }).check({ force: true });
      return tray.getByRole('button', { name: 'Fermer le lanceur de dés' }).click();
    };
    await pick('Avantage');
    await openChapter(page, 'Tests');
    const check = page.getByRole('button', { name: 'Lancer Force · test, +3' });
    await nextRolls(page, [[4, 20], [15, 20]]);
    await check.click();
    await expect(announced(page)).toHaveText('Force · test : 18');
    await page.keyboard.press('Enter');
    // It serves once.
    await nextRolls(page, [[4, 20]]);
    await rollNormally(check);
    await expect(announced(page)).toHaveText('Force · test : 7');
    await page.keyboard.press('Enter');

    await check.click({ button: 'right' });
    await nextRolls(page, [[4, 20], [15, 20]]);
    await page.getByRole('menuitem', { name: 'Désavantage' }).click();
    await expect(announced(page)).toHaveText('Force · test : 7');
  });

  test('adds the second d20 of an advantage remembered too late, and counts a single roll', async ({ page }) => {
    const late = (mode) => flash(page).getByRole('button', { name: `J’avais ${mode} : lancer le second d20` });
    const attack = page.getByRole('button', { name: 'Lancer Épée longue · attaque, +6' });
    await nextRolls(page, [[7, 20]]);
    await rollNormally(attack);
    await expect(announced(page)).toHaveText('Épée longue · attaque : 13');
    await nextRolls(page, [[16, 20]]);
    await late('l’avantage').click();
    await expect(announced(page)).toHaveText('Épée longue · attaque : 22');
    // The first one stays as it fell, set aside, and there is nothing more to remember.
    await expect(flash(page).locator('.fallen-die')).toHaveText(['7', '16']);
    await expect(flash(page).locator('.fallen-die[data-dropped]')).toHaveText('7');
    await expect(late('le désavantage')).toHaveCount(0);
    await page.keyboard.press('Enter');

    // An advantage does nothing for a 20. From the tray, once the result is gone.
    await nextRolls(page, [[20, 20]]);
    await rollNormally(attack);
    await expect(announced(page)).toHaveText('Épée longue · attaque : 26, Critique');
    await expect(late('l’avantage')).toHaveCount(0);
    await page.keyboard.press('Enter');
    const tray = await openDice(page);
    await nextRolls(page, [[4, 20]]);
    await tray.getByRole('button', { name: 'J’avais le désavantage : lancer le second d20' }).click();
    await expect(tray.locator('.tray-last strong')).toHaveText('10');
    await expect(tray.locator('.tray-log summary')).toHaveText('Historique des jets2');
  });

  test('never completes a roll that has already changed the sheet', ANY_SCREEN, async ({ page }) => {
    const life = page.getByRole('group', { name: 'Points de vie' });
    await life.getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' }).fill('99');
    await life.getByRole('button', { name: 'Dégâts' }).click();
    await nextRolls(page, [[7, 20]]);
    await rollNormally(page.locator('.death-roll'));
    await expect(announced(page)).toHaveText('Sauvegarde contre la mort : 7');
    await expect(flash(page).locator('.second-d20')).toHaveCount(0);
  });

  test('asks a finger how to roll, with the normal roll under it', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a mouse has its right click');
    await openChapter(page, 'Tests');
    const check = page.getByRole('button', { name: 'Lancer Force · test, +3' });
    const menu = page.getByRole('menu');
    await check.tap();
    await expect(menu.getByRole('menuitem')).toHaveText(['Avantage', 'Normal', 'Désavantage']);
    await nextRolls(page, [[4, 20], [15, 20]]);
    await menu.getByRole('menuitem', { name: 'Avantage', exact: true }).tap();
    await expect(announced(page)).toHaveText('Force · test : 18');
    await page.keyboard.press('Enter');

    // Twice at the same place, wherever that is: it never rolls with another mode.
    await check.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await check.boundingBox();
    const finger = [x + width / 2, y + height / 2];
    await page.touchscreen.tap(...finger);
    await expect(menu).toBeVisible();
    await nextRolls(page, [[4, 20]]);
    await page.touchscreen.tap(...finger);
    await expect(announced(page)).toHaveText('Force · test : 7');
    await page.keyboard.press('Enter');

    // At the bottom of the screen, where there is no room around the finger, no mode lies under it.
    const low = page.getByRole('button', { name: /^Lancer Persuasion, / });
    await low.evaluate((die) => {
      const { top, height: tall } = die.getBoundingClientRect();
      window.scrollBy({ top: top + tall / 2 - (window.innerHeight - 82), behavior: 'instant' });
    });
    const die = await low.boundingBox();
    const edge = die.y + die.height / 2;
    await page.touchscreen.tap(die.x + die.width / 2, edge);
    await expect(menu).toBeVisible();
    const box = await menu.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThan(edge);
  });

  test('asks a finger in Safari too, where every click comes from a mouse', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a mouse has its right click');
    await clickLikeSafari(page);
    await openChapter(page, 'Tests');
    await page.getByRole('button', { name: 'Lancer Force · test, +3' }).tap();
    await nextRolls(page, [[4, 20], [15, 20]]);
    await page.getByRole('menuitem', { name: 'Désavantage' }).tap();
    await expect(announced(page)).toHaveText('Force · test : 7');
  });

  test('rolls at once under a finger, for who prefers it that way, but still asks about critical damage', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a mouse has its right click');
    await openSettings(page, 'Lancers');
    const setting = page.getByRole('switch', { name: /^Choisir l’avantage au doigt/ });
    await expect(setting).toBeChecked();
    await setting.tap();
    await expect(setting).not.toBeChecked();
    await page.getByRole('button', { name: 'Terminé' }).tap();

    await openChapter(page, 'Tests');
    await nextRolls(page, [[4, 20]]);
    await page.getByRole('button', { name: 'Lancer Force · test, +3' }).tap();
    await expect(announced(page)).toHaveText('Force · test : 7');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await page.keyboard.press('Enter');

    await openChapter(page, 'Combat');
    await page.getByRole('button', { name: /^Lancer Épée longue · dégâts, / }).tap();
    await expect(page.getByRole('menuitem')).toHaveText(['Normal', 'Critique']);
  });

  test('throws the d20 without its show, for who prefers it that way', ANY_SCREEN, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const effects = page.getByRole('switch', { name: /^Effets du 20 et du 1 naturels/ });
    const canvas = flash(page).locator('canvas');
    const roll = async (value) => {
      await nextRolls(page, [[value, 20]]);
      await rollNormally(page.getByRole('button', { name: 'Lancer Initiative, +2' }));
      await expect(page.locator('.dice-flash-total')).toHaveText(String(value + 2));
    };
    const toggle = async (isOn) => {
      await openSettings(page, 'Lancers');
      await effects.press('Space');
      await expect(effects).toBeChecked({ checked: isOn });
      await page.getByRole('button', { name: 'Terminé' }).click();
    };
    await openSettings(page, 'Lancers');
    await expect(effects).toBeChecked();
    await page.keyboard.press('Escape');
    await toggle(false);
    await keepResults(page);
    for (const [value, words] of [[20, 'Coup critique'], [1, 'Échec critique']]) {
      await roll(value);
      // The die is there, and the result says what it is worth. Nothing else plays.
      await expect(canvas).toBeVisible();
      await expect(flash(page)).toContainText(words);
      await expect(canvas).not.toHaveAttribute('data-critical-effect');
      await expect(page.locator('.dice-backdrop')).not.toHaveAttribute('data-critique');
      await page.keyboard.press('Enter');
    }
    await page.reload();
    await toggle(true);
    await roll(20);
    await expect(canvas).toHaveAttribute('data-critical-effect', 'gems');
  });

  test('the dice window holds in the screen of a phone, whatever the favorites', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a wide screen has room to spare');
    await page.evaluate(() => {
      const collection = JSON.parse(localStorage.getItem('perso_characters'));
      collection.characters[collection.activeCharacterId].data.jets_favoris = ['Dague', 'Arc', 'Attaque sournoise avec la dague empoisonnée de Grimaldus', 'Boule de feu', 'Soins'].map((name) => ({ name, expression: '1d20+7' }));
      localStorage.setItem('perso_characters', JSON.stringify(collection));
    });
    await page.reload();
    for (const [width, height] of [[412, 839], [390, 664], [375, 553], [320, 568]]) {
      await page.setViewportSize({ width, height });
      const tray = await openDice(page);
      expect(await tray.evaluate((window_) => [window_.scrollHeight - window_.clientHeight, window_.scrollWidth - window_.clientWidth]), `${width} × ${height}`).toEqual([0, 0]);
      expect((await tray.boundingBox()).y).toBeGreaterThanOrEqual(0);
      await tray.getByRole('button', { name: 'Fermer le lanceur de dés' }).click();
    }
  });

  test('says whether a typed roll reaches its target, and throws a series of attacks at once', ANY_SCREEN, async ({ page }) => {
    await nextRolls(page, [[13, 20]]);
    await runCommand(page, 'force dd 15');
    await expect(announced(page)).toHaveText('Force · test : 16, Réussi');
    await page.keyboard.press('Enter');

    // A hit, a critical hit with its doubled dice, and a miss.
    await nextRolls(page, [[12, 20], [6, 8], [20, 20], [6, 8], [5, 8], [3, 20]]);
    await runCommand(page, 'épée x3 ca 14');
    await expect(flash(page).locator('canvas[data-dice-count="6"]')).toBeVisible();
    await expect(announced(page)).toHaveText('Épée longue · attaque × 3 : 18, Touché, 9 dégâts ; 26, Critique, Touché, 14 dégâts ; 9, Raté');
    await expect(flash(page).locator('.strikes li')).toHaveCount(3);
    // Both totals of each line, then that of the series.
    await expect(flash(page).locator('.strikes li').first().locator('strong')).toHaveText(['18', '9']);
    await expect(flash(page).locator('.strikes-total')).toHaveText('En tout23');
  });

  test('holds a spell through damage, until a saving throw fails', ANY_SCREEN, async ({ page }) => {
    await runCommand(page, '+ sort Bénédiction');
    await page.locator('.drawer .fold').filter({ hasText: 'Particularités' }).locator('summary').click();
    await page.locator('.drawer').getByRole('checkbox', { name: 'Concentration' }).check();
    await page.locator('.drawer').getByRole('button', { name: 'Ajouter', exact: true }).click();
    await page.getByRole('button', { name: 'Se concentrer sur Bénédiction' }).click();

    const states = page.getByRole('group', { name: 'États', exact: true });
    const damage = page.getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' });
    const save = states.getByRole('button', { name: /^Lancer Concentration, DD/ });
    await expect(save).toHaveCount(0);
    await damage.fill('9');
    await damage.press('Enter');
    await nextRolls(page, [[14, 20]]);
    await rollNormally(save);
    await expect(states.getByText('15 : vous gardez Bénédiction.')).toBeVisible();
    await page.keyboard.press('Enter');
    await damage.fill('2');
    await damage.press('Enter');
    await nextRolls(page, [[3, 20]]);
    await rollNormally(save);
    await expect(states.getByText('4 : vous perdez Bénédiction.')).toBeVisible();
    await expect(states.getByRole('button', { name: 'Concentration : Bénédiction' })).toHaveCount(0);
  });

  test('rolls what is typed, with the values of the sheet, and keeps favorites with the character', async ({ page }) => {
    const tray = await openDice(page);
    const expression = tray.getByRole('textbox', { name: 'Jet personnalisé' });
    const roll = tray.getByRole('button', { name: 'Lancer', exact: true });
    await expression.fill('41d6');
    await expect(tray.getByText('Maximum 40 dés par jet.')).toBeVisible();
    await expect(roll).toBeDisabled();
    await expression.fill('40d6');
    await expect(roll).toBeEnabled();
    await expression.fill('1d8+{{vit}}');
    await expect(tray.getByText(/Nom non reconnu/)).toBeVisible();
    await expect(roll).toBeDisabled();
    await expression.fill('4d6kh3+{{dex}}');
    await expect(tray.getByText('Soit 4d6kh3+2 avec la fiche actuelle.')).toBeVisible();
    await nextRolls(page, [[1, 6], [6, 6], [3, 6], [5, 6]]);
    await expression.press('Enter');
    await expect(tray.getByRole('status')).toHaveText('4d6kh3+2 : 16');
    const latest = tray.locator('.tray-last .result-card');
    await expect(latest.locator('header')).toHaveText('4d6kh3 + 2');
    await expect(latest.locator('.dice-flash-total')).toHaveText('16');
    await expect(latest.locator('.fallen-die[data-dropped]')).toHaveText('1');
    await expect(latest.locator('.fallen-die[data-sides="6"]')).toHaveCount(4);

    await tray.getByRole('button', { name: 'Épingler ce jet' }).click();
    await tray.getByRole('textbox', { name: 'Nom du jet favori' }).fill('Caractéristique');
    await tray.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect.poll(async () => (await readActiveCharacter(page)).jets_favoris).toEqual([{ expression: '4d6kh3+{{dex}}', name: 'Caractéristique' }]);

    await tray.getByRole('button', { name: 'Relancer', exact: true }).click();
    await expect(tray.locator('.tray-log summary b')).toHaveText('2');
    await tray.locator('.tray-log summary').click();
    await tray.getByRole('button', { name: 'Effacer l’historique' }).click();
    await expect(tray.locator('.tray-log summary b')).toHaveText('0');
    await tray.getByRole('button', { name: /^Retirer Caractéristique/ }).click();
    await expect.poll(async () => (await readActiveCharacter(page)).jets_favoris).toEqual([]);
  });
});

test('shows the result and starts the right effect for a natural 20 or 1', ANY_SCREEN, async ({ page }) => {
  test.slow();
  await openApp(page);
  await keepResults(page, 4560);
  const initiative = page.getByRole('button', { name: 'Lancer Initiative, +2' });
  const canvas = flash(page).locator('.dice-flight[data-sides="20"] canvas');
  await nextRolls(page, [[20, 20]]);
  await rollNormally(initiative);
  await expect(canvas).toBeVisible();
  // Nothing gives the result away while the die is in the air.
  await expect(flash(page)).toHaveAttribute('data-settled', 'false');
  await expect(flash(page).locator('.dice-critical-title')).toHaveCount(0);
  await expect(flash(page)).toHaveAttribute('data-critique', 'reussite', { timeout: 30_000 });
  await expect(flash(page).locator('.dice-critical-title')).toHaveText('Coup critique');
  await expect(announced(page)).toContainText(': 22');
  await expect(canvas).toHaveAttribute('data-critical-effect', 'gems');
  await page.keyboard.press('Enter');
  await expect(flash(page)).toHaveCount(0);

  await nextRolls(page, [[1, 20]]);
  await rollNormally(initiative);
  await expect(flash(page)).toHaveAttribute('data-critique', 'echec', { timeout: 30_000 });
  await expect(announced(page)).toContainText(': 3');
  await expect(canvas).toHaveAttribute('data-critical-effect', 'gems-failure');
});

test('shows the result at once, without the dice, for who would rather not wait', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  // The dice are only made ready once the page is there: they are, before the setting puts them away.
  await page.waitForFunction(() => performance.getEntriesByName('dice-ready').length > 0);
  await openSettings(page, 'Lancers');
  const animated = page.getByRole('switch', { name: /^Animer les dés/ });
  await expect(animated).toBeChecked();
  await animated.press('Space');
  await expect(page.getByRole('switch', { name: /^Effets du 20/ })).toHaveCount(0);
  await expect(page.getByRole('slider')).toHaveCount(0);
  await page.getByRole('button', { name: 'Terminé' }).click();

  await nextRolls(page, [[20, 20]]);
  await rollNormally(page.getByRole('button', { name: 'Lancer Initiative, +2' }));
  await expect(announced(page)).toHaveText('Initiative : 22, Critique');
  await expect(page.locator('.dice-flight, .dice-backdrop')).toHaveCount(0);
  // A click on the page closes the card, and does what it was for.
  await page.getByRole('button', { name: 'Inspiration', exact: true }).click();
  await expect(flash(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Inspiration', exact: true })).toHaveAttribute('aria-pressed', 'true');

  const tray = await openDice(page);
  await nextRolls(page, [[4, 6]]);
  await tray.getByRole('textbox', { name: 'Jet personnalisé' }).fill('1d6');
  await tray.getByRole('button', { name: 'Lancer', exact: true }).click();
  await expect(tray.locator('.tray-last .result-card strong')).toHaveText('4');
  await expect(flash(page)).toHaveCount(0);
});

test('gathers the dice in the hand, throws them in one gesture, and remembers the setting', async ({ page, isMobile }) => {
  await openApp(page);
  await openSettings(page, 'Lancers');
  const strength = page.getByRole('slider', { name: 'Force du lancer' });
  await expect(strength).toBeVisible();
  await page.getByRole('switch', { name: 'Lancer les dés à la main' }).check();
  await expect(strength).toHaveCount(0);
  await page.getByRole('button', { name: 'Terminé' }).click();
  await page.reload();
  await page.evaluate(() => { Math.random = () => 0.5; });
  await runCommand(page, '2d6+d8+3');

  const table = page.getByRole('dialog', { name: 'Lancer les dés à la main' });
  const waiting = table.locator('.dice-manual-die');
  const instructions = table.getByText('Saisissez un dé', { exact: false });
  await expect(waiting).toHaveText(['', '', '']);
  await expect(instructions).toBeVisible();
  const die = table.getByRole('button', { name: 'Lancer un d8', exact: true });
  const box = await die.boundingBox();
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  /** The other dice come and bunch up around the held one. */
  const expectDiceGathered = () => expect.poll(async () => {
    const boxes = await Promise.all((await waiting.all()).map((control) => control.boundingBox()));
    const held = await die.boundingBox();
    return Math.max(...boxes.map(({ x, y }) => Math.hypot(x - held.x, y - held.y))) / held.width;
  }).toBeLessThan(1);

  if (isMobile) {
    const touch = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [point]);
    await expectDiceGathered();
    await send('touchMove', [{ x: point.x - 65, y: point.y + 55 }]);
    await send('touchEnd', []);
  } else {
    // A click without a gesture puts them back.
    await die.click();
    await expect(waiting).toHaveText(['', '', '']);
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await expectDiceGathered();
    await page.mouse.move(point.x - 65, point.y + 55, { steps: 5 });
    await page.mouse.up();
  }
  await expect(instructions).toBeHidden();
  await expect(waiting).toHaveCount(0);
  await expect(table.locator('.dice-flash-total')).toHaveText('16', { timeout: 30_000 });
  await page.keyboard.press('Enter');
  await expect(table).toHaveCount(0);

  // From the keyboard, without a hand to hold them. Escape gives a throw up.
  await runCommand(page, 'd6');
  await waiting.first().press('Space');
  await expect(table.locator('.dice-flash-total')).toHaveText('4', { timeout: 30_000 });
  await page.keyboard.press('Enter');
  await runCommand(page, 'd6');
  await expect(waiting).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(table).toHaveCount(0);
});
