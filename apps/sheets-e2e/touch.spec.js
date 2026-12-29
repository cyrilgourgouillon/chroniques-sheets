import {
  expect, finishPanel, openApp, openChapter, openSettings, panel, restingBox, test,
} from './fixtures.js';

/** The beads of a supply all do the same: only their height is that of a finger. */
const NARROW = '.bead';

/** What answers a finger on less than 42 px, give or take one: not what is drawn, what answers. */
const smallTargets = (page) => page.evaluate((narrow) => {
  const TARGETS = 'button, a[href], input, select, textarea, summary';
  const top = [...document.querySelectorAll('dialog[open], .drawer')].at(-1) ?? document.body;
  const ownerOf = (node) => node?.closest(TARGETS) ?? node?.closest('label')?.control;
  // Down to the last line, each can be brought to the middle of the screen.
  document.body.style.paddingBottom = '60vh';
  return [...top.querySelectorAll(TARGETS)].flatMap((node) => {
    if (node.disabled || !node.checkVisibility({ visibilityProperty: true })) return [];
    const box = node.matches('[type=radio], [type=checkbox]') ? node.closest('label') : node;
    box.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const { left, top: above, width, height } = box.getBoundingClientRect();
    const answers = (x, y) => ownerOf(document.elementFromPoint(left + width / 2 + x, above + height / 2 + y)) === node;
    if (!answers(0, 0)) return [];
    const reach = (x, y) => {
      let far = 0;
      while (far < 22 && answers(x * (far + 1), y * (far + 1))) far += 1;
      return far;
    };
    const [wide, tall] = [reach(-1, 0) + reach(1, 0) + 1, reach(0, -1) + reach(0, 1) + 1];
    return tall < 41 || (wide < 41 && !node.matches(narrow)) ? [`${node.className || node.tagName} «${(node.getAttribute('aria-label') ?? node.textContent).trim().slice(0, 30)}» ${wide} × ${tall}`] : [];
  });
}, NARROW);

test('answers a finger on 42 px at least, on a tablet as on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a mouse is precise');
  await openApp(page);
  for (const [width, height, ...chapters] of [[390, 844, 'Tests', 'Combat', 'Magie', 'Sac', 'Histoire'], [820, 1180, '']]) {
    await page.setViewportSize({ width, height });
    for (const chapter of chapters) {
      if (chapter) await openChapter(page, chapter);
      expect.soft(await smallTargets(page), `${width} px ${chapter}`).toEqual([]);
    }
    if (width < 760) await openChapter(page, 'Tests');
    await page.locator('.ability-name').first().click();
    await restingBox(panel(page));
    expect.soft(await smallTargets(page), `${width} px, panel`).toEqual([]);
    await finishPanel(page);
    const settings = await openSettings(page, 'Lancers');
    await restingBox(settings);
    expect.soft(await smallTargets(page), `${width} px, settings`).toEqual([]);
    await settings.getByRole('button', { name: 'Terminé' }).click();
  }
});
