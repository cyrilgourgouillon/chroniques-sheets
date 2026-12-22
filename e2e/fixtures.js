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
  mort_succes_1: 'true',
  mort_echecs_1: 'true',
  armes_lignes: '1',
  arme1_nom: 'Épée longue',
  arme1_degats_de: '1d8',
  arme1_type_degats: 'tranchant',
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

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript((sheet) => {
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

export async function openApp(page) {
  await page.goto('./');
  await expect(page.locator('[data-field="nom_personnage"]')).toHaveValue('Kaela');
}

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

export async function clickSheetTool(page, name) {
  const tool = page.locator('#sheet-tools').getByRole('button', { name });
  const toggle = page.locator('#sheet-mobile-tools-toggle[aria-expanded="false"]');
  if (!(await tool.isVisible()) && await toggle.isVisible()) await toggle.click();
  await tool.click();
}

export async function openEmptyApp(page) {
  await page.goto('./?emptyCollection=1');
  await expect(page.locator('#empty-roster')).toBeVisible();
}

export function field(page, name) {
  return page.locator(`[data-field="${name}"]`);
}

/** A tap on the sheet opens the choice of a mode. On the combat summary, the mode of a d20 is chosen beforehand. */
export async function rollNormally(page, target) {
  const rollsAtOnce = await target.evaluate((element) => {
    const button = element.closest('button');
    return Boolean(button.closest('.combat-summary')) && !button.matches('.roll-chip--damage');
  });
  await target.click();
  if (!rollsAtOnce && await page.evaluate(() => window.matchMedia('(pointer: coarse)').matches)) {
    const menu = page.getByRole('menu', { name: /Choisir le mode pour/ });
    await expect(menu).toBeVisible();
    await menu.getByRole('menuitem', { name: 'Normal', exact: true }).click();
  }
}

export function readActiveCharacter(page) {
  return page.evaluate(() => {
    const { activeCharacterId, characters } = JSON.parse(localStorage.getItem('perso_characters'));
    return characters[activeCharacterId]?.data;
  });
}
