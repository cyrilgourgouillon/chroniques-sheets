import { mix, PixelGrid, rgb } from '@chroniques/common/pixels';
import { METAL_RINGS } from './frame';
import {
  AT_REST, drawCharacter, lightOn, placeOf, type Look,
} from './portrait';

/** The metal of the frame, a side in the fight, or nothing for who adds a ring of their own. */
export const RINGS = ['metal', 'ally', 'neutral', 'foe', 'none'] as const;
export type Ring = (typeof RINGS)[number];

const SIDES = {
  ally: { dark: '#123c2a', metal: '#2f9e68', shine: '#a4f0c4' },
  neutral: { dark: '#4d3608', metal: '#d8a521', shine: '#ffeaa0' },
  foe: { dark: '#4a1016', metal: '#cf3340', shine: '#ffb0a8' },
} as const;

export const TOKEN_SIZE = 32;
const MIDDLE = (TOKEN_SIZE - 1) / 2;
/** Above it, a hat or horns pass in front of the ring. */
const BRIM = 11;
export const HIGHEST_NUMBER = 99;

/** From 0 to 9. */
const DIGITS = [
  ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  ['.x.', 'xx.', '.x.', '.x.', 'xxx'],
  ['xxx', '..x', 'xxx', 'x..', 'xxx'],
  ['xxx', '..x', '.xx', '..x', 'xxx'],
  ['x.x', 'x.x', 'xxx', '..x', '..x'],
  ['xxx', 'x..', 'xxx', '..x', 'xxx'],
  ['xxx', 'x..', 'xxx', 'x.x', 'xxx'],
  ['xxx', '..x', '..x', '.x.', '.x.'],
  ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'],
  ['xxx', 'x.x', 'xxx', '..x', 'xxx'],
];

/** At the foot of the token, to tell a guard from the next one. */
function drawNumber(token: PixelGrid, number: number) {
  const digits = [...String(number)].map((digit) => DIGITS[Number(digit)]);
  const width = digits.length * 4 + 3;
  const [left, top] = [TOKEN_SIZE - width, TOKEN_SIZE - 9];
  token.fill(left, top, width, 9, (x, y) => {
    const isCorner = (x === left || x === TOKEN_SIZE - 1) && (y === top || y === TOKEN_SIZE - 1);
    if (isCorner) return null;
    return x === left || x === TOKEN_SIZE - 1 || y === top || y === TOKEN_SIZE - 1 ? '#fff3d6' : '#241320';
  });
  digits.forEach((rows, place) => rows.forEach((row, y) => [...row].forEach((mark, x) => { if (mark === 'x') token.set(left + 2 + place * 4 + x, top + 2 + y, '#ffffff'); })));
}

export interface TokenOptions {
  ring?: Ring;
  /** None at 0. */
  number?: number;
}

/** The head in a round frame, with nothing around it, for a battle map. */
export function drawToken(look: Look, { ring = 'metal', number = 0 }: TokenOptions = {}): PixelGrid {
  const cut = (picture: PixelGrid) => picture.crop(8, 0, TOKEN_SIZE, TOKEN_SIZE);
  const place = cut(placeOf(look));
  const character = cut(drawCharacter(look, { pose: AT_REST, isArmed: false, light: lightOn(look) }));
  const paint = ring === 'none' ? null : { ...SIDES, metal: METAL_RINGS[look.metal] }[ring];
  const token = new PixelGrid(TOKEN_SIZE, TOKEN_SIZE);
  token.fill(0, 0, TOKEN_SIZE, TOKEN_SIZE, (x, y) => {
    const far = Math.hypot(x - MIDDLE, y - MIDDLE);
    const person = character.at(x, y);
    if (y < BRIM && far > 14 && person) return person;
    if (far > 16) return null;
    if (!paint) return person ?? place.at(x, y);
    if (far > 15) return paint.dark;
    if (far > 14) return y < 12 ? paint.shine : paint.metal;
    const inside = person ?? place.at(x, y);
    return far > 13 && !person && inside ? mix(inside, rgb(paint.dark), 0.7) : inside;
  });
  if (number > 0) drawNumber(token, Math.min(HIGHEST_NUMBER, Math.trunc(number)));
  return token;
}
