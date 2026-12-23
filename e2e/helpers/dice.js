import { expect } from '@playwright/test';

/** Keeps the result mounted until Enter dismisses it, even on a busy machine. */
export const keepResults = (page, holdTime = 3200) => page.evaluate((delayToSkip) => {
  const { setTimeout: schedule } = window;
  window.setTimeout = (callback, delay, ...rest) => (delay === delayToSkip ? 0 : schedule(callback, delay, ...rest));
}, holdTime);

/** The next dice of the page land on these values, as pairs of a value and a number of sides. */
export async function nextRolls(page, rolls) {
  // three.js draws identifiers from Math.random: let the previous throw finish loading, or the dice get ready.
  const scene = page.locator('.dice-flight');
  if (await scene.count()) await expect(scene.locator('canvas')).toBeVisible();
  else await page.waitForFunction(() => performance.getEntriesByName('dice-ready').length > 0);
  await page.evaluate((queue) => {
    const random = Math.random;
    Math.random = () => {
      const roll = queue.shift();
      if (!queue.length) Math.random = random;
      return (roll[0] - 0.5) / roll[1];
    };
  }, rolls);
}
