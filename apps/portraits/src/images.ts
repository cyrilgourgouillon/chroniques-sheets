import type { PixelGrid } from '@chroniques/common/pixels';
import {
  appearanceOf, drawPortrait, drawToken, inState,
} from '@chroniques/portrait';
import { calledBy, type Somebody } from './people';
import { zipped } from './zip';

export type ImageKind = 'portrait' | 'token';
/** Each pixel of the drawing becomes a square of that many pixels: sharp at any size, and large enough for a screen. */
export const SCALE = 16;

const drawn = ({ fields, token }: Somebody, kind: ImageKind): PixelGrid => {
  const look = inState(appearanceOf(fields), token.state);
  return kind === 'token' ? drawToken(look, token) : drawPortrait(look);
};

/** A PNG. What is empty in the drawing stays transparent. */
export function imageOf(one: Somebody, kind: ImageKind): Promise<Blob> {
  const { width, height, pixels } = drawn(one, kind);
  const small = Object.assign(document.createElement('canvas'), { width, height });
  const large = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * SCALE });
  const [from, to] = [small.getContext('2d'), large.getContext('2d')];
  if (!from || !to) return Promise.reject(new Error('no canvas'));
  const image = from.createImageData(width, height);
  pixels.forEach((pixel, index) => { if (pixel) image.data.set([...pixel, 255], index * 4); });
  from.putImageData(image, 0, 0);
  to.imageSmoothingEnabled = false;
  to.drawImage(small, 0, 0, large.width, large.height);
  return new Promise((resolve, reject) => { large.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/png'); });
}

/** A name that every system accepts. */
export const fileNameOf = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')
  .toLowerCase() || 'portrait';

/** One name for each file: two people may well have the same. */
export function namesFor(people: readonly Somebody[], kind: ImageKind, suffix: string) {
  const used = new Set<string>();
  return people.map((one) => {
    const base = [fileNameOf(calledBy(one)), one.token.number || '', kind === 'token' ? suffix : ''].filter(Boolean).join('-');
    let name = base;
    for (let copy = 2; used.has(name); copy += 1) name = `${base}-${copy}`;
    used.add(name);
    return `${name}.png`;
  });
}

export async function zipOf(people: readonly Somebody[], kinds: readonly ImageKind[], suffix: string): Promise<Blob> {
  const files = await Promise.all(kinds.flatMap((kind) => {
    const names = namesFor(people, kind, suffix);
    return people.map(async (one, index) => ({ path: names[index], bytes: new Uint8Array(await (await imageOf(one, kind)).arrayBuffer()) }));
  }));
  return new Blob([zipped(files)], { type: 'application/zip' });
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  // Some browsers read it after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
