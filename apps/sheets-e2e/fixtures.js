import { expect, test as base } from '@playwright/test';

/** Minimal but representative sheet; each test gets a fresh browser context. */
export const SHEET_FIXTURE = {
  nom_personnage: 'Kaela',
  classe: 'Guerrière',
  niveau: '5',
  points_vie_max: '42',
  points_vie_actuel: '20',
  points_vie_temp: '5',
  des_vie: '3',
  des_vie_max: '5',
  force: '16',
  dexterite: '14',
  constitution: '12',
  intelligence: '10',
  sagesse: '12',
  charisme: '8',
  bonus_maitrise: '3',
  perception: 'true',
  save_force: 'true',
  armes_lignes: '1',
  arme1_nom: 'Épée longue',
  arme1_degats_de: '1d8',
  arme1_type_degats: 'tranchant',
  arme1_caracteristique: 'force',
  arme1_maitrise: 'true',
  arme1_notes: 'Polyvalente **(1d10)**.',
  arme1_combat: 'true',
  sorts_lignes: '1',
  sort1_nom: 'Bouclier',
  sort1_niveau: '1',
  inventaire_lignes: '1',
  inventaire1_nom: 'Potion de soin',
  inventaire1_quantite: '2',
  quetes_lignes: '2',
  quete1_titre: 'Retrouver le médaillon',
  quete1_statut: 'en_cours',
  capacites_lignes: '1',
  capacite1: 'Second souffle',
  capacite1_repos_court: 'true',
  capacite_utilisee1: 'true',
  emplacements_sorts_niveau_1: '2',
  emplacement_sort_1_1: 'true',
};

/** For a test that would find the same on any screen: it only runs on the desktop. Without it, a test runs on a phone as well. */
export const ANY_SCREEN = { tag: '@any-screen' };

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript((sheet) => {
      // Without a network, the browser shows a page of its own, which keeps nothing.
      if (location.protocol === 'chrome-error:') return;
      if (new URLSearchParams(location.search).has('emptyCollection')) {
        localStorage.removeItem('perso_sheet');
        localStorage.removeItem('perso_characters');
        return;
      }
      if (localStorage.getItem('perso_sheet') === null) {
        localStorage.setItem('perso_sheet', JSON.stringify(sheet));
      }
    }, SHEET_FIXTURE);
    await use(context);
  },
  page: async ({ page }, use) => {
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await use(page);
    expect(pageErrors, 'uncaught browser errors').toEqual([]);
  },
});

export { expect };

/** The name of the character, on the band. */
export const characterName = (page) => page.locator('#sheet-band h1');

export async function openApp(page) {
  await page.goto('./');
  await expect(characterName(page)).toHaveText('Kaela');
}

export async function openEmptyApp(page) {
  await page.goto('./?emptyCollection=1');
  await expect(page.locator('#empty-roster')).toBeVisible();
}

/** The commands of the top bar, behind a menu on a phone. */
export async function revealToolbarActions(page) {
  const toggle = page.locator('#toolbar-menu-toggle');
  // Right after a reload neither is there yet, and an absent toggle would look like an open menu.
  await expect(toggle.or(page.locator('#toolbar-actions')).filter({ visible: true }).first()).toBeVisible();
  if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
}

export async function clickToolbarAction(page, name) {
  await revealToolbarActions(page);
  await page.locator('#toolbar-actions').getByRole('button', { name, exact: typeof name === 'string' }).click();
}

/** The settings, at one of their pages: Apparence, Affichage, Dés, Lancers or Organiser. */
export async function openSettings(page, name = 'Apparence') {
  await clickToolbarAction(page, 'Paramètres');
  const settings = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  await settings.getByRole('tab', { name, exact: true }).click();
  return settings;
}

/** On a phone, the sheet shows one chapter at a time. */
export async function openChapter(page, name) {
  const chapter = page.getByRole('navigation', { name: 'Chapitres de la fiche' }).getByRole('button', { name, exact: true });
  if (await chapter.isVisible()) await chapter.click();
}

/** Where it stands once it has finished coming in: a panel or a window rises from the bottom of a phone. */
export async function restingBox(locator) {
  await locator.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
  return locator.boundingBox();
}

/** The panel that changes the sheet. */
export const panel = (page) => page.locator('#edit-drawer');

export async function finishPanel(page, button = 'Terminé') {
  await panel(page).getByRole('button', { name: button, exact: true }).click();
  await expect(panel(page)).toHaveCount(0);
}

/** Opens the card of a weapon, a spell, a feature or a quest, then its panel. */
export async function editCard(page, name) {
  const card = page.locator('.card').filter({ has: page.locator('.card-name', { hasText: name }) });
  await card.locator('.card-name').click();
  await card.getByRole('button', { name: `Modifier : ${name}` }).click();
}

export async function rename(page, name) {
  await characterName(page).getByRole('button').click();
  await panel(page).getByRole('textbox', { name: 'Nom du personnage' }).fill(name);
  await finishPanel(page);
}

/** The dice panel: typed rolls, favorites and history. */
export async function openDice(page) {
  await page.locator('#dice-launcher, .chapters-die').filter({ visible: true }).click();
  return page.getByRole('dialog', { name: 'Lancer de dés', exact: true });
}

/** The sheet is written a moment after the last change. */
export const expectSaved = (page, fields) => expect.poll(() => readActiveCharacter(page)).toMatchObject(fields);

export function readActiveCharacter(page) {
  return page.evaluate(() => {
    const { activeCharacterId, characters } = JSON.parse(localStorage.getItem('perso_characters'));
    return characters[activeCharacterId]?.data;
  });
}
