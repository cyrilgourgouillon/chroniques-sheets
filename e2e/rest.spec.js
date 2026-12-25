import {
  ANY_SCREEN, expect, openApp, panel, test,
} from './fixtures.js';

const rested = (page) => page.locator('html').getAttribute('data-rested');
const points = (page) => page.locator('#sheet-band .hp-value');

for (const [name, message, left] of [
  ['long', 'Repos long terminé. Votre personnage est frais et dispos.', '42/ 42 PV'],
  ['court', 'Repos court terminé. De quoi repartir.', '20/ 42 PV'],
]) {
  test(`the sheet shines for a moment once a rest is over: ${name}`, async ({ page }) => {
    await openApp(page);
    expect(await rested(page)).toBeNull();
    await page.getByRole('button', { name: `Repos ${name}` }).click();
    await panel(page).getByRole('button', { name: `Finir le repos ${name}` }).click();
    expect(await rested(page)).toBe('true');
    await expect(page.locator('#save-status')).toHaveText(message);
    await expect(points(page)).toContainText(left);
    // Nothing is held up by it, and nothing is left of it.
    await page.getByRole('button', { name: 'Annuler la dernière modification' }).click();
    await expect(points(page)).toContainText('20/ 42 PV');
    await expect.poll(() => rested(page)).toBeNull();
  });
}

test('a rest that is given up says nothing', ANY_SCREEN, async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Repos long' }).click();
  await panel(page).getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect(panel(page)).toHaveCount(0);
  expect(await rested(page)).toBeNull();
  await expect(points(page)).toContainText('20/ 42 PV');
});
