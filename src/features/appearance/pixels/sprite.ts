import { mix, rgb } from './color';
import { INK, type Layer } from './layers';
import { PixelGrid } from './PixelGrid';

export const SPRITE = { width: 48, height: 56 };

/**
 * The pixels inside a contour, which only runs along the grid: `M`, `h`, `v`, `H`, `V` and `Z`.
 * Each vertical side opens or closes the shape for the rest of its row.
 */
export function contourPixels(contour: string, { width, height } = SPRITE) {
  const sides = new Int8Array((width + 1) * height);
  let [x, y, startX, startY] = [0, 0, 0, 0];
  const goDown = (to: number) => {
    for (let row = Math.max(0, Math.min(y, to)); row < Math.min(height, Math.max(y, to)); row += 1) {
      sides[row * (width + 1) + Math.min(width, Math.max(0, x))] += to > y ? 1 : -1;
    }
    y = to;
  };
  for (const [, command, values] of contour.matchAll(/([MHVhvZ])([^MHVhvZ]*)/g)) {
    const [first, second] = values.trim().split(/[ ,]+/).map(Number);
    if (command === 'M') [x, y, startX, startY] = [first, second, first, second];
    else if (command === 'H') x = first;
    else if (command === 'h') x += first;
    else if (command === 'V') goDown(first);
    else if (command === 'v') goDown(y + first);
    else {
      goDown(startY);
      x = startX;
    }
  }
  const inside: number[] = [];
  for (let row = 0; row < height; row += 1) {
    let depth = 0;
    for (let column = 0; column < width; column += 1) {
      depth += sides[row * (width + 1) + column];
      if (depth) inside.push(row * width + column);
    }
  }
  return inside;
}

export interface Sprite {
  picture: PixelGrid;
  /** The pixels of the line, which the light treats apart. */
  ink: boolean[];
}

/** Lays the shapes one on the other. A shade never spills out of what it shades. */
export function drawSprite(layers: readonly Layer[]): Sprite {
  const picture = new PixelGrid(SPRITE.width, SPRITE.height);
  const ink = picture.pixels.map(() => false);
  for (const [fill, contour, opacity] of layers) {
    const paint = rgb(fill);
    for (const index of contourPixels(contour)) {
      const below = picture.pixels[index];
      if (opacity === undefined) {
        picture.pixels[index] = paint;
        ink[index] = fill === INK;
      } else if (below) picture.pixels[index] = mix(below, paint, opacity);
    }
  }
  return { picture, ink };
}
