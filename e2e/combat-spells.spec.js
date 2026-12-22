import {
  clickToolbarAction, expect, field, openApp, readActiveCharacter, rollNormally, SHEET_FIXTURE, test,
} from './fixtures.js';

test('opens the combat summary and returns to the editable sheet', async ({ page }) => {
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'combat-summary');
  await expect(page.getByRole('button', { name: 'Retour à la fiche' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Imprimer / PDF' })).toHaveCount(0);
  await expect(page.locator('.combat-summary').getByText('Kaela', { exact: true })).toBeVisible();
  await expect(page.locator('#section-combat')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => { Math.random = () => 0.5; });
  await rollNormally(page, page.getByRole('button', { name: 'Lancer Initiative ou choisir un mode', exact: true }));
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Initiative : 13');
  await page.keyboard.press('Enter');
  await clickToolbarAction(page, 'Fiche');
  await expect(page.locator('main')).toHaveAttribute('data-view', 'sheet');
});

test('fits the whole character on one laptop screen, attacks first', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones scroll, with shortcuts');
  await page.setViewportSize({ width: 1440, height: 900 });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');

  const attacks = page.locator('.summary-attacks');
  await expect(attacks.getByRole('heading', { name: 'Attaques' })).toBeVisible();
  await expect(page.locator('.summary-card h3').first()).toHaveText('Attaques');
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBe(0);
  const [bar, ...cards] = await page.locator('.summary-action-bar, .summary-card').evaluateAll((elements) => elements
    .sort((left) => (left.matches('.summary-action-bar') ? -1 : 0))
    .map((element) => element.getBoundingClientRect().toJSON()));
  expect(cards.length).toBeGreaterThan(4);
  cards.forEach((card) => expect(card.bottom).toBeLessThanOrEqual(bar.top));
  // The board uses the width of the page.
  expect(Math.max(...cards.map(({ right }) => right)) - Math.min(...cards.map(({ left }) => left))).toBeGreaterThan(1380);
});

test('jumps to each part of the summary on a phone, hit points in sight', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'shortcuts are for phones');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  const shortcuts = page.getByRole('navigation', { name: 'Aller à une partie du résumé' });
  await expect(shortcuts.getByRole('button')).toHaveText(['PV 20/42', 'Attaques', 'Capacités', 'Sorts', 'Tests']);
  await shortcuts.getByRole('button', { name: 'Tests' }).click();
  await expect(page.getByRole('heading', { name: 'Tests et sauvegardes' })).toBeInViewport();
  await expect(shortcuts).toBeInViewport({ ratio: 1 });
  const [heading, nav] = await Promise.all([page.getByRole('heading', { name: 'Tests et sauvegardes' }).boundingBox(), shortcuts.boundingBox()]);
  expect(heading.y).toBeGreaterThanOrEqual(nav.y + nav.height);
  await shortcuts.getByRole('button', { name: /PV/ }).click();
  await expect(page.locator('.summary-hit-points')).toBeInViewport();
});

test('rolls every check, prepares an advantage and keeps the last result at hand', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  const summary = page.locator('.combat-summary');
  const status = page.locator('.dice-flash').getByRole('status');
  const bar = summary.getByRole('region', { name: 'Dés rapides et dernier jet' });
  const advantage = bar.getByRole('radio', { name: 'Avantage', exact: true });
  const rollWith = (values, action) => page.evaluate((next) => { Math.random = () => next.shift() ?? 0.5; }, values).then(action);

  await rollWith([0.5], () => summary.getByRole('button', { name: 'Lancer Force · test ou choisir un mode' }).click());
  await expect(status).toHaveText('Force · test : 14');
  await page.keyboard.press('Enter');

  await advantage.check({ force: true });
  await rollWith([0.1, 0.9], () => summary.getByRole('button', { name: 'Lancer Athlétisme ou choisir un mode' }).click());
  await expect(status).toHaveText('Athlétisme : 22');
  await expect(advantage).not.toBeChecked();
  await expect(bar.getByRole('radio', { name: 'Normal' })).toBeChecked();
  await page.keyboard.press('Enter');

  const attack = summary.getByRole('button', { name: 'Lancer Épée longue · attaque ou choisir un mode' });
  await rollWith([0.5], () => attack.click());
  await expect(status).toHaveText('Épée longue · attaque : 11');
  await page.keyboard.press('Enter');
  const last = bar.locator('.summary-last-roll');
  if (await last.isVisible()) {
    await expect(last).toContainText('Épée longue · attaque11');
    await rollWith([0.5], () => last.getByRole('button', { name: 'Lancer les dégâts' }).click());
    await expect(status).toHaveText('Épée longue · dégâts : 5');
    await page.keyboard.press('Enter');
    await rollWith([0.5], () => bar.getByRole('button', { name: 'Lancer un d20' }).click());
    await expect(status).toHaveText('1d20 : 11');
  }
});

test('brings death saves forward when the character falls, and rests from the summary', async ({ page }) => {
  await openApp(page);
  await page.locator('#section-header').getByRole('checkbox', { name: 'Succès 1' }).uncheck({ force: true });
  await page.locator('#section-header').getByRole('checkbox', { name: 'Échecs 1' }).uncheck({ force: true });
  await clickToolbarAction(page, 'Résumé');
  const summary = page.locator('.combat-summary');
  const deathSave = summary.getByRole('button', { name: 'Lancer Sauvegarde contre la mort ou choisir un mode' });
  await expect(deathSave).toBeHidden();
  await summary.getByRole('spinbutton', { name: 'Quantité' }).fill('99');
  await summary.getByRole('button', { name: 'Appliquer des dégâts' }).click();
  await expect(summary.locator('.summary-hit-points')).toContainText('0 / 42');
  await expect(deathSave).toBeVisible();

  await summary.getByRole('checkbox', { name: 'Inspiration' }).check();
  await summary.getByRole('button', { name: 'Repos long' }).click();
  await page.getByRole('dialog', { name: /Repos long/ }).getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(summary.locator('.summary-hit-points')).toContainText('42 / 42');
  await expect(deathSave).toBeHidden();
  await expect.poll(() => readActiveCharacter(page).then((data) => data.inspiration)).toBe('true');
});

test('rolls a potion and counts it down from the summary', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.getByRole('button', { name: 'Dés et résumé de combat pour Potion de soin' }).click();
  const options = page.locator('.inventory-options');
  await expect(options.getByRole('checkbox', { name: 'Inclure Potion de soin dans le résumé de combat' })).not.toBeChecked();
  await options.getByRole('button', { name: 'Ajouter un jet' }).click();
  await options.getByRole('textbox', { name: 'Expression du jet 1' }).fill('2d4+2');
  await expect(options.getByRole('checkbox', { name: 'Inclure Potion de soin dans le résumé de combat' })).toBeChecked();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');

  const items = page.locator('.summary-items');
  await page.evaluate(() => { Math.random = () => 0.5; });
  await items.getByRole('button', { name: 'Lancer Potion de soin · 2d4+2' }).click();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Potion de soin · 2d4+2 : 8');
  await page.keyboard.press('Enter');
  const spend = items.getByRole('button', { name: 'Réduire la quantité de Potion de soin' });
  await spend.click();
  await spend.click();
  await expect(items.getByRole('group', { name: 'Stock · Potion de soin' })).toContainText('× 0');
  await expect(spend).toBeDisabled();
  await page.reload();
  await expect(items).toContainText('× 0');
});

test('leaves magic out for a character who casts no spell', async ({ page }) => {
  await page.addInitScript((sheet) => localStorage.setItem('perso_sheet', JSON.stringify(sheet)), {
    nom_personnage: 'Kaela', classe: 'Barbare', niveau: '5', points_vie_max: '50', points_vie_actuel: '50',
  });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  await expect(page.locator('.summary-card h3')).toHaveText(['Attaques', 'Capacités de classe', 'Tests et sauvegardes', 'Compétences']);
});

test('shows the start of the Markdown and opens full descriptions for class features, spells and weapons', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript((sheet) => localStorage.setItem('perso_sheet', JSON.stringify(sheet)), {
    ...SHEET_FIXTURE,
    textarea_mode: 'edit',
    capacite1_description: '### Activation\n\n**Bonus**\n\nTroisième ligne\n\n- Détail de capacité',
    sort1_temps: '1 réaction',
    sort1_notes: '### Effet\n\n**Protection**\n\nTroisième ligne\n\n> Détail du sort',
    arme1_notes: '### Propriétés\n\n**Polyvalente**\n\nTroisième ligne\n\n- Détail de l’arme',
  });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');

  const counter = page.getByRole('group', { name: 'Usages · Second souffle' });
  await expect(counter.getByRole('button', { name: 'Utiliser Second souffle' })).toHaveText('−');
  await expect(counter.getByRole('button', { name: 'Rendre un usage à Second souffle' })).toHaveText('+');

  for (const [card, title, heading, emphasis, lastBlock, lastLine] of [
    ['.summary-features', 'Second souffle', 'Activation', 'Bonus', 'li', 'Détail de capacité'],
    ['.summary-spells', 'Bouclier', 'Effet', 'Protection', 'blockquote', 'Détail du sort'],
    ['.summary-attacks', 'Épée longue', 'Propriétés', 'Polyvalente', 'li', 'Détail de l’arme'],
  ]) {
    const preview = page.locator(`${card} .summary-description-preview`);
    const button = page.getByRole('button', { name: `Détails de ${title}` });
    await expect(preview.locator('h3')).toHaveText(heading);
    await expect(preview.locator('strong')).toHaveText(emphasis);
    // Every block runs on the same lines, and the preview never takes more than four.
    const { height, lineHeight, headingTop, emphasisTop } = await preview.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      lineHeight: parseFloat(getComputedStyle(element).lineHeight),
      headingTop: element.querySelector('h3').getBoundingClientRect().top,
      emphasisTop: element.querySelector('strong').getBoundingClientRect().top,
    }));
    expect(height).toBeLessThanOrEqual(4 * lineHeight + 1);
    expect(emphasisTop).toBeCloseTo(headingTop, 0);
    expect((await button.boundingBox()).y).toBeLessThan((await preview.boundingBox()).y);

    await button.click();
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: heading })).toBeVisible();
    await expect(dialog.locator(lastBlock)).toHaveText(lastLine);
    const help = dialog.getByRole('link', { name: `Rechercher « ${title} » sur AideDD` });
    const close = dialog.getByRole('button', { name: 'Fermer la fenêtre' });
    await expect(help).toBeVisible();
    await expect(help).toHaveAttribute('href', `https://www.aidedd.org/search/?${new URLSearchParams({ q: title })}`);
    await expect(help).toHaveAttribute('target', '_blank');
    await expect(close).toBeFocused();
    const titleBounds = await dialog.getByRole('heading', { name: title, exact: true }).boundingBox();
    const helpBounds = await help.boundingBox();
    expect(helpBounds.x - (titleBounds.x + titleBounds.width)).toBeCloseTo(8, 0);
    const bounds = await dialog.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
    if (isMobile) await close.click();
    else await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  }
  await expect(page.locator('.summary-spells').getByText('1 réaction', { exact: true }).first()).toBeVisible();
  await expect(page.locator('.summary-attacks').getByText('tranchant', { exact: true })).toBeVisible();
  await expect(page.locator('.summary-attacks').getByRole('button', { name: 'Lancer les dégâts de Épée longue' })).toContainText('1d8');
});

test('rolls initiative using Dexterity or the manual modifier on the sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });

  const roll = page.getByRole('button', { name: 'Lancer Initiative ou choisir un mode', exact: true });
  const result = page.locator('.dice-flash');
  await rollNormally(page, roll);
  await expect(result.locator('.dice-flight[data-sides="20"] canvas')).toBeVisible();
  await expect(result.locator('.dice-flash-total')).toHaveText('13');
  await expect(result.getByRole('status')).toHaveText('Initiative : 13');
  await expect(field(page, 'initiative')).toHaveValue('');
  await expect(result).toHaveCount(0);

  await field(page, 'initiative').fill('-3');
  await rollNormally(page, roll);
  await expect(result.getByRole('status')).toHaveText('Initiative : 8');
});

test('persists combat summary visibility and shows coin balances and appearance text', async ({ page }) => {
  await openApp(page);
  await field(page, 'po').fill('17');
  await page.getByRole('button', { name: "Ouvrir l'apparence du personnage" }).click();
  const description = 'Cape verte\nCicatrice au menton';
  await page.getByRole('dialog', { name: 'Apparence' }).getByRole('textbox').fill(description);
  await page.getByRole('button', { name: 'Fermer l’apparence' }).click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('main')).not.toHaveAttribute('data-toolbar-hidden', 'true');

  await clickToolbarAction(page, 'Résumé');
  const summary = page.locator('.combat-summary');
  const stats = summary.locator('.summary-stat-strip');
  const coins = summary.getByRole('heading', { name: 'Pièces', exact: true });
  const appearance = summary.getByRole('heading', { name: 'Apparence', exact: true });
  await expect(stats).toBeVisible();
  await expect(coins).toHaveCount(0);
  await expect(appearance).toHaveCount(0);

  await clickToolbarAction(page, 'Paramètres');
  const dialog = page.getByRole('dialog', { name: 'Paramètres de la fiche' });
  const layout = dialog.getByRole('region', { name: 'Disposition du résumé de combat' });
  await expect(summary.locator('.summary-card h3')).toHaveText(['Attaques', 'Capacités de classe', 'Sorts en combat', 'Niveau 2', 'Niveau 3', 'Tests et sauvegardes', 'Compétences']);
  for (const name of ['Statistiques de combat', 'Attaques', 'Capacités de classe', 'Objets', 'Incantation', 'Emplacements de sorts', 'Sorts en combat', 'Tests et sauvegardes', 'Compétences']) {
    await layout.getByRole('checkbox', { name, exact: true }).uncheck();
  }
  await layout.getByRole('checkbox', { name: 'Pièces', exact: true }).check();
  await layout.getByRole('checkbox', { name: 'Apparence', exact: true }).check();
  await dialog.getByRole('button', { name: 'Terminé' }).click();

  await page.reload();
  await expect(summary).toBeVisible();
  await expect(summary.locator('.summary-card h3')).toHaveText(['Pièces', 'Apparence']);
  await expect(stats).toHaveCount(0);
  await expect(summary.locator('.summary-coin-card').getByText('17', { exact: true })).toBeVisible();
  const appearanceText = summary.locator('.summary-appearance p');
  await expect(appearanceText).toBeVisible();
  expect(await appearanceText.textContent()).toBe(description);

  await clickToolbarAction(page, 'Paramètres');
  await layout.getByRole('checkbox', { name: 'Attaques', exact: true }).check();
  await layout.getByRole('checkbox', { name: 'Pièces', exact: true }).uncheck();
  await dialog.getByRole('button', { name: 'Terminé' }).click();
  await expect(summary.locator('.summary-card h3')).toHaveText(['Attaques', 'Apparence']);
});

test('changes weapon stats and updates attack and damage totals', async ({ page }) => {
  await openApp(page);

  await page.locator('#section-armes select.characteristic-select').selectOption('force');
  await page.locator('#section-armes').getByRole('checkbox', { name: 'Maîtrisé' }).check();
  await field(page, 'arme1_bonus').fill('1');
  await field(page, 'arme1_bonus_degats').fill('2');
  await field(page, 'arme1_degats_de').fill('1d10');
  await field(page, 'arme1_type_degats').fill('tranchant');

  const weapon = page.locator('#section-armes .weapon-total');
  await expect(weapon.filter({ hasText: 'Total attaque' })).toContainText('+7');
  await expect(weapon.filter({ hasText: 'Total dégâts' })).toContainText('1d10+5');
});

test('keeps weapon dice and type independent when editing a legacy weapon', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    localStorage.removeItem('perso_characters');
    localStorage.setItem('perso_sheet', JSON.stringify({
      nom_personnage: 'Kaela',
      arme1_nom: 'Hache',
      arme1_degats: '1d12 tranchant',
    }));
  });
  await page.reload();

  const dice = field(page, 'arme1_degats_de');
  const type = field(page, 'arme1_type_degats');
  await expect(dice).toHaveValue('1d12');
  await expect(type).toHaveValue('tranchant');
  await dice.evaluate((input) => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
  await dice.pressSequentially(' + 4d4');
  await expect(dice).toHaveValue('1d12 + 4d4');
  await expect(type).toHaveValue('tranchant');

  await type.fill('');
  await type.pressSequentially('feu d6');
  await expect(type).toHaveValue('feu d6');
  await expect(dice).toHaveValue('1d12 + 4d4');
  const weapon = page.locator('.weapon-content').filter({ has: dice });
  await expect(weapon.locator('.weapon-damage-total strong')).toHaveText('1d12+4d4');
  await expect.poll(() => readActiveCharacter(page).then((data) => data.arme1_type_degats)).toBe('feu d6');

  await page.reload();
  await expect(dice).toHaveValue('1d12 + 4d4');
  await expect(type).toHaveValue('feu d6');
});

test('filters spells by name, level and flags', async ({ page }) => {
  await openApp(page);

  await page.locator('#section-sorts .spell-flags').getByRole('checkbox', { name: 'Rituel' }).check();
  await page.getByRole('button', { name: 'Ajouter un sort' }).click();
  await field(page, 'sort2_nom').fill('Trait de feu');
  await field(page, 'sort2_niveau').fill('0');

  const filters = page.getByRole('group', { name: 'Filtres de sorts' });
  await filters.getByLabel('Rechercher').fill('trait');
  await expect(field(page, 'sort2_nom')).toBeVisible();
  await expect(field(page, 'sort1_nom')).toHaveCount(0);

  await filters.getByLabel('Rechercher').fill('');
  await filters.getByLabel('Niveau').selectOption('cantrip');
  await expect(field(page, 'sort2_nom')).toBeVisible();
  await expect(field(page, 'sort1_nom')).toHaveCount(0);

  await filters.getByLabel('Niveau').selectOption('all');
  await filters.getByRole('checkbox', { name: 'Rituel' }).check();
  await expect(field(page, 'sort1_nom')).toBeVisible();
  await expect(field(page, 'sort2_nom')).toHaveCount(0);
});

test('saves and rolls spell expressions independently on the sheet and in combat', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);

  const rolls = page.locator('#section-sorts').getByRole('group', { name: 'Jets de dés' });
  const first = rolls.getByRole('textbox', { name: 'Expression du jet 1' });
  const second = rolls.getByRole('textbox', { name: 'Expression du jet 2' });
  const secondName = rolls.getByRole('textbox', { name: 'Nom du jet 2' });
  const addRoll = rolls.getByRole('button', { name: 'Ajouter un jet' });
  const removeFirst = rolls.getByRole('button', { name: 'Supprimer le jet 1' });
  await expect(first).toHaveCount(0);
  await addRoll.click();
  await first.fill('2d6+3');
  const firstButton = rolls.getByRole('button', { name: 'Lancer Bouclier · 2d6+3' });
  const [buttonLeft, inputLeft] = await Promise.all([
    firstButton.evaluate((element) => element.getBoundingClientRect().left),
    first.evaluate((element) => element.getBoundingClientRect().left),
  ]);
  expect(buttonLeft).toBeLessThan(inputLeft);
  await addRoll.click();
  await second.fill('21d6');
  await expect(second).toHaveAttribute('aria-invalid', 'true');
  await expect(rolls.getByRole('button', { name: 'Lancer Bouclier · 21d6' })).toBeDisabled();
  await second.fill('1d8');
  await secondName.fill('Protection renforcée');
  const [formulaBounds, nameBounds] = await Promise.all([second.boundingBox(), secondName.boundingBox()]);
  expect(formulaBounds.x + formulaBounds.width).toBeLessThan(nameBounds.x);
  expect(nameBounds.x + nameBounds.width).toBeLessThanOrEqual(page.viewportSize().width);

  await page.reload();
  await expect(first).toHaveValue('2d6+3');
  await expect(second).toHaveValue('1d8');
  await expect(secondName).toHaveValue('Protection renforcée');
  await page.evaluate(() => { Math.random = () => 0.5; });
  const weaponDieColor = await page.locator('.weapon-total .die-icon').first()
    .evaluate((icon) => getComputedStyle(icon).color);
  const firstRoll = rolls.getByRole('button', { name: 'Lancer Bouclier · 2d6+3' });
  await expect(firstRoll.locator('.die-icon')).toHaveCSS('color', weaponDieColor);
  await firstRoll.click();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Bouclier · 2d6+3 : 11');

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');
  const summary = page.locator('.combat-summary');
  const combatRoll = summary.getByRole('button', { name: 'Lancer Bouclier · Protection renforcée · 1d8' });
  await expect(summary.getByRole('button', { name: 'Lancer Bouclier · 2d6+3' })).toBeVisible();
  await expect(combatRoll.getByText('Protection renforcée', { exact: true })).toBeVisible();
  await expect(combatRoll.getByText('1d8', { exact: true })).toBeVisible();
  await combatRoll.click();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Bouclier · Protection renforcée · 1d8 : 5');

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Fiche');
  await removeFirst.click();
  await expect(first).toHaveValue('1d8');
  await expect(rolls.getByRole('textbox', { name: 'Nom du jet 1' })).toHaveValue('Protection renforcée');
  await expect(second).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');
  await expect(summary.getByRole('button', { name: 'Lancer Bouclier · 2d6+3' })).toHaveCount(0);
  await combatRoll.click();
  await expect(page.locator('.dice-flash').getByRole('status')).toHaveText('Bouclier · Protection renforcée · 1d8 : 5');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Fiche');
  await removeFirst.click();
  await expect(rolls.getByRole('textbox')).toHaveCount(0);
  await page.reload();
  await expect(rolls.getByRole('textbox')).toHaveCount(0);
  await addRoll.click();
  await expect(first).toBeVisible();
});

test('rolls custom weapon dice on the sheet and in combat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);

  await field(page, 'capacite1').fill('Souffle ardent');
  await field(page, 'arme1_nom').fill('Arc runique');
  const featureRolls = page.locator('#section-capacites').getByRole('group', { name: 'Jets de dés' });
  const weaponRolls = page.locator('#section-armes').getByRole('group', { name: 'Jets de dés' });
  for (const [rolls, expression] of [[featureRolls, '1d6+2'], [weaponRolls, '1d4+1']]) {
    await rolls.getByRole('button', { name: 'Ajouter un jet' }).click();
    const input = rolls.getByRole('textbox', { name: 'Expression du jet 1' });
    await input.fill(expression);
    const button = rolls.getByRole('button', { name: new RegExp(expression.replace('+', '\\+')) });
    const positions = await Promise.all([
      button.evaluate((element) => element.getBoundingClientRect().left),
      input.evaluate((element) => element.getBoundingClientRect().left),
    ]);
    expect(positions[0]).toBeLessThan(positions[1]);
  }
  await weaponRolls.getByRole('textbox', { name: 'Nom du jet 1' }).fill('Étincelle');

  await page.reload();
  await expect(featureRolls.getByRole('textbox', { name: 'Expression du jet 1' })).toHaveValue('1d6+2');
  await expect(weaponRolls.getByRole('textbox', { name: 'Expression du jet 1' })).toHaveValue('1d4+1');
  await page.evaluate(() => { Math.random = () => 0.5; });
  const status = page.locator('.dice-flash').getByRole('status');
  await weaponRolls.getByRole('button', { name: 'Lancer Arc runique · Étincelle · 1d4+1', exact: true }).click();
  await expect(status).toHaveText('Arc runique · Étincelle · 1d4+1 : 4');
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');

  const summary = page.locator('.combat-summary');
  await summary.getByRole('button', { name: 'Lancer Souffle ardent · 1d6+2' }).click();
  await expect(status).toHaveText('Souffle ardent · 1d6+2 : 6');
  await page.keyboard.press('Enter');
  await expect(summary.locator('.summary-attacks .die-icon')).toHaveCount(0);

  await summary.getByRole('button', { name: /Détails.*Arc runique/ }).click();
  const weaponDialog = page.getByRole('dialog', { name: 'Arc runique' });
  await expect(weaponDialog.getByRole('button', { name: 'Lancer Arc runique · Étincelle · 1d4+1' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(weaponDialog).toBeHidden();

  const namedRoll = summary.getByRole('button', { name: 'Lancer Arc runique · Étincelle · 1d4+1' });
  await expect(namedRoll.getByText('Étincelle', { exact: true })).toBeVisible();
  await expect(namedRoll.getByText('1d4+1', { exact: true })).toBeVisible();
  await expect(status).toHaveCount(0);
  await namedRoll.click();
  await expect(status).toHaveText('Arc runique · Étincelle · 1d4+1 : 4');
});

test('rolls saving throws and both weapon actions by clicking their labels in combat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await clickToolbarAction(page, 'Résumé');
  await page.evaluate(() => { Math.random = () => 0.5; });

  const summary = page.locator('.combat-summary');
  const status = page.locator('.dice-flash').getByRole('status');
  await rollNormally(page, summary.getByRole('button', { name: 'Lancer Force · sauvegarde ou choisir un mode' }));
  await expect(status).toHaveText('Force · sauvegarde : 17');
  await rollNormally(page, summary.getByRole('button', { name: 'Lancer Épée longue · attaque ou choisir un mode' }).getByText('Attaque'));
  await expect(status).toHaveText('Épée longue · attaque : 11');
  await rollNormally(page, summary.getByRole('button', { name: 'Lancer les dégâts de Épée longue' }).getByText('Dégâts'));
  await expect(status).toHaveText('Épée longue · dégâts : 5');
});

test('chooses normal or critical weapon damage from the sheet and the combat summary', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript((sheet) => localStorage.setItem('perso_sheet', JSON.stringify(sheet)), {
    ...SHEET_FIXTURE,
    arme1_degats_de: '2d6+d8+2',
    arme1_bonus_degats: '3',
  });
  await openApp(page);
  await page.evaluate(() => { Math.random = () => 0.5; });

  const name = 'Lancer les dégâts de Épée longue';
  const status = page.locator('.dice-flash').getByRole('status');
  const menu = page.getByRole('menu', { name: 'Choisir le mode pour Épée longue · dégâts', exact: true });
  const normal = menu.getByRole('menuitem', { name: 'Normal', exact: true });
  const critical = menu.getByRole('menuitem', { name: 'Critique', exact: true });

  for (const section of ['#section-armes', '.combat-summary']) {
    if (section === '.combat-summary') {
      if (isMobile) await page.setViewportSize({ width: 820, height: 900 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await clickToolbarAction(page, 'Résumé');
    }
    const damage = page.locator(section).getByRole('button', { name, exact: true });
    if (isMobile) {
      await damage.tap();
      await expect(menu.getByRole('menuitem')).toHaveText(['Normal', 'Critique']);
      await expect(status).toHaveCount(0);
      await normal.tap();
    } else {
      await damage.click();
    }
    await expect(status).toHaveText('Épée longue · dégâts : 18');
    await page.keyboard.press('Enter');
    await expect(status).toHaveCount(0);

    if (isMobile) await damage.tap();
    else await damage.click({ button: 'right' });
    await expect(menu.getByRole('menuitem')).toHaveText(['Normal', 'Critique']);
    await expect(status).toHaveCount(0);
    if (isMobile) await critical.tap();
    else await critical.click();
    await expect(status).toHaveText('Épée longue · dégâts critiques : 31');
    await page.keyboard.press('Enter');
    await expect(status).toHaveCount(0);
    await damage.press('ArrowDown');
    await expect(normal).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(damage).toBeFocused();
  }
});

test('spends an available slot of the chosen level without rolling dice', async ({ page }) => {
  await openApp(page);
  await field(page, 'sort1_niveau').fill('2');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await clickToolbarAction(page, 'Résumé');

  const openChoice = page.getByRole('button', { name: /Dépenser un emplacement pour Bouclier/ });
  const choice = page.getByRole('dialog', { name: 'Choisir un emplacement pour Bouclier' });
  await expect(openChoice).toHaveAccessibleName(/5 dispo\./);
  await openChoice.click();
  await expect(choice.getByRole('button', { name: /^Niveau 1/ })).toHaveCount(0);
  await choice.getByRole('button', { name: 'Niveau 3 · 2/2 disponibles' }).click();
  await expect(choice).toBeHidden();
  await expect(openChoice).toHaveAccessibleName(/4 dispo\./);
  await expect(page.locator('.dice-flash')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Emplacement de sort niveau 3, 1', exact: true })).toBeChecked();

  await page.reload();
  await expect(openChoice).toHaveAccessibleName(/4 dispo\./);
  await openChoice.click();
  await choice.getByRole('button', { name: 'Niveau 3 · 1/2 disponibles' }).click();
  await openChoice.click();
  await expect(choice.getByRole('button', { name: 'Niveau 3 · 0/2 disponibles' })).toBeDisabled();
});

test('manages spell slots with pact magic and overrides', async ({ page }) => {
  await openApp(page);

  await page.getByLabel('Nombre d’emplacements de sorts de niveau 1').fill('3');
  await expect(page.locator('.slot-row').first()).toContainText('Dépensés : 1/3');
  await page.getByRole('button', { name: 'Défaut' }).click();
  await expect(page.locator('.slot-row').first()).toContainText('Dépensés : 1/4');

  await page.getByRole('checkbox', { name: 'Utiliser la magie de pacte' }).check();
  await expect(page.locator('#section-emplacements_sorts')).toContainText('Magie de pacte');

  await page.getByRole('button', { name: /Dépenser un emplacement pour Bouclier/ }).click();
  const choice = page.getByRole('dialog', { name: 'Choisir un emplacement pour Bouclier' });
  await expect(choice.getByRole('button', { name: /^Niveau 2/ })).toHaveCount(0);
  await choice.getByRole('button', { name: 'Niveau 3 · 2/2 disponibles' }).click();
  await expect(page.locator('.slot-row').filter({ hasText: 'Niveau 3' }).first()).toContainText('Dépensés : 1/2');

  await page.getByRole('button', { name: /Repos court/ }).click();
  await page.getByRole('button', { name: 'Confirmer le repos' }).click();
  await expect(page.locator('.slot-row').filter({ hasText: 'Niveau 3' }).first()).toContainText('Dépensés : 0/2');
});
