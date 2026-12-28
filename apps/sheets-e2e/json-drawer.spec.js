import {
  ANY_SCREEN, characterName, expect, openApp, readActiveCharacter, test,
} from './fixtures.js';
import { openJsonEditor } from './helpers/commands.js';

test('changes a value where it is read, on a phone as well', async ({ page }) => {
  await openApp(page);
  const drawer = await openJsonEditor(page, 'Arbre');
  const branch = (name) => drawer.getByRole('button', { name, expanded: false });
  await branch(/^character /).click();
  await branch(/^identity /).click();
  const name = drawer.getByRole('button', { name: /^Modifier characterName/ });
  await name.click();
  const field = drawer.getByRole('textbox', { name: 'Modifier characterName' });
  await field.fill('Kaela abandon');
  await field.press('Escape');
  await expect(name).toHaveText('Kaela');
  await name.click();
  await field.fill('Kaela arbre');
  await field.press('Enter');
  await expect(name).toHaveText('Kaela arbre');
  await expect(drawer.getByRole('status')).toHaveText('Modifications enregistrées.');
  await expect.poll(async () => (await readActiveCharacter(page)).nom_personnage).toBe('Kaela arbre');

  // Only what answers is left, with the way that leads to it.
  await drawer.getByRole('searchbox', { name: 'Clé ou valeur' }).fill('epee');
  await expect(drawer.getByRole('button', { name: /^Modifier nom : Épée longue/ })).toBeVisible();
  await expect(branch(/^character /)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(branch(/^weapons /)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(characterName(page)).toHaveText('Kaela arbre');
});

test('shows on the sheet what is being changed, and leaves the focus in the field', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sheet is behind the JSON');
  await openApp(page);
  const drawer = await openJsonEditor(page, 'Arbre');
  await drawer.getByRole('searchbox', { name: 'Clé ou valeur' }).fill('medaillon');
  await drawer.getByRole('button', { name: /^Modifier titre/ }).click();
  await expect(page.locator('li[data-found], .card[data-found]')).toContainText('Retrouver le médaillon');
  // Its light goes out by itself: the place is looked for without it.
  await expect(page.locator('main').getByText('Retrouver le médaillon').first()).toBeInViewport();
  await expect(drawer.getByRole('textbox', { name: 'Modifier titre' })).toBeFocused();

  // Changed in a window only: the button of that window lights up, not the whole band. And what the page does not show puts the light out.
  const pick = async (query, name) => {
    await drawer.getByRole('searchbox', { name: 'Clé ou valeur' }).fill(query);
    await drawer.getByRole('button', { name }).click();
  };
  await pick('hitPoints', /^hitPoints /);
  await drawer.getByRole('button', { name: /^Modifier current/ }).click();
  await expect(page.locator('[data-found]')).toHaveClass('hp-gauge');
  await pick('textAreaMode', /^Modifier textAreaMode/);
  await expect(page.locator('[data-found]')).toHaveCount(0, { timeout: 1000 });
});

test('finds its way in the text, up to the line that is wrong', async ({ page }) => {
  await openApp(page);
  const drawer = await openJsonEditor(page);
  const editor = drawer.getByRole('textbox', { name: 'JSON brut éditable' });
  const search = drawer.getByRole('searchbox', { name: 'Clé ou valeur' });
  await search.fill('epee longue');
  await expect(drawer.locator('[data-mark="current"]')).toBeInViewport();
  await expect(drawer.locator('[data-mark="current"]')).toContainText('Épée longue');

  const text = await editor.inputValue();
  const line = text.split('\n').findIndex((row) => row.includes('Épée longue')) + 1;
  await editor.fill(text.replace(/("Épée longue"),/, '$1'));
  await expect(drawer.getByRole('status')).toHaveText(`JSON invalide : ligne ${line}, il manque une virgule.`);
  await drawer.locator('.json-drawer-editor').evaluate((box) => { box.scrollTop = 0; });
  await drawer.getByRole('button', { name: 'Y aller' }).click();
  await expect(drawer.locator('[data-mark="fault"]')).toBeInViewport();
  await page.keyboard.type(',');
  await expect(drawer.getByRole('status')).toHaveText('Modifications enregistrées.');
  // The field and its colours wrap alike: a click falls on the letter that is seen.
  expect(await editor.evaluate((field) => Math.abs(field.scrollHeight - field.previousElementSibling.offsetHeight))).toBeLessThan(3);
});

test('saves valid edits, never invalid ones, and asks before losing a draft', ANY_SCREEN, async ({ page }) => {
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
