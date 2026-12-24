import { clickToolbarAction } from '../fixtures.js';

const searchField = (page) => page.getByRole('combobox', { name: 'Rechercher et commandes rapides' });

/** Type in the search without running anything. */
export async function searchQuery(page, query) {
  const search = searchField(page);
  // On a phone the field may be folded on its icon: focusing it is what opens it.
  await search.focus();
  await search.fill(query);
  return search;
}

/** Type something in the search and run its first result. */
export async function runCommand(page, command) {
  await (await searchQuery(page, command)).press('Enter');
}

/** Open the JSON of the sheet from the file menu, as a text or as a tree. */
export async function openJsonEditor(page, view = 'Texte') {
  await clickToolbarAction(page, 'Fichier');
  await page.getByRole('dialog', { name: 'Fichier' }).getByRole('button', { name: 'Ouvrir l’éditeur JSON' }).click();
  const drawer = page.getByRole('complementary', { name: 'JSON de la fiche' });
  if (view) await drawer.getByRole('radio', { name: view }).check({ force: true });
  return drawer;
}
