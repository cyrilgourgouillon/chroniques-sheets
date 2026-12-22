import { mix, rgb, type Rgb } from './color';

type Paint = Rgb | string;

const color = (paint: Paint) => (typeof paint === 'string' ? rgb(paint) : paint);

const THRESHOLDS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((rank) => (rank + 0.5) / 16);

/** An ordered dither: the share of pixels to paint decides which ones, in a regular weave. */
export const isWoven = (x: number, y: number, share: number) => share > THRESHOLDS[(((y % 4) + 4) % 4) * 4 + (((x % 4) + 4) % 4)];

/** A small picture, painted pixel by pixel. An empty pixel lets what is behind show. */
export class PixelGrid {
  readonly pixels: (Rgb | null)[];

  constructor(readonly width: number, readonly height: number, pixels?: (Rgb | null)[]) {
    this.pixels = pixels ?? Array.from({ length: width * height }, () => null);
  }

  private contains(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  at(x: number, y: number) {
    return this.contains(x, y) ? this.pixels[y * this.width + x] : null;
  }

  set(x: number, y: number, paint: Paint | null) {
    if (this.contains(x, y)) this.pixels[y * this.width + x] = paint === null ? null : color(paint);
  }

  dots(paint: Paint, ...places: readonly (readonly [x: number, y: number])[]) {
    places.forEach(([x, y]) => this.set(x, y, paint));
  }

  rect(left: number, top: number, width: number, height: number, paint: Paint) {
    this.fill(left, top, width, height, () => paint);
  }

  /** Paints a box pixel by pixel. Nothing changes where `choose` has no colour to give. */
  fill(left: number, top: number, width: number, height: number, choose: (x: number, y: number) => Paint | null | undefined) {
    for (let y = top; y < top + height; y += 1) {
      for (let x = left; x < left + width; x += 1) {
        const paint = choose(x, y);
        if (paint) this.set(x, y, paint);
      }
    }
  }

  /** From one colour to the next down the picture, each melting into the other. */
  fade(top: number, bottom: number, paints: readonly string[]) {
    this.fill(0, top, this.width, bottom - top, (x, y) => {
      const position = ((y - top) / (bottom - top)) * (paints.length - 1);
      const from = Math.floor(position);
      return paints[isWoven(x, y, position - from) ? from + 1 : from];
    });
  }

  /** Light around a point, thinner and thinner. */
  glow(centerX: number, centerY: number, radius: number, paint: string, strength = 1) {
    const light = rgb(paint);
    this.fill(centerX - radius, centerY - radius, 2 * radius + 1, 2 * radius + 1, (x, y) => {
      const below = this.at(x, y);
      const share = (1 - Math.hypot(x - centerX, y - centerY) / radius) * strength;
      return below && isWoven(x, y, share) ? mix(below, light, 0.5) : null;
    });
  }

  /** Lays another picture on this one. */
  stamp(picture: PixelGrid, left = 0, top = 0) {
    this.fill(left, top, picture.width, picture.height, (x, y) => picture.at(x - left, y - top));
  }

  map(change: (pixel: Rgb, x: number, y: number) => Rgb) {
    return new PixelGrid(this.width, this.height, this.pixels.map((pixel, index) => pixel && change(pixel, index % this.width, Math.floor(index / this.width))));
  }

  crop(left: number, top: number, width: number, height: number) {
    const part = new PixelGrid(width, height);
    part.fill(0, 0, width, height, (x, y) => this.at(x + left, y + top));
    return part;
  }
}
