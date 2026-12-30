import { readFileSync } from 'node:fs';
import {
  ANY_SCREEN, characterName, expect, expectSaved, openApp, openChapter, readActiveCharacter, revealToolbarActions, test,
} from './fixtures.js';
import { runCommand } from './helpers/commands.js';
import { openWorkshop } from './helpers/workshop.js';

const table = (page) => page.getByRole('dialog', { name: 'Compagnons' });
const invitation = (page) => table(page).getByRole('textbox', { name: 'Portrait ou fiche d’un ami' });
const portrait = (name, className, level) => JSON.stringify({
  character: { identity: { characterName: name, class: className }, appearance: { avatar: { race: 'dwarf' } } }, life: { level },
});

/** Seats a friend, from the table to the table. */
async function invite(page, code, button) {
  await table(page).getByRole('button', { name: 'Inviter un compagnon' }).last().click();
  await invitation(page).fill(code);
  await table(page).getByRole('button', { name: button }).click();
}

test.beforeEach(async ({ page }) => {
  // What a browser that may not write to the clipboard would refuse.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.copied = text; } }, configurable: true });
  });
});

test('shares who the character is, and nothing else of the sheet', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await runCommand(page, 'note Le roi ment');
  await runCommand(page, 'compagnons de table');
  await expect(table(page)).toContainText('La chaise d’à côté est libre.');
  await table(page).getByRole('button', { name: 'Partager mon portrait' }).click();
  await expect(page.getByText('Portrait copié.')).toBeVisible();
  const code = await page.evaluate(() => window.copied);
  expect(JSON.parse(code)).toEqual({ character: { identity: { characterName: 'Kaela', class: 'Guerrière' } }, life: { level: '5' } });

  // One's own portrait is not that of a friend.
  await table(page).getByRole('button', { name: 'Inviter un compagnon' }).last().click();
  await invitation(page).fill(code);
  await expect(table(page).getByRole('status')).toHaveText('C’est votre propre portrait. Collez celui d’un ami.');
  await invitation(page).fill('Salut !');
  await expect(table(page).getByRole('status')).toHaveText('Ce texte n’est ni un portrait ni une fiche.');
});

test('copies the portrait from the workshop for a friend to paste into Companions', async ({ browser, page }) => {
  await openApp(page);
  await runCommand(page, 'note Le roi ment');
  const {
    workshop, part, ask, pick,
  } = await openWorkshop(page);
  await pick('Émotion', 'Tire la tronche');
  // Another part starts from its top, even if the one before was read further down.
  await part('Tenue');
  await workshop.getByRole('button', { name: /^Jambes/ }).click();
  await workshop.getByRole('radio', { name: 'Kilt' }).scrollIntoViewIfNeeded();
  await part('Accessoires');
  await expect(workshop.getByRole('button', { name: /^Dans une main/ })).toBeInViewport({ ratio: 1 });
  await ask(/^Sur le visage/);
  await pick('Sur le visage', 'Lunettes de soleil');
  await workshop.getByRole('button', { name: 'Copier mon portrait' }).click();
  await expect(workshop.getByRole('status').filter({ hasText: 'Portrait copié.' })).toBeVisible();
  const code = await page.evaluate(() => window.copied);
  expect(JSON.parse(code)).toEqual({
    character: { identity: { characterName: 'Kaela', class: 'Guerrière' }, appearance: { avatar: { glasses: 'sun' } } },
    life: { level: '5' },
    other: { avatar_mood: 'sulk' },
  });

  const recipient = await browser.newPage({ viewport: page.viewportSize() });
  try {
    await recipient.addInitScript(() => localStorage.setItem('perso_sheet', JSON.stringify({ nom_personnage: 'Brok' })));
    await recipient.goto(new URL('.', page.url()).href);
    await expect(characterName(recipient)).toHaveText('Brok');
    await recipient.locator('#sheet-band').getByRole('button', { name: 'Compagnons', exact: true }).click();
    await invite(recipient, code, 'Faire asseoir Kaela');
    await expect(table(recipient).getByRole('listitem')).toHaveText([/^Kaela/]);
    await expectSaved(recipient, { compagnon1_nom: 'Kaela', compagnon1_avatar_glasses: 'sun', compagnon1_avatar_mood: 'sulk' });
  } finally {
    await recipient.close();
  }
});

test('the workshop shows selectable JSON if clipboard access is refused', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new DOMException('Forbidden', 'NotAllowedError'); };
  });
  await page.locator('.who-portrait').click();
  const workshop = page.getByRole('region', { name: 'Atelier d’avatar' });
  await workshop.getByRole('button', { name: 'Copier mon portrait' }).click();
  const fallback = workshop.getByRole('textbox', { name: 'Copiez ce texte, puis envoyez-le à vos amis.' });
  await fallback.focus();
  const { value, selected } = await fallback.evaluate((field) => ({
    value: field.value, selected: field.value.slice(field.selectionStart, field.selectionEnd),
  }));
  expect(selected).toBe(value);
  expect(JSON.parse(value).character.identity.characterName).toBe('Kaela');
});

test('the character takes the look of somebody else, keeps their own sheet, and can go back', async ({ page }) => {
  await page.addInitScript(() => { navigator.clipboard.readText = async () => window.copied ?? ''; });
  await openApp(page);
  const { workshop } = await openWorkshop(page);
  const paste = workshop.getByRole('button', { name: 'Coller un style' });
  const said = (words) => workshop.getByRole('status').filter({ hasText: words });
  await paste.click();
  await expect(said('Le presse-papiers ne contient aucun texte.')).toBeVisible();
  await page.evaluate(() => { window.copied = 'Salut !'; });
  await paste.click();
  await expect(said('Ce texte ne contient pas de style.')).toBeVisible();
  // As Portraits copies it: a look, and nobody in it.
  await page.evaluate(() => { window.copied = JSON.stringify({ character: { identity: {}, appearance: { avatar: { race: 'dwarf', beardStyle: 'braided', weapon: 'mug' } } }, other: { avatar_mood: 'smile', avatar_over: 'apron' } }); });
  await paste.click();
  await expect(said('Style collé.')).toBeVisible();
  await expect(workshop.getByRole('button', { name: /^Émotion Souriant/ })).toBeVisible();
  const look = {
    avatar_race: 'dwarf', avatar_beard_style: 'braided', avatar_weapon: 'mug', avatar_mood: 'smile', avatar_over: 'apron',
  };
  await expectSaved(page, { nom_personnage: 'Kaela', classe: 'Guerrière', ...look });
  // One gesture, however much it changes: it does not count as twenty.
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('chroniques-des')).deeds.touches)).toBe(1);
  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect.poll(async () => (await readActiveCharacter(page)).avatar_race).toBeUndefined();
});

test('a style can be pasted by hand where the browser keeps its clipboard to itself', ANY_SCREEN, async ({ page }) => {
  await page.addInitScript(() => { navigator.clipboard.readText = async () => { throw new DOMException('Forbidden', 'NotAllowedError'); }; });
  await openApp(page);
  const { workshop } = await openWorkshop(page);
  await workshop.getByRole('button', { name: 'Coller un style' }).click();
  await workshop.getByRole('textbox', { name: 'Collez ici le style copié dans Chroniques Portraits.' }).fill(portrait('Brok', 'Guerrier', '9'));
  await expect(workshop.getByRole('textbox')).toHaveCount(0);
  await expectSaved(page, { nom_personnage: 'Kaela', niveau: '5', avatar_race: 'dwarf' });
});

test('a friend sits down, comes along to rest, changes clothes and leaves', async ({ page }) => {
  await openApp(page);
  // Before anybody has come, a button under the name says where to call them.
  await page.locator('#sheet-band').getByRole('button', { name: 'Compagnons', exact: true }).click();
  await table(page).getByRole('button', { name: 'Inviter un compagnon' }).last().click();
  await invitation(page).fill(`Voilà le mien : ${portrait('Brok', 'Guerrier', '5')} à demain`);
  await expect(table(page).getByRole('status')).toHaveText('Brok, Guerrier de niveau 5, attend à la porte.');
  // Already seen at the table, before anything is decided.
  await expect(table(page).getByRole('img', { name: 'Kaela, Brok, à la même table dans une auberge' })).toBeVisible();
  await table(page).getByRole('button', { name: 'Annuler' }).click();
  await expect(table(page).getByRole('img', { name: 'Kaela attend du monde dans une auberge' })).toBeVisible();

  await invite(page, portrait('Brok', 'Guerrier', '5'), 'Faire asseoir Brok');
  await expect(table(page).getByRole('listitem')).toHaveText([/^Brok/]);
  await invite(page, portrait('brok', 'Paladin', '6'), 'Mettre à jour brok');
  await expect(table(page).getByRole('listitem')).toHaveText([/^brok/]);
  await page.keyboard.press('Escape');
  await expectSaved(page, { compagnon1_nom: 'brok', compagnon1_classe: 'Paladin' });
  await page.reload();

  await page.getByRole('button', { name: 'Repos long' }).click();
  await expect(page.getByRole('dialog', { name: 'Repos long' })).toContainText('brok dort de l’autre côté du feu.');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Repos court' }).click();
  await expect(page.getByRole('dialog', { name: 'Repos court' })).toContainText('brok partage votre repas.');
  await page.keyboard.press('Escape');

  // His face has taken the place of the button.
  await expect(page.locator('#sheet-band').getByRole('button', { name: 'Compagnons', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Compagnons : brok' }).click();
  await table(page).getByRole('button', { name: 'Retirer brok' }).click();
  await table(page).getByRole('button', { name: 'Garder' }).click();
  await table(page).getByRole('button', { name: 'Retirer brok' }).click();
  await table(page).getByRole('button', { name: 'Retirer', exact: true }).click();
  await expect(table(page).getByRole('listitem')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Compagnons : brok' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await expect(page.getByRole('button', { name: 'Compagnons : brok' })).toBeVisible();
});

test('takes a photo of the whole party, and only when there is one', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await page.locator('#sheet-band').getByRole('button', { name: 'Compagnons', exact: true }).click();
  const camera = table(page).getByRole('button', { name: 'Photo de groupe' });
  await expect(camera).toHaveCount(0);
  await invite(page, portrait('Brok', 'Guerrier', '5'), 'Faire asseoir Brok');
  await camera.click();
  const photo = table(page).getByRole('img', { name: 'Photo de groupe : Kaela, Brok, à la même table dans une auberge' });
  await expect(photo).toBeVisible();
  const download = page.waitForEvent('download');
  await table(page).getByRole('button', { name: 'Télécharger' }).click();
  expect((await download).suggestedFilename()).toBe('photo-de-groupe.png');
  // Something was painted: the scene, and the names under it.
  const inks = await photo.locator('canvas').evaluate((canvas) => {
    const context = canvas.getContext('2d');
    return [[48, 48, 1200, 576], [300, 640, 700, 130]].map((area) => new Set(new Uint32Array(context.getImageData(...area).data.buffer)).size);
  });
  expect(Math.min(...inks)).toBeGreaterThan(20);
  await table(page).getByRole('button', { name: 'Retour à la table' }).click();
  await expect(table(page).getByRole('listitem')).toHaveText([/^Brok/]);
  await page.keyboard.press('Escape');
  // The search goes straight to it, wherever they are this time.
  await runCommand(page, 'photo de groupe');
  await expect(table(page).getByRole('img', { name: /^Photo de groupe : Kaela, Brok, / })).toBeVisible();
});

test('keeps only the portrait of a whole sheet, and finds the characters of this device', ANY_SCREEN, async ({ page }) => {
  const sheet = readFileSync('docs/exemple-personnage.json');
  await openApp(page);
  await page.locator('input[type=file]').first().setInputFiles({ name: 'isolde.json', mimeType: 'application/json', buffer: sheet });
  await expect(characterName(page)).toHaveText('Isolde Brumefer');
  await openChapter(page, 'Histoire');
  // Her own friends came with her.
  await page.getByRole('button', { name: 'Dame Hesper', exact: true }).click();
  await table(page).getByRole('button', { name: 'Inviter un compagnon' }).last().click();
  await table(page).getByRole('button', { name: 'Kaela' }).click();
  await table(page).getByRole('button', { name: 'Faire asseoir Kaela' }).click();
  await expect(table(page).getByRole('listitem')).toHaveCount(4);
  await page.keyboard.press('Escape');

  await runCommand(page, 'Kaela');
  await expect(characterName(page)).toHaveText('Kaela');
  await page.keyboard.press('c');
  await table(page).getByRole('button', { name: 'Inviter un compagnon' }).last().click();
  await table(page).locator('input[type=file]').setInputFiles({ name: 'isolde.json', mimeType: 'application/json', buffer: sheet });
  await table(page).getByRole('button', { name: 'Faire asseoir Isolde Brumefer' }).click();
  await expect(table(page).getByRole('listitem')).toHaveCount(1);
  await expectSaved(page, { compagnon1_nom: 'Isolde Brumefer' });
  const data = await readActiveCharacter(page);
  const kept = Object.keys(data).filter((field) => field.startsWith('compagnon'));
  expect(kept.length).toBeGreaterThan(10);
  expect(kept.filter((field) => !/^compagnon1_(nom|classe|niveau|espece|avatar_\w+)$/.test(field))).toEqual([]);
});

test('eight friends fill the table', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await page.keyboard.press('c');
  for (let friend = 1; friend <= 8; friend += 1) {
    const name = `Compagnon au long nom ${friend}`;
    await invite(page, portrait(name, 'Barbare', String(friend)), `Faire asseoir ${name}`);
  }
  await expect(table(page).getByRole('button', { name: 'La table est pleine.' })).toBeDisabled();
});

/** Seats as many friends as asked, then closes the window. */
async function seatFriends(page, count) {
  await page.keyboard.press('c');
  for (let friend = 1; friend <= count; friend += 1) await invite(page, portrait(`Ami ${friend}`, 'Barde', '3'), `Faire asseoir Ami ${friend}`);
  await page.keyboard.press('Escape');
}

test('the party is not always at the inn, and the notebook remembers it', ANY_SCREEN, async ({ page }) => {
  // In June: no snow to be expected.
  await page.clock.install({ time: new Date('2026-06-15T20:00:00') });
  await openApp(page);
  await seatFriends(page, 1);
  const scene = (name) => table(page).getByRole('img', { name });
  // Kaela has lost more than half of her points.
  await page.keyboard.press('c');
  await expect(scene('Kaela, Ami 1, autour d’un feu en pleine forêt')).toBeVisible();
  await page.keyboard.press('Escape');
  // Opened again before anything has happened, it is still there.
  await page.keyboard.press('c');
  await expect(scene('Kaela, Ami 1, autour d’un feu en pleine forêt')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.locator('#sheet-band').getByRole('button', { name: 'Suivre le combat' }).click();
  await page.keyboard.press('c');
  await expect(scene('Kaela, Ami 1, cernés par les monstres d’un donjon')).toBeVisible();
  await expect(table(page).getByRole('button', { name: 'Hourra !' })).toBeVisible();
  await page.keyboard.press('Escape');

  await revealToolbarActions(page);
  await page.locator('#btn-notebook').click();
  const notebook = page.getByRole('dialog', { name: 'Le carnet' });
  await expect(notebook.getByRole('heading', { name: 'Vu en chemin' })).toContainText('2 / 16');
  await notebook.getByRole('button', { name: /^Au fond du donjon/ }).click();
  await expect(notebook.getByRole('img', { name: 'Kaela, Ami 1, cernés par les monstres d’un donjon' })).toBeVisible();
  await expect(notebook).toContainText('Vous avez cherché vos compagnons en plein combat.');
});
