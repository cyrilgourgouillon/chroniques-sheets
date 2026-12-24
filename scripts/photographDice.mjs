/**
 * Photographs every dice set with the 3D scene of the app, so that the settings only show plain images.
 *
 *   npm run photos
 *   npm run photos -- ruby     only that sheet
 *
 * One sheet per gem that a theme gives to its d20, and one for a d20 that has nothing from the theme: a page only loads
 * its own, named in `themes.css`. To be run again whenever a set changes. It needs the Chromium of Playwright, or the one given by CHROME_EXE.
 */
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const FOLDER = new URL('../src/features/dice/photos/', import.meta.url);

/** Runs in the page. What the d20 is dyed with, for each of the sheets that the styles ask for: the accent of a theme, or `none`. */
function readSheets() {
  const sheets = {};
  for (const { cssRules } of document.styleSheets) {
    for (const { selectorText, style } of cssRules) {
      const sheet = selectorText && /(\w+)\.webp/.exec(style.getPropertyValue('--dice-photos'));
      // The rule that dyes the dice says it. Another one may only ask for the same sheet.
      if (sheet) sheets[sheet[1]] ||= (style.getPropertyValue('--dice-dye') || style.getPropertyValue('--stone')).trim();
    }
  }
  return sheets;
}

/** Runs in the page. The d20 lies between two of its companions, in die radii. */
async function photograph({ base, accent }) {
  const load = (path) => import(/* @vite-ignore */ `${base}src/features/dice/${path}`);
  const [{ createDiceStage }, { createDieFigure }, { createCollection }, { createGlow }, { DICE_SETS }] = await Promise.all([
    'scene/diceStage.ts', 'scene/dieFigure.ts', 'scene/dieMaterials.ts', 'scene/glow.ts', 'model/diceSets.ts',
  ].map(load));
  const [width, height, unit] = [210, 76, 29];
  const display = [
    { sides: 20, value: 20, x: 0, turn: 0.1 },
    { sides: 12, value: 12, x: -2.3, turn: -0.35 },
    { sides: 8, value: 8, x: 2.25, turn: 0.4 },
  ];
  const scale = window.devicePixelRatio;
  const sheet = document.createElement('canvas');
  Object.assign(sheet, { width: width * scale, height: height * scale * DICE_SETS.length });
  const context = sheet.getContext('2d');
  const host = document.createElement('div');
  host.style.cssText = `position: fixed; inset: 0 auto auto 0; width: ${width}px; height: ${height}px`;
  document.body.append(host);

  DICE_SETS.forEach(({ id }, row) => {
    const stage = createDiceStage(host);
    const materials = createCollection(accent, id);
    // Left out of the scene: a soft shadow hardly shows on a dark page, and weighs as much as the dice.
    const shadows = createGlow([0, 0, 0], { core: 0.3 });
    const nowhere = { add: () => {} };
    display.forEach(({ sides, value, x, turn }) => {
      // The light that some dice shed is a part of them.
      const figure = createDieFigure({ sides, value, dropped: false }, materials, shadows.add(materials.coronaOf({ sides }) ? stage.scene : nowhere));
      figure.rest(x, 0);
      figure.perform({ turn });
      stage.scene.add(figure.object);
    });
    stage.show();
    stage.resize(unit);
    stage.render();
    // Read at once: the drawing does not outlive the frame.
    context.drawImage(stage.canvas, 0, row * height * scale, width * scale, height * scale);
    materials.dispose();
    shadows.destroy();
    stage.destroy();
  });
  host.remove();
  return sheet.toDataURL('image/webp', 0.78);
}

const server = await createServer({ server: { port: 0 }, logLevel: 'error' });
await server.listen();
const [url] = server.resolvedUrls.local;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_EXE, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.goto(url);
  const asked = process.argv.slice(2);
  for (const [gem, accent] of Object.entries(await page.evaluate(readSheets))) {
    if (asked.length && !asked.includes(gem)) continue;
    const image = await page.evaluate(photograph, { base: new URL(url).pathname, accent });
    const bytes = Buffer.from(image.split(',')[1], 'base64');
    await writeFile(new URL(`${gem}.webp`, FOLDER), bytes);
    console.log(`${gem}.webp`, accent, `${Math.round(bytes.length / 1024)} kB`);
  }
} finally {
  await browser.close();
  await server.close();
}
