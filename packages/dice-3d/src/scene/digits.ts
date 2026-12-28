/**
 * Digits drawn stroke by stroke, from 0 to 9, each in a box of 44 by 70. No font to load, and the same on every device.
 */
type Digits = readonly [string, string, string, string, string, string, string, string, string, string];

/** With a felt pen. */
const HANDWRITTEN: Digits = [
  'M24 3C8 2 3 20 4 38C5 58 14 68 24 67C37 66 42 48 40 31C39 14 33 3 22 4',
  'M12 15C18 12 23 7 26 2C25 24 25 46 26 68',
  'M6 16C9 4 24 0 33 7C42 15 36 28 27 38C19 48 10 57 5 66C18 63 30 64 42 66',
  'M7 8C18 1 36 2 36 16C36 28 24 32 16 33C30 32 41 38 40 50C39 66 18 71 5 61',
  'M30 3C22 18 13 32 4 45C16 45 30 44 42 45M31 28C31 42 30 56 31 69',
  'M38 4C28 5 18 5 10 5C9 14 8 22 7 31C20 24 39 28 39 45C39 66 17 71 5 61',
  'M34 4C18 10 6 28 5 46C5 62 16 69 25 67C36 65 41 54 38 45C34 34 14 34 6 48',
  'M5 6C17 7 30 6 41 4C32 24 22 46 17 68',
  'M34 14C32 2 12 0 9 14C8 27 36 36 38 51C39 70 7 72 6 53C6 38 33 28 35 14',
  'M37 22C32 36 8 34 8 19C9 3 35 0 37 19C38 38 34 54 27 68',
];

/** With a compass and a ruler. */
const GEOMETRIC: Digits = [
  'M22 1C9 1 4 16 4 35S9 69 22 69S40 54 40 35S35 1 22 1Z',
  'M11 14L26 1V69',
  'M5 19C5 8 12 1 22 1S39 8 39 19C39 34 5 52 4 69H41',
  'M6 1H38L20 28C32 27 40 35 40 48S32 69 21 69S5 63 4 52',
  'M31 69V1L3 50H42',
  'M37 1H10L7 31C11 27 16 25 22 25C33 25 40 34 40 47S32 69 21 69S5 63 4 53',
  'M33 1C20 14 4 32 4 48C4 60 12 69 22 69S40 60 40 48S32 27 22 27S5 36 4 48',
  'M4 1H40L16 69',
  'M22 1C13 1 7 8 7 17S13 32 22 32S37 26 37 17S31 1 22 1ZM22 32C11 32 4 40 4 51S11 69 22 69S40 62 40 51S33 32 22 32Z',
  'M11 69C24 56 40 38 40 22C40 10 32 1 22 1S4 10 4 22S12 43 22 43S39 34 40 22',
];

/** With a blade: nothing but straight cuts, like runes. */
const CARVED: Digits = [
  'M22 1L40 20V50L22 69L4 50V20Z',
  'M10 17L25 1V69',
  'M5 18L22 1L39 17L5 69H41',
  'M6 1H38L19 30L40 48L21 69L4 56',
  'M30 69V1L3 47H42',
  'M37 1H9L7 33L25 26L40 45L24 69L4 58',
  'M33 1L5 38V54L22 69L40 53L24 33L6 45',
  'M4 1H40L15 69',
  'M22 1L37 16L6 52L22 69L39 52L7 16Z',
  'M11 69L39 32V16L22 1L4 17L20 37L38 25',
];

/** On the screen of a terminal, with the bar that tells a zero from a letter. */
const TERMINAL: Digits = [
  'M11 1H33L40 8V62L33 69H11L4 62V8ZM15 48L29 22',
  'M10 12L23 1V69M8 69H38',
  'M4 13V8L11 1H33L40 8V27L33 34H11L4 41V69H40',
  'M4 1H33L40 8V28L33 35L40 42V62L33 69H4M14 35H33',
  'M4 1V41H40M31 20V69',
  'M40 1H4V31H33L40 38V62L33 69H4',
  'M38 1H11L4 8V62L11 69H33L40 62V38L33 31H4',
  'M4 1H40V15L20 40V69',
  'M11 34L4 27V8L11 1H33L40 8V27L33 34H11L4 41V62L11 69H33L40 62V41L33 34',
  'M6 69H33L40 62V8L33 1H11L4 8V32L11 39H40',
];

interface Hand {
  digits: Digits;
  /** Width of the strokes, in units of the box. */
  weight: number;
  ends: 'round' | 'square' | 'butt';
}

/** Who wrote the numerals of a set. */
export const HANDS = {
  pen: { digits: HANDWRITTEN, weight: 12, ends: 'round' },
  engraver: { digits: GEOMETRIC, weight: 7, ends: 'round' },
  knife: { digits: CARVED, weight: 7, ends: 'round' },
  forge: { digits: CARVED, weight: 12, ends: 'butt' },
  runes: { digits: CARVED, weight: 9, ends: 'butt' },
  terminal: { digits: TERMINAL, weight: 9, ends: 'square' },
} as const satisfies Record<string, Hand>;

export type HandName = keyof typeof HANDS;

/** From one digit to the next. */
export const STEP = 53;
export const BOX = { width: 44, height: 70 };

/** Three squares by five, row after row. */
export const PIXEL_DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111',
];

/** A numeral around the origin, 70 units high, as one path. A 6 and a 9 come with their underline. */
export function writeDigits(name: HandName, text: string, isUnderlined: boolean) {
  const { digits } = HANDS[name];
  const path = new Path2D();
  const left = -(text.length * STEP - (STEP - BOX.width)) / 2;
  const top = -BOX.height / 2 - (isUnderlined ? 6 : 0);
  [...text].forEach((digit, position) => path.addPath(new Path2D(digits[Number(digit)]), new DOMMatrix().translateSelf(left + position * STEP, top)));
  if (isUnderlined) path.addPath(new Path2D('M-18 45H18'));
  return path;
}
