import { expect } from '@playwright/test';

/** Keeps the result mounted until Enter dismisses it, even on a busy machine. */
export const keepResults = (page, ...holdTimes) => page.evaluate((delaysToSkip) => {
  const { setTimeout: schedule } = window;
  window.setTimeout = (callback, delay, ...rest) => (delaysToSkip.includes(delay) ? 0 : schedule(callback, delay, ...rest));
}, holdTimes.length ? holdTimes : [3200, 4600]);

/** Rolls without advantage. A touch screen asks for the mode first. */
export async function rollNormally(button) {
  await button.click();
  const page = button.page();
  if (await page.evaluate(() => window.matchMedia('(pointer: coarse)').matches)) await page.getByRole('menuitem', { name: 'Normal' }).click();
}

/** The next dice of the page land on these values, as pairs of a value and a number of sides. */
export async function nextRolls(page, rolls) {
  // three.js draws identifiers from Math.random: let the previous throw finish loading, or the dice get ready.
  const scene = page.locator('.dice-flight');
  if (await scene.count()) await expect(scene.locator('canvas')).toBeVisible();
  else await page.waitForFunction(() => performance.getEntriesByName('dice-ready').length > 0);
  await page.evaluate((queue) => {
    const random = Math.random;
    Math.random = () => {
      // A roll answers a click or a key. Dice that get ready meanwhile draw numbers of their own.
      if (!window.event) return random();
      const roll = queue.shift();
      if (!queue.length) Math.random = random;
      return (roll[0] - 0.5) / roll[1];
    };
  }, rolls);
}
