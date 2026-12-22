import {
  average, inLab, mix, rgb, type Rgb,
} from './color';
import { PixelGrid } from './PixelGrid';
import type { Sprite } from './sprite';

const OUTER_LINE = rgb('#1d1328');
const INNER_LINE = rgb('#2a1b35');
const RIM_SHARE = 0.62;
/** Hats and horns catch the light from above, not from the side. */
const RIM_TOP = 4;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** More relief: shadows lean toward violet, lights toward yellow, and colours are stronger. */
const tone = (color: Rgb) => inLab(color, ([lightness, a, b]) => {
  const shadow = Math.max(0, 0.62 - lightness);
  const light = Math.max(0, lightness - 0.66);
  return [
    Math.max(0.16, Math.min(0.97, lightness + (lightness - 0.6) * 0.16)),
    a * 1.2 + shadow * 0.05,
    b * 1.2 - shadow * 0.15 + light * 0.05,
  ];
});

/** Between two colours, the line is a darker tone of them. */
const lineBetween = (colors: Rgb[]) => inLab(average(colors), ([lightness, a, b]) => [Math.min(0.36, lightness * 0.5), a * 0.8 + 0.01, b * 0.7 - 0.02]);

/** Lights a drawing: the glow of the place it stands in, `rim`, comes from the right. */
export function lightSprite({ picture, ink }: Sprite, rim: Rgb) {
  const { width, height } = picture;
  const toned = picture.map((color, x, y) => (ink[y * width + x] ? color : tone(color)));
  const isInk = (x: number, y: number) => picture.at(x, y) !== null && ink[y * width + x];
  const around = (x: number, y: number) => SIDES.map(([right, down]) => [x + right, y + down] as const);
  const isRim = (x: number, y: number) => !picture.at(x + 1, y) || (isInk(x + 1, y) && !picture.at(x + 2, y));

  const lit = new PixelGrid(width, height);
  lit.fill(0, 0, width, height, (x, y) => {
    const color = toned.at(x, y);
    const neighbors = around(x, y);
    // What has no line of its own, such as a weapon, gets one: it would melt into the setting.
    if (!color) return neighbors.some(([left, top]) => picture.at(left, top) && !isInk(left, top)) ? OUTER_LINE : null;
    if (!isInk(x, y)) return y >= RIM_TOP && isRim(x, y) ? mix(color, rim, RIM_SHARE) : color;
    if (neighbors.some(([left, top]) => !picture.at(left, top))) return OUTER_LINE;
    const bordered = neighbors.flatMap(([left, top]) => (isInk(left, top) ? [] : [toned.at(left, top) ?? INNER_LINE]));
    return bordered.length ? lineBetween(bordered) : INNER_LINE;
  });
  return lit;
}
