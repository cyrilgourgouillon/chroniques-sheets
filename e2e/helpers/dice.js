/** Leaves only the dice on a transparent page, at once: a transition would keep the page visible for one more frame. */
const DICE_ONLY = `
  *, *::before, *::after { visibility: hidden !important; background: none !important; transition: none !important; }
  .dice-flight canvas { visibility: visible !important; }
`;

/**
 * Runs `analyse` in the page on the pixels of the dice, with one pixel per CSS pixel.
 * The scene is drawn with WebGL, whose canvas cannot be read back: a screenshot can.
 */
export async function inspectDice(page, analyse, argument) {
  const png = await page.screenshot({ omitBackground: true, scale: 'css', style: DICE_ONLY });
  const pixels = await page.evaluateHandle(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, bitmap.width, bitmap.height);
  }, png.toString('base64'));
  try {
    return await pixels.evaluate(analyse, argument);
  } finally {
    await pixels.dispose();
  }
}

/** The square of pixels around each point, as comparable strings. */
export const inspectPatches = (page, points) => inspectDice(page, ({ width, data }, centers) => (
  centers.map(({ x, y }) => {
    const patch = [];
    for (let row = -8; row < 8; row += 1) {
      const start = ((Math.round(y) + row) * width + Math.round(x) - 8) * 4;
      patch.push(data.slice(start, start + 64).join(','));
    }
    return patch.join('\n');
  })
), points);

/**
 * Keeps a result on screen until Enter dismisses it. A busy machine can take longer to
 * photograph the dice than the few seconds they normally stay.
 */
export const keepResults = (page, holdTime = 3200) => page.evaluate((delayToSkip) => {
  const { setTimeout: schedule } = window;
  window.setTimeout = (callback, delay, ...rest) => (delay === delayToSkip ? 0 : schedule(callback, delay, ...rest));
}, holdTime);
