import { clickSheetTool, clickToolbarAction } from '../fixtures.js';

/** Type something in the palette and run its first result. */
export async function runCommand(page, command) {
  await clickSheetTool(page, 'Rechercher et commandes rapides');
  const search = page.getByRole('combobox', { name: 'Rechercher et commandes rapides' });
  await search.fill(command);
  await search.press('Enter');
}

/** Open the raw JSON drawer from the file menu (desktop only). */
export async function openJsonEditor(page) {
  await clickToolbarAction(page, 'Fichier');
  await page.getByRole('dialog', { name: 'Fichier' }).getByRole('button', { name: 'Ouvrir l’éditeur JSON' }).click();
  return page.getByRole('complementary', { name: 'JSON de la fiche' });
}

/** Open the palette and type without running anything. */
export async function searchQuery(page, query) {
  await clickSheetTool(page, 'Rechercher et commandes rapides');
  const search = page.getByRole('combobox', { name: 'Rechercher et commandes rapides' });
  await search.fill(query);
  return search;
}
