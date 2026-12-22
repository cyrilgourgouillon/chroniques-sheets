import {
  characterName, clickToolbarAction, editCard, expect, expectSaved, finishPanel, openApp, openChapter, panel, readActiveCharacter, restingBox, test,
} from './fixtures.js';
import { nextRolls } from './helpers/dice.js';

/** Results without the throw: what is tested here is the sheet. */
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
});

test('edits the character from what is clicked, works out the rest, and keeps it all', async ({ page }) => {
  await characterName(page).getByRole('button').click();
  await panel(page).getByRole('textbox', { name: 'Nom du personnage' }).fill('Kaela Ventrouge');
  await panel(page).getByRole('textbox', { name: 'Sous-classe' }).fill('Championne');
  await panel(page).getByRole('button', { name: 'Niveau : plus 1' }).click();
  await finishPanel(page);
  await expect(page.locator('#sheet-band')).toContainText('Guerrière de niveau 6, Championne');

  await openChapter(page, 'Tests');
  await page.getByRole('region', { name: 'Force', exact: true }).getByRole('button', { name: /^Force/ }).click();
  await panel(page).getByRole('textbox', { name: 'Score de Force' }).fill('20');
  await expect(panel(page)).toContainText('Le score donne +5 à tous les jets de Force.');
  await finishPanel(page);
  await expect(page.getByRole('button', { name: 'Lancer Force · test, +5' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lancer Force · sauvegarde, +8' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lancer Athlétisme, +5' })).toBeVisible();

  await expectSaved(page, { force: '20', niveau: '6' });
  await page.reload();
  await expect(page.locator('#sheet-band')).toContainText('Kaela Ventrouge');
});

test('changes hit points during a fight, down to the death saves', async ({ page }) => {
  const hitPoints = page.getByRole('group', { name: 'Points de vie' });
  const amount = hitPoints.getByRole('textbox', { name: 'Points de vie à retirer ou à rendre' });
  await amount.fill('12');
  await hitPoints.getByRole('button', { name: 'Dégâts' }).click();
  // The five temporary ones go first.
  await expect(hitPoints.locator('.hp-value b')).toHaveText('13');
  await amount.fill('99');
  await amount.press('Enter');
  await expect(hitPoints.locator('.hp-value b')).toHaveText('0');

  const saves = page.getByRole('group', { name: 'Jets de sauvegarde contre la mort' });
  await nextRolls(page, [[1, 20]]);
  await saves.getByRole('button', { name: 'Lancer une sauvegarde contre la mort' }).click();
  await expect(saves.getByRole('group', { name: /^Échecs : 2 sur 3/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await saves.getByRole('button', { name: 'Rendre : Échecs' }).click();
  await expect(saves.getByRole('button', { name: /plus de sauvegarde à lancer/ })).toBeDisabled();

  await amount.fill('8');
  await hitPoints.getByRole('button', { name: 'Soins' }).click();
  await expect(hitPoints.locator('.hp-value b')).toHaveText('8');
  await expect(saves).toHaveCount(0);
});

test('builds a weapon from scratch, gives it up, then removes one for good', async ({ page }) => {
  await page.getByRole('button', { name: 'Ajouter une arme' }).click();
  await expect(panel(page).getByRole('textbox', { name: 'Nom de l\'arme' })).toBeFocused();
  await page.keyboard.type('Arc long');
  await panel(page).getByRole('radio', { name: '1d8' }).check({ force: true });
  await panel(page).getByRole('radio', { name: 'Perforant' }).check({ force: true });
  await panel(page).getByText('Caractéristique', { exact: true }).click();
  await panel(page).getByRole('radio', { name: 'DEX' }).check({ force: true });
  await panel(page).getByRole('switch', { name: /Arme maîtrisée/ }).check({ force: true });
  // The panel says what the settings give while they change.
  await expect(panel(page).locator('.outcome')).toContainText('+5');
  await expect(panel(page).locator('.outcome')).toContainText('+2 Dextérité, +3 maîtrise');
  await finishPanel(page, 'Ajouter');
  await expect(page.getByRole('button', { name: 'Lancer Arc long · dégâts, 1d8+2' })).toBeVisible();
  await expectSaved(page, { arme2_nom: 'Arc long', arme2_type_degats: 'perforant', arme2_degats: '1d8 perforant' });

  await page.getByRole('button', { name: 'Ajouter une arme' }).click();
  await page.keyboard.type('Erreur');
  await finishPanel(page, 'Annuler');
  await expect(page.locator('#section-armes .card')).toHaveCount(2);
  await expect.poll(async () => (await readActiveCharacter(page)).arme3_nom).toBeUndefined();

  await editCard(page, 'Épée longue');
  await panel(page).getByRole('button', { name: 'Supprimer cette arme' }).click();
  await panel(page).getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator('#section-armes .card-name')).toHaveText([/Arc long/]);
});

test('reads a card, puts it away and takes it back', async ({ page }) => {
  const weapons = page.locator('#section-armes');
  await weapons.locator('.card-name').click();
  await expect(weapons.locator('.prose strong')).toHaveText('(1d10)');
  await weapons.getByRole('button', { name: 'Ranger' }).click();
  await expect(weapons.locator('summary')).toHaveText('Rangé : Épée longue');
  await expectSaved(page, { arme1_combat: 'false' });
  await weapons.locator('summary').click();
  await weapons.locator('.card-name').click();
  await weapons.getByRole('button', { name: 'Garder sous la main' }).click();
  await expect(weapons.locator('summary')).toHaveCount(0);
});

test('spends a feature, a slot and a hit die, and rests give them back', async ({ page }) => {
  await expect(page.getByRole('group', { name: 'Second souffle : 0 sur 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Repos court' }).click();
  await expect(panel(page)).toContainText('Second souffle');
  await nextRolls(page, [[7, 10]]);
  await panel(page).getByRole('button', { name: 'Lancer un dé de vie, 1d10+1' }).click();
  await expect(panel(page).getByRole('status')).toHaveText('+8 PV');
  await expect(page.locator('#sheet-band .hp-value b')).toHaveText('28');
  await page.keyboard.press('Enter');
  await finishPanel(page, 'Finir le repos court');
  await expect(page.getByRole('group', { name: 'Second souffle : 1 sur 1' })).toBeVisible();

  await openChapter(page, 'Magie');
  await page.getByRole('button', { name: 'Bouclier : dépenser un emplacement de niveau 1' }).click();
  await expect(page.getByRole('group', { name: 'Emplacements de niveau 1 : 0 sur 2' })).toBeVisible();
  // With none left at its level, the spell takes the next one.
  await expect(page.getByRole('button', { name: 'Bouclier : dépenser un emplacement de niveau 2' })).toBeVisible();

  await openChapter(page, 'Combat');
  await page.getByRole('button', { name: 'Repos long' }).click();
  await expect(panel(page)).toContainText('Emplacements de niveau 1');
  await finishPanel(page, 'Finir le repos long');
  await expect(page.locator('#sheet-band .hp-value b')).toHaveText('42');
  await openChapter(page, 'Magie');
  await expect(page.getByRole('group', { name: 'Emplacements de niveau 1 : 2 sur 2' })).toBeVisible();
});

test('counts the bag and puts it in order, by the keyboard or by hand', async ({ page, isMobile }) => {
  await openChapter(page, 'Sac');
  const bag = page.locator('#section-equipement');
  await bag.getByRole('button', { name: 'Augmenter la quantité de Potion de soin' }).click();
  await bag.getByRole('button', { name: /^Modifier les pièces/ }).click();
  await panel(page).getByRole('textbox', { name: 'PO', exact: true }).fill('25');
  await finishPanel(page);
  await expect(bag.locator('[data-coin="po"]')).toHaveText('25po');
  for (const name of ['Corde', 'Torche']) {
    await bag.getByRole('button', { name: 'Ajouter un objet', exact: true }).click();
    await panel(page).getByRole('textbox', { name: 'Nom de l’objet' }).fill(name);
    await finishPanel(page, 'Ajouter');
  }
  const names = () => bag.locator('.item-name').allTextContents();
  expect(await names()).toEqual(['Potion de soin', 'Corde', 'Torche']);

  await bag.getByRole('button', { name: 'Ordonner : Sac' }).click();
  await restingBox(panel(page));
  await panel(page).getByRole('button', { name: 'Déplacer Torche' }).press('Home');
  await expect.poll(names).toEqual(['Torche', 'Potion de soin', 'Corde']);

  // The grip follows the mouse or the finger.
  const grip = await panel(page).getByRole('button', { name: 'Déplacer Torche' }).boundingBox();
  const lastGrip = await panel(page).getByRole('button', { name: 'Déplacer Corde' }).boundingBox();
  const x = grip.x + grip.width / 2;
  const y = grip.y + grip.height / 2;
  const destination = lastGrip.y + lastGrip.height;
  const ghost = page.locator('.sortable-ghost');
  if (isMobile) {
    const client = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{ x, y }]);
    for (let step = 1; step <= 8; step += 1) await touch('touchMove', [{ x, y: y + (destination - y) * step / 8 }]);
    await expect(ghost).toHaveText('Torche');
    await touch('touchEnd', []);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 60, { steps: 4 });
    await expect(ghost).toHaveText('Torche');
    // Escape gives the row back without closing the panel.
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(ghost).toHaveCount(0);
    expect(await names()).toEqual(['Torche', 'Potion de soin', 'Corde']);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, destination, { steps: 6 });
    await page.mouse.up();
  }
  await expect.poll(names).toEqual(['Potion de soin', 'Corde', 'Torche']);
  await finishPanel(page);
  await expectSaved(page, { inventaire1_quantite: '3', inventaire3_nom: 'Torche', po: '25' });
});

test('goes back to the character from the panels it leads to', async ({ page }) => {
  await characterName(page).getByRole('button').click();
  await panel(page).getByRole('button', { name: 'Caractéristiques' }).click();
  await panel(page).getByRole('radio', { name: /^DEX/ }).check();
  const back = panel(page).getByRole('button', { name: 'Retour : Personnage' });
  await back.click();
  await expect(panel(page).getByRole('textbox', { name: 'Nom du personnage' })).toHaveValue('Kaela');
  await expect(panel(page).getByRole('button', { name: 'Caractéristiques' })).toBeFocused();
  await expect(back).toHaveCount(0);
  await finishPanel(page);
});

test('merges rapid typing into one step of the history, and goes back to it', async ({ page }) => {
  await characterName(page).getByRole('button').click();
  const name = panel(page).getByRole('textbox', { name: 'Nom du personnage' });
  await name.fill('');
  await name.pressSequentially('Mira la Rouge');
  await finishPanel(page);
  await clickToolbarAction(page, 'Historique');
  const history = page.getByRole('dialog', { name: 'Historique des actions' });
  await restingBox(history);
  await expect(history.locator('.history-entry')).toHaveCount(1);
  await history.getByRole('button', { name: /^Restaurer/ }).click();
  await history.getByRole('button', { name: /^Confirmer/ }).click();
  await page.keyboard.press('Escape');
  await expect(characterName(page)).toHaveText('Kaela');
});

test('reads one chapter at a time on a phone, hit points always in sight', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a wide screen shows everything');
  const bar = page.locator('#toolbar');
  await expect(bar.locator('.hp-value')).toHaveCount(0);
  for (const [chapter, block] of [['Tests', 'competences'], ['Magie', 'sorts'], ['Sac', 'equipement'], ['Histoire', 'quetes']]) {
    await openChapter(page, chapter);
    await expect(page.locator(`#section-${block}`)).toBeVisible();
    await expect(page.locator('#section-armes')).toBeHidden();
    await expect(bar.locator('.hp-value')).toHaveText('20/ 42 PV+5 temporaires');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
  // The panel rises from the bottom, and leaves its buttons in reach.
  await openChapter(page, 'Combat');
  await editCard(page, 'Épée longue');
  const sheet = await restingBox(panel(page));
  const viewport = page.viewportSize();
  expect(sheet.width).toBe(viewport.width);
  expect(sheet.y + sheet.height).toBeLessThanOrEqual(viewport.height + 1);
  await finishPanel(page);
});

test('takes a level, then leads to what is left to choose', async ({ page }) => {
  await characterName(page).getByRole('button').click();
  await panel(page).getByRole('button', { name: 'Passer au niveau 6' }).click();
  // d10, and +1 of constitution.
  await expect(panel(page).getByRole('textbox', { name: 'PV gagnés' })).toHaveValue('7');
  await panel(page).getByRole('button', { name: 'Passer au niveau 6' }).click();
  await expect(panel(page).getByRole('heading', { name: 'Niveau 6 atteint' })).toBeVisible();
  await expect(panel(page).getByRole('button', { name: /^Augmenter une caractéristique/ })).toBeVisible();

  await panel(page).getByRole('button', { name: /^Ajouter une capacité/ }).click();
  await panel(page).getByRole('textbox', { name: 'Nom de la capacité' }).fill('Attaque supplémentaire');
  await panel(page).getByRole('button', { name: 'Ajouter', exact: true }).click();
  // Back to the list: there may be more to add.
  await expect(panel(page).getByRole('heading', { name: 'Niveau 6 atteint' })).toBeVisible();
  await finishPanel(page);
  await expectSaved(page, {
    niveau: '6', points_vie_max: '49', points_vie_actuel: '27', des_vie_max: '6', capacite2: 'Attaque supplémentaire',
  });
});

test('counts in the bag what a weapon shoots', async ({ page }) => {
  await editCard(page, 'Épée longue');
  await panel(page).locator('.fold').filter({ hasText: /^Munitions/ }).locator('summary').click();
  await panel(page).getByRole('radio', { name: 'Potion de soin' }).check();
  await finishPanel(page);
  await nextRolls(page, [[12, 20]]);
  await page.getByRole('button', { name: 'Lancer Épée longue · attaque, +6' }).click();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Épée longue · attaque : 18');
  await expectSaved(page, { inventaire1_quantite: '1' });
});
