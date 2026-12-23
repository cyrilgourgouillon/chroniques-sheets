import {
  BufferGeometry, Color, Float32BufferAttribute, NearestFilter,
} from 'three';
import { drawRows } from '@/features/appearance/pixels/rows';
import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { paintTexture } from '../textures';

/** Pictures of the same size, side by side in one texture that keeps its squares sharp. */
export function paintPictures(pictures: readonly PixelGrid[]) {
  const [{ width, height }] = pictures;
  const texture = paintTexture(width * pictures.length, (context) => {
    context.translate((-width * pictures.length) / 2, -height / 2);
    pictures.forEach((picture, index) => picture.pixels.forEach((pixel, place) => {
      if (!pixel) return;
      context.fillStyle = `rgb(${pixel.join(' ')})`;
      context.fillRect(index * width + (place % width), Math.floor(place / width), 1, 1);
    }));
  }, height);
  Object.assign(texture, { magFilter: NearestFilter, minFilter: NearestFilter, generateMipmaps: false });
  texture.repeat.x = 1 / pictures.length;
  return texture;
}

export const drawCoin = () => drawRows([
  '...oooo...',
  '..ollyyo..',
  '.olyyyydo.',
  'olyylyyydo',
  'olyylyydyo',
  'olyylyydyo',
  'olyylyyydo',
  '.oyydddyo.',
  '..oyyddo..',
  '...oooo...',
], {
  o: '#6b3a12', l: '#fff3b0', y: '#ffcf3f', d: '#e08a1e',
});

const RAINBOW = ['#ff4d6d', '#ff9a3c', '#ffe14d', '#5fe06a', '#4dc3ff', '#a77bff'];

/** An arch of squares, in the order it is built: from the left foot to the right one. */
export function createRainbow(square: number, radius: number) {
  const reach = Math.ceil(radius / square);
  const squares = Array.from({ length: reach * 2 * reach }, (_, index) => {
    const [x, y] = [(index % (reach * 2)) - reach + 0.5, Math.floor(index / (reach * 2)) + 0.5];
    return { x: x * square, y: y * square, band: Math.floor(reach - Math.hypot(x, y)) };
  }).filter(({ band }) => band >= 0 && band < RAINBOW.length).sort((a, b) => Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x));
  const half = square / 2;
  const corners = [[-half, -half], [half, -half], [half, half], [-half, half]];
  const colors = RAINBOW.map((color) => new Color(color).toArray());
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(squares.flatMap(({ x, y }) => corners.flatMap(([aside, up]) => [x + aside, y + up, 0])), 3));
  geometry.setAttribute('color', new Float32BufferAttribute(squares.flatMap(({ band }) => corners.flatMap(() => colors[band])), 3));
  geometry.setIndex(squares.flatMap((_, index) => [0, 1, 2, 0, 2, 3].map((corner) => index * 4 + corner)));
  return { geometry, squares: squares.length };
}
