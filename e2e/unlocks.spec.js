import {
  ANY_SCREEN, clickToolbarAction, expect, expectSaved, finishPanel, openApp, openChapter, panel, readActiveCharacter, rename, test,
} from './fixtures.js';
import { runCommand, searchQuery } from './helpers/commands.js';
import { nextRolls, rollNormally } from './helpers/dice.js';

/* Everything that is found by playing, with the very gesture that finds it, then read again after a reload. */

const STORE = 'chroniques-des';
const notebook = (page) => page.getByRole('dialog', { name: 'Le carnet' });
const stored = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), STORE);
const memories = async (page) => Object.keys((await stored(page)).memories ?? {}).sort();
const initiative = (page) => page.getByRole('button', { name: 'Lancer Initiative, +2' });

/** One step away from the find. */
async function start(page, finds) {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
  }, [STORE, finds]);
  await openApp(page);
}

/** Lets the dice land on these faces, then leave the table. */
async function land(page, rolls, throwDice) {
  await nextRolls(page, rolls);
  await throwDice();
  await expect(page.locator('.dice-flash-total')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.dice-flash')).toHaveCount(0);
}

const hitPoints = (page) => page.getByRole('group', { name: 'Points de vie' });
async function changeHitPoints(page, amount, action) {
  await hitPoints(page).getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' }).fill(String(amount));
  await hitPoints(page).getByRole('button', { name: action }).click();
}

/** The card shows, the dice are taken, and all of it is still there once the page is loaded again. */
async function expectFound(page, name, set) {
  await page.getByRole('region', { name, exact: true }).getByRole('button', { name: 'Les prendre' }).click();
  await expectSaved(page, { jeu_de_des: set });
  await page.reload();
  expect((await stored(page)).found).toContain(set);
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page).getByRole('button', { name, exact: true })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('dragon: the tenth natural 20, on a roll of the sheet only', ANY_SCREEN, async ({ page }) => {
  await start(page, { deeds: { naturalTwenties: 9 } });
  await land(page, [[20, 20]], () => runCommand(page, 'd20'));
  expect((await stored(page)).deeds.naturalTwenties).toBe(9);
  await land(page, [[20, 20]], () => rollNormally(initiative(page)));
  await expectFound(page, 'Trésor de dragon', 'dragon');
});

test('obsidian: the fifth blow that could not hit harder', ANY_SCREEN, async ({ page }) => {
  await start(page, { deeds: { highestBlows: 4 } });
  const strike = () => rollNormally(page.getByRole('button', { name: /^Lancer Épée longue · dégâts, / }));
  await land(page, [[7, 8]], strike);
  await land(page, [[8, 8]], strike);
  await expectFound(page, 'Obsidienne', 'obsidian');
});

test('bone: the third return from 0 hit points', ANY_SCREEN, async ({ page }) => {
  await start(page, { deeds: { returns: 2 } });
  await changeHitPoints(page, 99, 'Dégâts');
  await changeHitPoints(page, 5, 'Soins');
  await expectFound(page, 'Œil d’Horus', 'bone');
});

test('frost: the fifth spell held through the blows', ANY_SCREEN, async ({ page }) => {
  await start(page, { deeds: { heldSpells: 4 } });
  await runCommand(page, '+ sort Bénédiction');
  await panel(page).locator('.fold').filter({ hasText: 'Particularités' }).locator('summary').click();
  await panel(page).getByRole('checkbox', { name: 'Concentration' }).check();
  await finishPanel(page, 'Ajouter');
  await page.getByRole('button', { name: 'Se concentrer sur Bénédiction' }).click();
  await changeHitPoints(page, 9, 'Dégâts');
  await land(page, [[14, 20]], () => rollNormally(page.getByRole('button', { name: /^Lancer Concentration, DD/ })));
  await expectFound(page, 'Givre', 'frost');
});

test('night: the third long rest', ANY_SCREEN, async ({ page }) => {
  await start(page, { deeds: { nights: 2 } });
  await page.getByRole('button', { name: 'Repos long' }).click();
  await finishPanel(page, 'Finir le repos long');
  await expectFound(page, 'Nuit étoilée', 'night');
});

test('steel: ten rounds without an idle one, even if the page is loaded again in the middle', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  await page.getByRole('button', { name: 'Suivre le combat' }).click();
  const turn = page.getByRole('region', { name: 'Suivi du combat' });
  const playRound = async (part) => {
    await turn.getByRole('button', { name: `${part} disponible`, exact: true }).click();
    await turn.getByRole('button', { name: 'Nouveau tour' }).click();
  };
  for (const part of ['Action', 'Action', 'Réaction', 'Action']) await playRound(part);
  await expectSaved(page, { tour: '5' });
  // The sheet knows nothing of it, and so do its copies.
  expect(Object.keys(await readActiveCharacter(page)).filter((field) => field.startsWith('tour'))).toEqual(['tour']);
  await page.reload();
  for (const part of ['Action', 'Action bonus', 'Action', 'Action']) await playRound(part);
  await expect(turn).toContainText('Tour9');
  await expect(page.getByRole('region', { name: 'Acier' })).toHaveCount(0);
  await playRound('Réaction');
  await expectFound(page, 'Acier', 'steel');
});

test('steel: a round without doing anything costs the fight', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  await page.getByRole('button', { name: 'Suivre le combat' }).click();
  const turn = page.getByRole('region', { name: 'Suivi du combat' });
  await turn.getByRole('button', { name: 'Nouveau tour' }).click();
  for (let round = 2; round < 12; round += 1) {
    for (const part of ['Action', 'Action bonus', 'Réaction']) await turn.getByRole('button', { name: `${part} disponible`, exact: true }).click();
    await turn.getByRole('button', { name: 'Nouveau tour' }).click();
  }
  await expect(turn).toContainText('Tour12');
  expect((await stored(page)).found ?? []).toEqual([]);
});

test('fate: the fifth time the second d20 changes everything', ANY_SCREEN, async ({ page }) => {
  await start(page, { deeds: { twists: 4 } });
  await land(page, [[1, 20], [13, 20]], async () => {
    await initiative(page).click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Avantage', exact: true }).click();
  });
  await expectFound(page, 'Destin', 'fate');
});

test('glass: dice thrown under a sixth theme', ANY_SCREEN, async ({ page }) => {
  await start(page, { themes: ['wizard', 'cleric', 'rogue', 'bard', 'monk'] });
  await land(page, [[7, 20]], () => rollNormally(initiative(page)));
  await expectFound(page, 'Vitrail', 'glass');
});

test('phylactery: the sixth death save passed', ANY_SCREEN, async ({ page }) => {
  await start(page, { deeds: { deathSaves: 5 } });
  await changeHitPoints(page, 99, 'Dégâts');
  await land(page, [[15, 20]], () => rollNormally(page.getByRole('button', { name: 'Lancer une sauvegarde contre la mort' })));
  await expectFound(page, 'Phylactère', 'phylactery');
});

/** Two failures against death already, and as many successes as told. */
async function fall(page, successes) {
  await changeHitPoints(page, 99, 'Dégâts');
  const save = page.getByRole('button', { name: 'Lancer une sauvegarde contre la mort' });
  for (const value of [4, 7, ...Array.from({ length: successes }, () => 13)]) await land(page, [[value, 20]], () => rollNormally(save));
  return save;
}

test('kintsugi: the third success when two failures are already there', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  const save = await fall(page, 2);
  await expect(page.getByRole('region', { name: 'Kintsugi' })).toHaveCount(0);
  await land(page, [[12, 20]], () => rollNormally(save));
  await expectFound(page, 'Kintsugi', 'kintsugi');
});

test('kintsugi: a natural 20 on the brink, and not a hit point given by a companion', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  await fall(page, 0);
  await changeHitPoints(page, 1, 'Soins');
  await expect.poll(async () => (await stored(page)).deeds?.returns).toBe(1);
  expect((await stored(page)).found).not.toContain('kintsugi');
  const save = await fall(page, 0);
  await land(page, [[20, 20]], () => rollNormally(save));
  await expectFound(page, 'Kintsugi', 'kintsugi');
});

/** Advantage or disadvantage, on a roll of the sheet. */
const pick = async (page, mode) => {
  await initiative(page).click({ button: 'right' });
  await page.getByRole('menuitem', { name: mode, exact: true }).click();
};

test('eclipse: a 1 and a 20 that fall together, on a roll of the sheet only', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  await land(page, [[1, 20], [19, 20]], () => pick(page, 'Avantage'));
  expect((await stored(page)).found).toEqual([]);
  await land(page, [[1, 20], [20, 20]], () => pick(page, 'Désavantage'));
  await expectFound(page, 'Éclipse', 'eclipse');
  const { eclipse } = await stored(page);
  expect([eclipse.by, eclipse.who]).toEqual(['luck', 'Kaela']);
  await notebook(page).getByRole('button', { name: 'Éclipse', exact: true }).click();
  await expect(notebook(page).locator('.discovery-plate')).toContainText('Obtenu aux dés');
});

test('eclipse: the sky stops the first time, whatever the dice, then only for its own', ANY_SCREEN, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await start(page, {});
  const sky = page.locator('.dice-flight canvas[data-critical-effect="conjunction"]');
  await nextRolls(page, [[20, 20], [1, 20]]);
  await pick(page, 'Avantage');
  await expect(sky).toBeVisible();
  await expect(page.locator('.dice-flash-total')).toHaveText('22');
  await page.keyboard.press('Enter');
  await page.getByRole('region', { name: 'Éclipse' }).getByRole('button', { name: 'Plus tard' }).click();
  await nextRolls(page, [[20, 20], [1, 20]]);
  await pick(page, 'Avantage');
  await expect(page.locator('.dice-flight canvas[data-critical-effect="gems"]')).toBeVisible();
  await expect(sky).toHaveCount(0);
});

/** By night, two dice in the hand that do not move. */
async function holdStill(page) {
  await page.evaluate(() => localStorage.setItem('perso_preferences', JSON.stringify({ ...JSON.parse(localStorage.getItem('perso_preferences') ?? '{}'), manualDiceThrow: true })));
  await page.reload();
  await runCommand(page, 'nox');
  await expect(page.locator('.night-veil')).toBeAttached();
  await pick(page, 'Avantage');
  const die = page.locator('.dice-manual-die').first();
  await expect(die).toBeVisible();
  const { x, y, width, height } = await die.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 30, y + height / 2 + 30, { steps: 4 });
}

test('eclipse: two dice held still in the dark, for an inspired character', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The mouse holds the dice.');
  test.slow();
  await start(page, { deeds: { naturalOnes: 3 } });
  await page.keyboard.press('i');
  await expectSaved(page, { inspiration: 'true' });
  await holdStill(page);
  await expect(page.getByRole('region', { name: 'Éclipse' })).toBeVisible({ timeout: 25_000 });
  await page.mouse.up();
  // The light comes back, and nothing was rolled.
  await expect(page.locator('.night-veil')).toHaveCount(0);
  const { eclipse, deeds, memories } = await stored(page);
  expect([eclipse.by, eclipse.who, deeds]).toEqual(['ritual', 'Kaela', { naturalOnes: 3 }]);
  // It has a page of its own among the secrets.
  expect(memories.ritual.who).toBe('Kaela');
  // It is not spent: only the player decides when it is.
  await expectSaved(page, { inspiration: 'true' });
  await expectFound(page, 'Éclipse', 'eclipse');
});

test('eclipse: without inspiration, the dice let go of each other, and can still be thrown', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The mouse holds the dice.');
  test.slow();
  await start(page, {});
  await holdStill(page);
  await expect(page.locator('#secret-notice, [role="status"]').filter({ hasText: 'Il manque un élément.' }).first()).toBeAttached({ timeout: 25_000 });
  expect((await stored(page)).found).toEqual([]);
  await page.mouse.move(300, 200, { steps: 3 });
  await page.mouse.up();
  await expect(page.locator('.dice-flash-total')).toBeVisible();
});

test('jelly: the fourth effect on a character, whatever it is', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  await runCommand(page, '+empoisonné');
  await runCommand(page, 'effet bénédiction 10');
  // Taken away, then back: that is one more.
  await runCommand(page, '-empoisonné');
  await runCommand(page, '+empoisonné');
  await expect(page.getByRole('region', { name: 'Gelée' })).toHaveCount(0);
  expect((await stored(page)).deeds.afflictions).toBe(3);
  await runCommand(page, '+à terre');
  await expectFound(page, 'Gelée', 'jelly');
});

test('forgotten: the last line of the help has to be typed', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  const help = page.getByRole('dialog', { name: 'Aide et raccourcis' });
  await clickToolbarAction(page, 'Aide et raccourcis');
  // Right after the others, but this one does not answer to a click.
  const last = help.locator('.shortcuts-examples li').last();
  await expect(last).toHaveText(/^lire dans la margePersonne n’est jamais allé aussi loin/);
  await expect(last.getByRole('button')).toHaveCount(0);
  await page.keyboard.press('Escape');
  const search = await searchQuery(page, 'lire dans la marge');
  // Nothing says that it means something, until it is sent.
  await expect(page.locator('.palette [role=grid]')).toHaveCount(0);
  expect((await stored(page)).deeds?.lastLines ?? 0).toBe(0);
  await search.press('Enter');
  await expectFound(page, 'L’Enluminé', 'forgotten');
  await page.keyboard.press('Escape');
  await clickToolbarAction(page, 'Aide et raccourcis');
  await expect(last).toHaveText('L’EnluminéIl attendait ici. Il n’attend plus');
});

test('opal: comes with the tenth of the others', ANY_SCREEN, async ({ page }) => {
  await start(page, { found: ['dragon', 'obsidian', 'bone', 'frost', 'night', 'steel', 'fate', 'code', 'billiards'], deeds: { naturalOnes: 9 } });
  await land(page, [[1, 20]], () => rollNormally(initiative(page)));
  await page.getByRole('region', { name: 'Braise' }).getByRole('button', { name: 'Plus tard' }).click();
  await expectFound(page, 'Opale', 'opal');
});

test('pixels: every choice of the workshop is a touch, and quick ones all count', async ({ page }) => {
  await start(page, {});
  await page.locator('.who-portrait').click();
  const workshop = page.getByRole('region', { name: 'Atelier d’avatar' });
  const open = (name) => workshop.getByRole('button', { name, exact: true }).click();
  const color = (group, index) => workshop.locator('.avatar-color-group').nth(group).getByRole('button').nth(index).click();
  const look = (group, index) => workshop.locator('.avatar-portraits').nth(group).getByRole('radio').nth(index).check({ force: true });
  const style = (index, value) => workshop.getByRole('combobox').nth(index).selectOption(value);
  const glasses = workshop.getByRole('combobox', { name: 'Lunettes' });
  const touches = [
    () => style(0, 'elf'), () => workshop.getByRole('button', { name: 'Féminin' }).click(), () => color(0, 3), () => color(1, 2), () => look(0, 2), () => look(1, 3),
    () => open('Tenue').then(() => style(0, 'robe')), () => color(0, 3), () => style(1, 'kilt'), () => color(1, 4),
    () => open('Accessoires').then(() => style(0, 'wizard')), () => color(0, 2),
    () => glasses.selectOption({ label: 'Lunettes de vue' }), () => glasses.selectOption({ label: 'Lunettes de soleil' }),
    () => workshop.getByRole('combobox', { name: 'Arme', exact: true }).selectOption('staff'),
    () => open('Décor').then(() => look(0, 2)),
  ];
  for (const [index, touch] of touches.entries()) {
    await touch();
    await expect.poll(async () => (await stored(page)).deeds?.touches, `touch ${index + 1}`).toBe(index + 1);
  }
  await expectSaved(page, { avatar_glasses: 'sun' });
  // The same choice once more is not a touch. Four colours in a row are four of them.
  await open('Tenue');
  await color(0, 3);
  expect((await stored(page)).deeds.touches).toBe(16);
  await expect(page.getByRole('region', { name: 'Pixels' })).toHaveCount(0);
  for (const index of [4, 5, 6, 7]) await color(0, index);
  await expectFound(page, 'Pixels', 'pixels');
});

test('each secret word is written down, and still is after a reload', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  const words = {
    miaou: 'meow', abracadabra: 'abracadabra', taverne: 'tavern', mimique: 'mimic', tricher: 'cheat', dracarys: 'dracarys', nox: 'nox', mellon: 'mellon', yeepee: 'yeepee', 42: 'answer', pixel: 'dog', insulte: 'insult',
  };
  const said = [];
  for (const [word, keepsake] of Object.entries(words)) {
    await runCommand(page, word);
    said.push(keepsake);
    await expect.poll(() => memories(page), word).toEqual([...said].sort());
  }
  await page.keyboard.press('Escape');
  await page.reload();
  await clickToolbarAction(page, 'Le carnet');
  const list = notebook(page).locator('.postcards--secrets').first();
  await expect(list.getByRole('button')).toHaveCount(12);
  await expect(list.locator('p')).toHaveCount(0);
});

test('what happens to who plays is written down as well', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  await land(page, [[1, 20]], () => rollNormally(initiative(page)));
  await land(page, [[1, 20]], () => rollNormally(initiative(page)));
  await expect.poll(() => memories(page)).toEqual(['jail']);
  await page.getByRole('button', { name: 'Le mot de la fin' }).click();
  await expect(page.getByRole('dialog', { name: 'Générique' })).toBeVisible();
  await page.keyboard.press('Escape');
  await runCommand(page, 'fuyez !!!');
  await expect(page.getByRole('dialog', { name: 'Fuyez !!!' })).toBeVisible();
  await page.keyboard.press('Escape');
  await rename(page, 'Minsc');
  await rename(page, 'Vecna');
  const all = ['credits', 'hamster', 'jail', 'lostEye', 'race'];
  await expect.poll(() => memories(page)).toEqual(all);
  await page.reload();
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page).locator('.postcards--secrets').last().getByRole('button')).toHaveCount(all.length);
});

test('a die without a face, a rich purse and the last word are written down too', ANY_SCREEN, async ({ page }) => {
  await start(page, {});
  const card = page.locator('.no-die');
  await runCommand(page, 'd0');
  await expect(card).toContainText('Bah, il n’y a pas de dé ?');
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect.poll(() => memories(page)).toEqual(['nothing']);
  // The dice window takes no die for an answer as well, but its button does not.
  await page.locator('#dice-launcher, .chapters-die').filter({ visible: true }).click();
  const formula = page.locator('#dice-tray input[type="text"]').first();
  await formula.fill('0d20');
  await expect(page.locator('#dice-tray').getByRole('button', { name: 'Lancer', exact: true })).toBeDisabled();
  await formula.press('Enter');
  await expect(card).toContainText('0d20');
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await page.keyboard.press('Escape');
  await runCommand(page, '+1200 po');
  await expect.poll(() => memories(page)).toEqual(['nothing', 'whelp']);
  await openChapter(page, 'Sac');
  await expect(page.getByRole('img', { name: 'Un petit dragon dort sur vos pièces' })).toBeAttached();
  await runCommand(page, '-300 po');
  await expect(page.getByRole('img', { name: /petit dragon/ })).toHaveCount(0);
});

test('all of the dice are thrown at once, and none of it counts', ANY_SCREEN, async ({ page }) => {
  await start(page, { found: ['ember'] });
  const before = await page.evaluate(() => localStorage.getItem('chroniques-statistiques'));
  await runCommand(page, 'tous les dés');
  // Six dice of each of the two sets.
  await expect(page.locator('.dice-flight canvas')).toHaveAttribute('data-dice-count', '12', { timeout: 20_000 });
  await expect(page.locator('.dice-flash-result')).toContainText('Tous, sans exception', { timeout: 20_000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('.dice-overlay')).toHaveCount(0);
  await expect.poll(() => memories(page)).toEqual(['everyDie']);
  expect(await page.evaluate(() => localStorage.getItem('chroniques-statistiques'))).toBe(before);
  // Whoever leaves before they come is not followed by them.
  await runCommand(page, 'every one of them');
  await expect(page.locator('.dice-overlay')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.dice-overlay')).toHaveCount(0);
});

test('dice are piled up by hand on the bar, and the notebook keeps the highest tower', async ({ page }) => {
  await start(page, {});
  await runCommand(page, 'empiler les dés');
  const game = page.getByRole('dialog', { name: 'La tour de dés' });
  const status = game.getByRole('status');
  await expect(status).toHaveText(/^Glissez le dé jusqu’à la barre/);
  await expect(game.locator('.tower-table canvas')).toBeVisible();
  const { width, height } = page.viewportSize();
  /** The radius of a die, as the game works it out. */
  const radius = Math.min(54, Math.max(29, Math.min(width, height) * 0.066));
  /** From anywhere: the die goes as far as the hand does. */
  const carry = async (across, down) => {
    const [x, y] = [width / 2, height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + across * radius, y + down * radius, { steps: 12 });
    await page.waitForTimeout(250);
    await page.mouse.up();
  };
  // A click turns it, and leaves it in the hand.
  await page.mouse.click(width / 2, height / 2);
  await game.getByRole('button', { name: 'Tourner le dé' }).click();
  await carry(0, 4);
  await expect(status).toHaveText(/^Dés empilés : 1/);
  await carry(0, 2.4);
  await expect(status).toHaveText(/^Dés empilés : 2/);
  await expect(game).toContainText('Nouveau record');
  // Another one on the bar, and it is over.
  await carry(3.5, 5);
  await game.getByRole('button', { name: 'Rejouer' }).click();
  await expect(status).toHaveText(/^Glissez le dé/);
  // The keyboard does it all as well.
  await page.keyboard.press('r');
  await page.keyboard.press('Space');
  await expect(status).toHaveText(/^Dés empilés : 1/);
  await expect(game).toContainText('Record : 2 dés, par Kaela');
  await page.keyboard.press('Escape');
  await expect(game).toHaveCount(0);
  await expect(page.locator('body > canvas, .tower-table')).toHaveCount(0);
  await expect.poll(() => memories(page)).toEqual(['tower']);
  await page.reload();
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page).locator('.postcards--secrets').last().getByRole('button')).toContainText('Record : 2 dés, par Kaela');
});

// The sky of a rest follows from the character and from the nights already spent outside.
for (const [sight, rest, nights] of [
  ['shootingStars', 'Repos long', 1],
  ['fullMoon', 'Repos long', 25],
  ['northernLights', 'Repos long', 4],
  ['bloodMoon', 'Repos long', 24],
  ['dragon', 'Repos court', 19],
  ['crow', 'Repos court', 44],
  ['butterfly', 'Repos court', 16],
  ['cube', 'Repos court', 10],
]) {
  test(`a rest shows and keeps: ${sight}`, ANY_SCREEN, async ({ page }) => {
    await start(page, { found: ['night'], deeds: { nights } });
    await page.getByRole('button', { name: rest }).click();
    await expect(panel(page).getByRole('img').first()).toBeVisible();
    await expect.poll(() => memories(page)).toEqual([sight]);
    const shown = await panel(page).getByRole('img').first().getAttribute('aria-label');
    await page.reload();
    expect(await memories(page)).toEqual([sight]);
    // The same rest, looked at again, does not show something else because this is no longer new.
    await page.getByRole('button', { name: rest }).click();
    await expect(panel(page).getByRole('img').first()).toHaveAccessibleName(shown);
    expect(await memories(page)).toEqual([sight]);
  });
}

test('the notebook has a badge while something in it is unread, and only then', async ({ page, isMobile }) => {
  await start(page, { found: ['ember'], memories: { nox: { on: '2026-12-22T10:00:00.000Z', who: 'Isolde' } } });
  const badge = page.locator('#btn-notebook .news-dot');
  const menuBadge = page.locator('#toolbar-menu-toggle .news-dot');
  await expect(badge).toHaveCount(0);
  await runCommand(page, 'dracarys');
  await page.keyboard.press('Escape');
  await expect(badge).toHaveCount(1);
  // On a phone, the notebook is in the menu: its button says so too.
  await expect(menuBadge).toBeVisible({ visible: isMobile });
  await page.reload();
  await expect(badge).toHaveCount(1);
  await clickToolbarAction(page, 'Le carnet');
  await expect(notebook(page)).toBeVisible();
  await expect(badge).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#sheet-band h1')).toBeVisible();
  await expect(badge).toHaveCount(0);
  await expect(menuBadge).toHaveCount(0);
});

test('the tavern and the door may tell of the ritual, to who has not done it yet', ANY_SCREEN, async ({ page }) => {
  // The visits are counted from the hour: at this one, the next is one of the few that hear of it.
  const NEXT_IS_RARE = new Date((Math.floor(Date.UTC(2026, 11, 24) / 60_000 / 300) * 300 - 1) * 60_000);
  await page.clock.setFixedTime(NEXT_IS_RARE);
  await start(page, {});
  const said = page.locator('.secret-stage').getByRole('status');
  await runCommand(page, 'taverne');
  await expect(said).toContainText('Un voyageur inspiré a éteint toutes les lampes');
  await page.getByRole('button', { name: 'Écouter à une autre table' }).click();
  await expect(said).not.toContainText('voyageur inspiré');
  await page.reload();
  await runCommand(page, 'mellon');
  await expect(said).toContainText('compte jusqu’à quinze');
  // Luck may have brought the dice: that is not to know how to call them.
  const have = (finds) => page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [STORE, finds]);
  await have({ found: ['eclipse'] });
  await page.reload();
  await runCommand(page, 'taverne');
  await expect(said).toContainText('Un voyageur inspiré a éteint toutes les lampes');
  await have({ found: ['eclipse'], memories: { ritual: { on: '2026-12-24T10:00:00.000Z', who: 'Kaela' } } });
  await page.reload();
  await runCommand(page, 'taverne');
  await expect(said).toBeVisible();
  await expect(said).not.toContainText('voyageur inspiré');
});

test('the clues are offered until the very last page, which the rarest dice open', ANY_SCREEN, async ({ page }) => {
  const count = notebook(page).locator('h3 small');
  const clues = notebook(page).getByRole('switch', { name: /^Afficher les indices/ });
  await start(page, { found: ['ember'] });
  // Everything at once, as the old code does, and the dice that it does not give.
  await clickToolbarAction(page, 'Le carnet');
  const totals = (await count.allTextContents()).map((text) => Number(text.split(' / ')[1]));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(key);
  await page.getByRole('dialog', { name: 'Briser le sceau ?' }).getByRole('button', { name: 'Tout débloquer' }).click();
  await page.evaluate((key) => {
    const finds = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({ ...finds, found: [...finds.found, 'eclipse'], clues: false }));
  }, STORE);
  await page.reload();
  await clickToolbarAction(page, 'Le carnet');
  // The dice are all there. What they lead to is not.
  await expect(count.nth(1)).toHaveText(`${totals[1]} / ${totals[1]}`);
  await expect(count.nth(2)).toHaveText(`${totals[2] - 1} / ${totals[2]}`);
  await clues.check({ force: true });
  await expect(notebook(page).getByText('Une porte le murmure aux amis patients')).toBeVisible();
});

test('the clues only show to who asks for them, and stay as they were left', ANY_SCREEN, async ({ page }) => {
  await start(page, { found: ['ember'] });
  await clickToolbarAction(page, 'Le carnet');
  const clues = notebook(page).getByRole('switch', { name: /^Afficher les indices/ });
  const riddle = notebook(page).getByText('Il dort dehors.');
  const clue = notebook(page).getByText(/Il reconnaîtrait sa propre voix/);
  await expect(clues).not.toBeChecked();
  await expect(riddle).toHaveCount(0);
  await expect(clue).toHaveCount(0);
  await expect(notebook(page).getByText('Une nuit, peut-être')).toHaveCount(0);
  // What is missing still has its place.
  await expect(notebook(page).locator('.notebook-dice li[data-missing]')).toHaveCount(18);
  const sealed = notebook(page).locator('.sealed-set');
  await expect(sealed).toContainText('Le secret le mieux gardé');
  await expect(sealed).toContainText('aucun code ne l’ouvre');
  await clues.check({ force: true });
  await expect(riddle).toBeVisible();
  await expect(sealed).toContainText('Un jour, le pire s’associera au meilleur.');
  await expect(clue).toBeVisible();
  await page.reload();
  await clickToolbarAction(page, 'Le carnet');
  await expect(clues).toBeChecked();
  await notebook(page).getByRole('button', { name: 'Effacer toutes les trouvailles et les secrets' }).click();
  await notebook(page).getByRole('button', { name: 'Tout repart de zéro ?' }).click();
  expect((await stored(page)).clues).toBe(false);
});
