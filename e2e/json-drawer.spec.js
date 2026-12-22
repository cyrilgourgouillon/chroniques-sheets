import {
  characterName, clickToolbarAction, expect, openApp, readActiveCharacter, test,
} from './fixtures.js';
import { openJsonEditor } from './helpers/commands.js';

test('is only offered where there is room for it', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the other tests open it');
  await openApp(page);
  await clickToolbarAction(page, 'Fichier');
  await expect(page.getByRole('dialog', { name: 'Fichier' }).getByRole('button', { name: 'Charger' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ouvrir l’éditeur JSON' })).toHaveCount(0);
});

test('saves valid edits, never invalid ones, and asks before losing a draft', async ({ page, isMobile }) => {
  test.skip(isMobile, 'JSON editor is desktop-only');
  await openApp(page);
  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  const json = JSON.parse(await editor.inputValue());
  json.character.identity.characterName = 'Kaela JSON';
  await editor.fill(JSON.stringify(json, null, 2));
  await expect(characterName(page)).toHaveText('Kaela JSON');
  await expect(drawer.getByRole('status')).toContainText('Modifications enregistrées.');

  await editor.fill('{invalid');
  await expect(drawer.getByRole('status')).toContainText('JSON invalide');
  page.once('dialog', (dialog) => dialog.dismiss());
  await drawer.getByRole('button', { name: 'Fermer le JSON' }).click();
  await expect(editor).toHaveValue('{invalid');
  await expect(characterName(page)).toHaveText('Kaela JSON');

  // Closed well inside the delay of the autosave, a valid draft is not lost.
  json.character.identity.characterName = 'Kaela fermeture';
  await editor.fill(JSON.stringify(json, null, 2));
  await drawer.getByRole('button', { name: 'Fermer le JSON' }).click();
  await expect(drawer).toHaveCount(0);
  await expect.poll(async () => (await readActiveCharacter(page)).nom_personnage).toBe('Kaela fermeture');
});
