/**
 * Draws the icons of the web applications from their logo: the tab of the browser, the iPhone, Android and the desktop.
 *
 *   npm run icons
 *
 * To be run again whenever the logo changes. It needs the Chromium of Playwright, or the one given by CHROME_EXE.
 */
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';
import Logo from '@chroniques/dice-react/logo';
import { LOGO_COLORS } from '@chroniques/common';

interface App {
  /** Where its icons go, and the one of the tab. */
  folder: string;
  favicon: string;
  /** What the logo lies on: it tells the applications apart once they are installed. */
  ground: string;
}

const APPS: readonly App[] = [
  { folder: 'apps/sheets/public/', favicon: 'apps/sheets/src/shared/ui/common/favicon.svg', ground: LOGO_COLORS.ground },
  // The velvet of its box.
  { folder: 'apps/dice/public/', favicon: 'apps/dice/public/favicon.svg', ground: '#0f4637' },
];
const pathOf = (path: string) => new URL(`../${path}`, import.meta.url);

/** The continuous corners of an iPhone icon, on a grid of 100. */
const squircle = () => {
  const bend = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 5);
  const points = Array.from({ length: 360 }, (_, degree) => {
    const angle = (degree * Math.PI) / 180;
    return `${(50 + 50 * bend(Math.cos(angle))).toFixed(3)} ${(50 + 50 * bend(Math.sin(angle))).toFixed(3)}`;
  });
  return `M${points.join('L')}Z`;
};

interface Tile {
  file: string;
  size: number;
  /** The height of the logo, out of 100. */
  logo: number;
  /** Where nothing cuts the icon, it comes with its own corners. */
  isCut?: boolean;
}

const TILES: readonly Tile[] = [
  { file: 'icon-192.png', size: 192, logo: 80, isCut: true },
  { file: 'icon-512.png', size: 512, logo: 80, isCut: true },
  // iOS cuts it itself, and would show whatever is transparent in black.
  { file: 'apple-touch-icon.png', size: 180, logo: 80 },
  // Android may cut a circle: everything stays within the 80 % that it keeps.
  { file: 'icon-maskable-512.png', size: 512, logo: 72 },
];

const drawTile = ({ size, logo, isCut }: Tile, ground: string) => renderToStaticMarkup(
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block' }}>
    <path d={isCut ? squircle() : 'M0 0H100V100H0Z'} fill={ground} />
    <Logo x={50 - logo / 2} y={50 - logo / 2} width={logo} height={logo} />
  </svg>,
);

const browser = await chromium.launch({ executablePath: process.env.CHROME_EXE });
try {
  const page = await browser.newPage();
  for (const { folder, favicon, ground } of APPS) {
    await writeFile(pathOf(favicon), `${renderToStaticMarkup(<Logo xmlns="http://www.w3.org/2000/svg" isTiny gradientId="resin" />)}\n`);
    for (const tile of TILES) {
      await page.setViewportSize({ width: tile.size, height: tile.size });
      await page.setContent(`<style>body { margin: 0 }</style>${drawTile(tile, ground)}`);
      await writeFile(pathOf(folder + tile.file), await page.screenshot({ omitBackground: true }));
      console.log(folder + tile.file);
    }
  }
} finally {
  await browser.close();
}
