import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

interface Manifest {
  icons: { src: string; sizes: string; purpose?: string }[];
}

const read = (file: string) => readFileSync(new URL(`../../public/${file}`, import.meta.url));
const pageUrl = new URL('../../index.html', import.meta.url);

/** What the header of a PNG tells: its size, and whether anything in it can be transparent. */
const describePng = (file: string) => {
  const bytes = read(file);
  return { size: `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, hasAlpha: bytes[25] === 6 };
};

test('every icon the phone is told about exists, at the size it is announced', () => {
  const { icons } = JSON.parse(read('manifest.webmanifest').toString()) as Manifest;
  assert.ok(icons.some(({ purpose }) => purpose === 'maskable'));
  icons.forEach(({ src, sizes }) => assert.equal(describePng(src).size, sizes, src));
});

test('the iPhone gets a full square, which it cuts itself', () => {
  const page = readFileSync(pageUrl, 'utf8');
  const [, sizes, file] = /rel="apple-touch-icon" sizes="(\S+)" href="\.\/(\S+)"/.exec(page) ?? [];
  // Whatever is transparent would turn black.
  assert.deepEqual(describePng(file), { size: sizes, hasAlpha: false });
});

test('the favicon is a bundled SVG so its URL changes with the icon', () => {
  const page = readFileSync(pageUrl, 'utf8');
  const [, href] = /rel="icon" type="image\/svg\+xml" href="(\.\/src\/[^"]+\.svg\?no-inline)"/.exec(page) ?? [];
  assert.ok(href);
  assert.match(readFileSync(new URL(href, pageUrl), 'utf8'), /viewBox="0 0 32 32"/);
});
