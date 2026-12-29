import {
  ANY_SCREEN, characterName, clickToolbarAction, editCard, expect, expectSaved, finishPanel, openApp, openChapter, panel, readActiveCharacter, rename, restingBox, test,
} from './fixtures.js';
import { runCommand } from './helpers/commands.js';
import { nextRolls, rollNormally } from './helpers/dice.js';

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
  // Only the dots tell what the character is good at.
  await expect(page.locator('[data-skill="perception"]').getByRole('img', { name: 'Maîtrise' })).toBeVisible();
  await expect(page.locator('[data-skill="athletisme"]').getByRole('img')).toHaveCount(0);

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
  // Resisted: half of it, as in the search.
  await amount.fill('5/2');
  await amount.press('Enter');
  await expect(hitPoints.locator('.hp-value b')).toHaveText('11');
  await amount.fill('99');
  await amount.press('Enter');
  await expect(hitPoints.locator('.hp-value b')).toHaveText('0');

  const saves = page.getByRole('group', { name: 'Jets de sauvegarde contre la mort' });
  await nextRolls(page, [[1, 20]]);
  await rollNormally(saves.getByRole('button', { name: 'Lancer une sauvegarde contre la mort' }));
  await expect(saves.getByRole('group', { name: /^Échecs : 2 sur 3/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await saves.getByRole('button', { name: 'Rendre : Échecs' }).click();
  // The third one: the hill comes first, then the sheet again.
  await page.getByRole('dialog', { name: 'La tombe de Kaela' }).getByRole('button', { name: 'Laisser reposer' }).click();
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

test('keeps weapon mastery and multiple properties alongside free text', async ({ page }) => {
  await editCard(page, 'Épée longue');
  const drawer = panel(page);
  const fold = (title) => drawer.getByText(title, { exact: true });
  await fold('Botte').click();
  await drawer.getByRole('radio', { name: 'Ouverture' }).check({ force: true });
  await fold('Propriétés').click();
  const properties = drawer.getByRole('group', { name: 'Propriétés' });
  for (const name of ['Finesse', 'Légère', 'Autre']) {
    await properties.getByRole('checkbox', { name }).check({ force: true });
  }
  const other = drawer.getByRole('textbox', { name: 'Autre propriété' });
  await other.fill('Argentée');
  await finishPanel(page);
  await expectSaved(page, { arme1_botte: 'Ouverture', arme1_proprietes: 'Finesse, Légère, Argentée' });

  const tags = page.locator('#section-armes .card-name .tags em');
  await expect(tags).toHaveText([/tranchant/i, 'Ouverture', 'Finesse', 'Légère', 'Argentée']);
  await page.getByRole('button', { name: 'Modifier : Épée longue' }).click();
  await fold('Propriétés').click();
  await expect(other).toHaveValue('Argentée');
  await properties.getByRole('checkbox', { name: 'Finesse' }).uncheck({ force: true });
  await fold('Botte').click();
  await drawer.getByRole('radio', { name: 'Autre' }).check({ force: true });
  await drawer.getByRole('textbox', { name: 'Botte' }).fill('Feinte');
  await finishPanel(page);
  await expectSaved(page, { arme1_botte: 'Feinte', arme1_proprietes: 'Légère, Argentée' });
  await page.locator('#section-armes .card-name').click();
  await expect(tags).toHaveText([/tranchant/i, 'Feinte', 'Légère', 'Argentée']);
  await expect(tags.last()).toBeInViewport();
});

test('reads a card, puts it away and takes it back', async ({ page }) => {
  const weapons = page.locator('#section-armes');
  await weapons.locator('.card-name').click();
  await expect(weapons.locator('.card-links + .prose strong')).toHaveText('(1d10)');
  await weapons.getByRole('button', { name: 'Ranger' }).click();
  await expect(weapons.locator('summary')).toHaveText('Rangé : Épée longue');
  await expectSaved(page, { arme1_combat: 'false' });
  await weapons.locator('summary').click();
  await weapons.locator('.card-name').click();
  await weapons.getByRole('button', { name: 'Garder sous la main' }).click();
  await expect(weapons.locator('summary')).toHaveCount(0);
});

test('a click outside closes the panel, and keeps what was typed', ANY_SCREEN, async ({ page }) => {
  // Above the panel on a phone, beside it on a larger screen.
  const clickOutside = () => page.mouse.click(8, 70);
  await characterName(page).getByRole('button').click();
  await panel(page).getByRole('textbox', { name: 'Nom du personnage' }).fill('Kaela Ventrouge');
  await clickOutside();
  await expect(panel(page)).toHaveCount(0);
  await expectSaved(page, { nom_personnage: 'Kaela Ventrouge' });

  await page.getByRole('button', { name: 'Repos court' }).click();
  await panel(page).getByRole('button', { name: /Lancer un dé de vie/ }).click();
  await expect(page.locator('.dice-flash-total')).toBeVisible();
  // This one clears the dice off the table, no more.
  await clickOutside();
  await expect(page.locator('.dice-flash')).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  await clickOutside();
  await expect(panel(page)).toHaveCount(0);
  // The rest was not taken.
  await expect(page.getByRole('group', { name: 'Second souffle : 0 sur 1' })).toBeVisible();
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
  await expect(panel(page).getByRole('img', { name: 'Votre personnage s’endort près d’un feu de camp' })).toBeVisible();
  await finishPanel(page, 'Finir le repos long');
  await expect(page.locator('#sheet-band .hp-value b')).toHaveText('42');
  await openChapter(page, 'Magie');
  await expect(page.getByRole('group', { name: 'Emplacements de niveau 1 : 2 sur 2' })).toBeVisible();
});

test('follows a fight turn by turn, and ends what was counted in rounds', async ({ page }) => {
  const turn = page.getByRole('region', { name: 'Suivi du combat' });
  await expect(turn).toHaveCount(0);
  await page.locator('#sheet-band').getByRole('button', { name: 'Suivre le combat' }).click();
  await expect(turn).toContainText('Tour1');

  await nextRolls(page, [[12, 20]]);
  await rollNormally(page.getByRole('button', { name: /^Lancer Épée longue · attaque, / }));
  await page.keyboard.press('Enter');
  await expect(turn.getByRole('button', { name: 'Action dépensée' })).toBeVisible();
  await turn.getByRole('button', { name: 'Réaction disponible' }).click();

  const states = page.locator('#sheet-band').getByRole('group', { name: 'États', exact: true });
  await runCommand(page, '+empoisonné 1');
  await runCommand(page, 'effet bénédiction 10');
  await expect(states).toContainText('Empoisonné · 1');
  await turn.getByRole('button', { name: 'Nouveau tour' }).click();
  await expect(page.locator('#save-status')).toHaveText('Prend fin : Empoisonné');
  await expect(turn).toContainText('Tour2');
  await expect(turn.getByRole('button', { name: /disponible$/ })).toHaveCount(3);
  await expect(states).toContainText('Bénédiction · 9');
  await expect(states).not.toContainText('Empoisonné');

  await page.getByRole('button', { name: 'Fin du combat' }).filter({ visible: true }).first().click();
  await expect(turn).toHaveCount(0);
});

test('pays with the change, and exchanges coins of the same worth', ANY_SCREEN, async ({ page }) => {
  await runCommand(page, '+3 po');
  await runCommand(page, '+2 pp');
  await openChapter(page, 'Sac');
  await page.getByRole('button', { name: /^Modifier les pièces/ }).click();
  await panel(page).getByRole('textbox', { name: 'Montant' }).fill('5');
  await expect(panel(page).getByRole('status')).toHaveText('PP 2 → 1 · PO 3 → 8');
  await panel(page).getByRole('button', { name: 'Payer', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Casser 1 PP en 10 PO' }).click();
  await expect(panel(page).getByRole('textbox', { name: 'PO', exact: true })).toHaveValue('18');
  await panel(page).getByRole('textbox', { name: 'Montant' }).fill('19');
  await expect(panel(page).getByRole('button', { name: 'Payer', exact: true })).toBeDisabled();
  await finishPanel(page);
  await expectSaved(page, { po: '18', pp: '0' });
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

test('goes back to the character from the panels it leads to', ANY_SCREEN, async ({ page }) => {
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

test('merges rapid typing into one step of the history, and goes back to it', ANY_SCREEN, async ({ page }) => {
  await characterName(page).getByRole('button').click();
  const name = panel(page).getByRole('textbox', { name: 'Nom du personnage' });
  await name.fill('');
  await name.pressSequentially('Mira la Rouge');
  await finishPanel(page);
  await clickToolbarAction(page, 'Historique');
  const history = page.getByRole('dialog', { name: 'Historique des actions' });
  await restingBox(history);
  await expect(history.locator('.history-entry')).toHaveCount(1);
  await history.getByRole('button', { name: /^Annuler « / }).click();
  await page.keyboard.press('Escape');
  await expect(characterName(page)).toHaveText('Kaela');
});

test('reveals clamped history text above the dialog', ANY_SCREEN, async ({ page }) => {
  const name = `Maraline de Hautecombe, ${'qui a traversé les sept mers et toutes les îles du nord, '.repeat(6)}gardienne du dernier phare`;
  await rename(page, name);
  await clickToolbarAction(page, 'Historique');
  const history = page.getByRole('dialog', { name: 'Historique des actions' });
  const folded = history.locator('.history-text');
  await folded.hover();
  const tooltip = history.locator('.overflow-tooltip');
  await expect(tooltip).toContainText(name);
  await expect(tooltip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(history).toBeVisible();
});

test('says each action in plain words, undoes several of them at once, and loses nothing', async ({ page }) => {
  for (const words of ['-4', '+2', '+10 po']) await runCommand(page, words);
  await clickToolbarAction(page, 'Historique');
  const history = page.getByRole('dialog', { name: 'Historique des actions' });
  await restingBox(history);
  const actions = history.locator('.history-entry');
  await expect(actions.locator('.history-what > strong')).toHaveText(['Bourse', 'Soins', 'Dégâts']);
  await expect(actions.locator('.history-side b')).toHaveText(['+10 po', '+2', '−4']);
  await history.getByRole('button', { name: 'Annuler « Soins +2 » et l’action d’après' }).click();
  await expect(history.getByText('La fiche en est ici')).toBeVisible();
  await expect(history.locator('.history-entry[data-undone]')).toHaveCount(2);
  await expect.poll(async () => (await readActiveCharacter(page)).points_vie_temp).toBe('1');
  // One comes back by itself, the other one from the bar.
  await history.getByRole('button', { name: 'Rétablir « Soins +2 »' }).click();
  await expect(history.locator('.history-entry[data-undone]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(history).toBeHidden();
  await page.getByRole('button', { name: 'Rétablir', exact: true }).click();
  await expect(page.getByText('Rétabli : Bourse +10 po')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rétablir', exact: true })).toHaveCount(0);

  // A new change leads somewhere else: what was undone is gone for good.
  await page.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await runCommand(page, '-1');
  await expect(page.getByRole('button', { name: 'Rétablir', exact: true })).toHaveCount(0);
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

test('follows the pace of the class for the slots, once the player agrees', ANY_SCREEN, async ({ page }) => {
  await characterName(page).getByRole('button').click();
  await panel(page).getByRole('textbox', { name: 'Classe', exact: true }).fill('Paladin');
  await finishPanel(page);
  await openChapter(page, 'Magie');
  const magic = page.locator('#section-sorts');
  const advice = magic.getByRole('complementary');
  // One of the levels was typed by hand: nobody corrects that.
  await expect(advice).toHaveCount(0);
  await magic.getByRole('button', { name: 'Niveau 1, régler les emplacements de sorts' }).click();
  await panel(page).getByRole('button', { name: 'Revenir au nombre prévu par le niveau' }).click();
  await finishPanel(page);
  await expect(magic.getByRole('heading', { name: /Niveau 3/ })).toBeVisible();
  await advice.getByRole('button', { name: 'Corriger' }).click();
  await expect(advice).toHaveCount(0);
  await expect(magic.getByRole('group', { name: /^Emplacements de niveau 2 : 2 sur 2/ })).toBeVisible();
  await expect(magic.getByRole('heading', { name: /Niveau 3/ })).toHaveCount(0);
  await expectSaved(page, { progression_sorts: 'half' });
});

test('sets the slots of a character who does not have as many as a wizard', ANY_SCREEN, async ({ page }) => {
  await openChapter(page, 'Magie');
  const magic = page.locator('#section-sorts');
  await magic.getByRole('button', { name: 'Niveau 1, régler les emplacements de sorts' }).click();
  const level = (number) => panel(page).getByRole('textbox', { name: `Niveau ${number}`, exact: true });
  // Two were set by hand; the others follow the level.
  await expect(level(1)).toHaveValue('2');
  await expect(level(2)).toHaveAttribute('placeholder', '3');
  await level(1).fill('4');
  await panel(page).getByRole('button', { name: 'Niveau 2 : moins 1' }).click();
  await level(3).fill('0');
  await finishPanel(page);
  await expect(magic.getByRole('group', { name: 'Emplacements de niveau 1 : 3 sur 4' })).toBeVisible();
  await expect(magic.getByRole('group', { name: 'Emplacements de niveau 2 : 2 sur 2' })).toBeVisible();
  await expect(magic.getByRole('heading', { name: /Niveau 3/ })).toHaveCount(0);

  // Also from any other level, from the spellcasting and from the search.
  await magic.getByRole('button', { name: 'Niveau 2, régler les emplacements de sorts' }).click();
  await panel(page).getByRole('button', { name: 'Revenir au nombre prévu par le niveau' }).click();
  await expect(level(1)).toHaveValue('');
  await finishPanel(page);
  await expect(magic.getByRole('group', { name: 'Emplacements de niveau 1 : 3 sur 4' })).toBeVisible();
  await expect(magic.getByRole('group', { name: 'Emplacements de niveau 3 : 2 sur 2' })).toBeVisible();
  await magic.getByRole('button', { name: /^DD de sauvegarde/ }).click();
  await expect(panel(page)).toContainText('4, 3, 2');
  await panel(page).getByRole('button', { name: 'Régler les emplacements de sorts', exact: true }).click();
  await expect(level(1)).toBeVisible();
  await page.keyboard.press('Escape');
  await runCommand(page, 'emplacements');
  await expect(level(1)).toBeVisible();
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

test('counts in the bag what a weapon shoots', ANY_SCREEN, async ({ page }) => {
  await editCard(page, 'Épée longue');
  await panel(page).locator('.fold').filter({ hasText: /^Munitions/ }).locator('summary').click();
  await panel(page).getByRole('radio', { name: 'Potion de soin' }).check();
  await finishPanel(page);
  await nextRolls(page, [[12, 20]]);
  await rollNormally(page.getByRole('button', { name: 'Lancer Épée longue · attaque, +6' }));
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Épée longue · attaque : 18');
  await expectSaved(page, { inventaire1_quantite: '1' });
});
