import { catWalking, satCat, type CatLook } from '@/features/appearance/pixels/cat';
import { rgb } from '@/features/appearance/pixels/color';
import { drawFrame, drawGem } from '@/features/appearance/pixels/frame';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import type { Look } from '@/features/appearance/pixels/portrait';
import { drawRows } from '@/features/appearance/pixels/rows';
import {
  diceSetNamed, gemOfDie, type D20Color, type DiceSetId,
} from '@/features/dice/model';
import { GEMS } from '@/features/dice/model/gems';
import { EMBLEMS, PIXEL_EMBLEM } from '@/features/dice/scene/emblems';
import { depthOf, drawBigDie, LUCKY_DIE } from './bigDie';
import { FOE_PICTURES, HOLES, type HoleName } from './cast';
import {
  DICE_PER_REROLL, metresOf, PLACE, placeAt, type Foe, type Race,
} from './engine';
import { drawRunner } from './runner';
import {
  ARCH, BIOMES, GROUND, TILE, VIEW_HEIGHT,
} from './scenery';

type Sprite = HTMLCanvasElement;
const isHole = (name: string): name is HoleName => name in HOLES;

/** Drawn once, then copied: a picture of the game is no more than thirty copies. */
function spriteOf({ width, height, pixels }: PixelGrid): Sprite {
  const sprite = Object.assign(document.createElement('canvas'), { width, height });
  const context = sprite.getContext('2d');
  const image = context?.createImageData(width, height);
  if (!context || !image) return sprite;
  pixels.forEach((pixel, index) => { if (pixel) image.data.set([...pixel, 255], index * 4); });
  context.putImageData(image, 0, 0);
  return sprite;
}

const DIGITS: Record<string, readonly string[]> = {
  0: ['.xxx.', 'xx.xx', 'xx.xx', 'xx.xx', 'xx.xx', 'xx.xx', '.xxx.'],
  1: ['..xx.', '.xxx.', '..xx.', '..xx.', '..xx.', '..xx.', '.xxxx'],
  2: ['.xxx.', 'xx.xx', '...xx', '..xx.', '.xx..', 'xx...', 'xxxxx'],
  3: ['xxxx.', '...xx', '...xx', '.xxx.', '...xx', '...xx', 'xxxx.'],
  4: ['...xx', '..xxx', '.x.xx', 'xx.xx', 'xxxxx', '...xx', '...xx'],
  5: ['xxxxx', 'xx...', 'xxxx.', '...xx', '...xx', 'xx.xx', '.xxx.'],
  6: ['.xxx.', 'xx...', 'xxxx.', 'xx.xx', 'xx.xx', 'xx.xx', '.xxx.'],
  7: ['xxxxx', '...xx', '...xx', '..xx.', '..xx.', '.xx..', '.xx..'],
  8: ['.xxx.', 'xx.xx', 'xx.xx', '.xxx.', 'xx.xx', 'xx.xx', '.xxx.'],
  9: ['.xxx.', 'xx.xx', 'xx.xx', '.xxxx', '...xx', '...xx', '.xxx.'],
  m: ['.....', '.....', 'xxxx.', 'x.x.x', 'x.x.x', 'x.x.x', 'x.x.x'],
  '+': ['.....', '..x..', '..x..', 'xxxxx', '..x..', '..x..', '.....'],
  '-': ['.....', '.....', '.....', 'xxxxx', '.....', '.....', '.....'],
  '=': ['.....', '.....', 'xxxxx', '.....', 'xxxxx', '.....', '.....'],
};
const DIGIT_WIDTH = 6;
const CROWN = drawRows(['x..x..x', 'xx.x.xx', 'xxxxxxx', 'xxxxxxx', '.......', 'xxxxxxx'], { x: '#ffd451' });

/** Across the big die, from its heart: what a natural 20 does to it. */
const CRACK = drawRows([
  'x...............x....', 'xx.............xx....', '.xx...........xx.....', '..x..........xx......', '..xx.........x.......', '...xxx......xx.......', '.....xx....xx........', '......xx..xx.........', '.......xxxx..........', '........xxxxxx.......', '.......xx....xxxx....', '......xx........xxx..', '.....xx...........xxx', '.....x...............', '....xx...............', '....x................', '...xx................', '...x.................',
], { x: '#1d1328' });

const RADIUS = 30;
/** A turn in so many pictures: enough to roll, few enough to look like an old machine. */
const TURNS = 24;
const SMALL_RADIUS = 19;
const SMALL_TURNS = 8;
const INK = '#1d1328';
const FULL_TURN = Math.PI * 2;

/** The emblem of the set, as squares on the face of a die that has turned. */
function markOf(set: DiceSetId) {
  const size = 48;
  const context = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true });
  if (!context) return () => () => false;
  if (set === 'pixels') PIXEL_EMBLEM.forEach((row, y) => [...row].forEach((mark, x) => { if (mark === 'x') context.fillRect(3 + x * 6, 6 + y * 6, 6, 6); }));
  else {
    const { path, pen } = EMBLEMS[set];
    const strokes = new Path2D(path);
    context.lineWidth = (pen ?? 0) + 2;
    if (pen) context.stroke(strokes);
    else context.fill(strokes, 'evenodd');
  }
  const { data } = context.getImageData(0, 0, size, size);
  const span = 16;
  return (turn: number) => (x: number, y: number) => {
    const [cos, sin] = [Math.cos(-turn), Math.sin(-turn)];
    const [column, row] = [(x * cos - y * sin) * (size / span) + size / 2, (x * sin + y * cos) * (size / span) + size / 2].map(Math.floor);
    return column >= 0 && row >= 0 && column < size && row < size && data[(row * size + column) * 4 + 3] > 110;
  };
}

/** The hue of `#rrggbb`, in degrees. */
function hueOf(hex: string) {
  const [red, green, blue] = rgb(hex);
  const [most, least] = [Math.max(red, green, blue), Math.min(red, green, blue)];
  if (most === least) return 0;
  let sixth = (green - blue) / (most - least);
  if (most === green) sixth = 2 + (blue - red) / (most - least);
  else if (most === blue) sixth = 4 + (red - green) / (most - least);
  return (sixth * 60 + 360) % 360;
}

/** A roll on the screen: the die that spins, then what it says. */
export interface Throw {
  /** Seconds since it left the hand. */
  age: number;
  isLanded: boolean;
  natural: number;
  bonus: number;
  total: number;
  isGood: boolean;
}

interface StageOptions {
  width: number;
  look: Look;
  cat: CatLook | null;
  set: DiceSetId;
  /** The accent of the theme, on which the gems are matched. */
  accent: string;
  /** Whether the die has its colour, or another one. */
  d20: D20Color;
}

/** Everything that is drawn, at the size of its pixels. The page makes them larger. */
export function createStage(canvas: HTMLCanvasElement, {
  width, look, cat, set, accent, d20,
}: StageOptions) {
  Object.assign(canvas, { width, height: VIEW_HEIGHT });
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  const runner = drawRunner(look);
  const sprites = {
    run: runner.run.map(spriteOf), jump: spriteOf(runner.jump), hurt: spriteOf(runner.hurt), flat: spriteOf(runner.flat),
  };
  const foes = Object.fromEntries(Object.entries(FOE_PICTURES).map(([name, pair]) => [name, pair.map(spriteOf)]));
  const places = BIOMES.map(({ sky, far, ground }) => {
    const still = new PixelGrid(width, VIEW_HEIGHT);
    sky(still);
    return { sky: spriteOf(still), far: far.map(spriteOf), ground: spriteOf(ground) };
  });
  const catPictures = cat && { run: [0, 1].map((step) => spriteOf(catWalking(cat, step).mirrored())), sat: spriteOf(satCat(cat, 0)) };
  const lucky = spriteOf(LUCKY_DIE);
  const arch = spriteOf(ARCH);
  const crown = spriteOf(CROWN);
  const crack = spriteOf(CRACK);

  const themeHue = () => hueOf(/^#[\da-f]{6}$/i.test(accent) ? accent : '#974940');
  const gem = d20 === 'theme' ? gemOfDie(set, 20, themeHue()) : gemOfDie(set, 20, d20 === 'set' ? undefined : GEMS[d20].hue);
  // The numerals of a pale set are dark, those of a dark one pale. On a ball they are in a white disc, unless it is all white.
  const ink = d20 !== 'set' && diceSetNamed(set).matter.numerals === 'disc' ? '#fffdf6' : gem.metal[0];
  const mark = markOf(set);
  const turnAt = (picture: number, count: number) => (picture / count) * FULL_TURN;
  const bigDie = Array.from({ length: TURNS }, (_, picture) => ({ sprite: spriteOf(drawBigDie(RADIUS, turnAt(picture, TURNS), gem.ramp, ink, mark(turnAt(picture, TURNS)))), depth: depthOf(RADIUS, turnAt(picture, TURNS)) }));
  // On its corner, like the logo.
  const upright = -FULL_TURN / 4;
  const smallDie = Array.from({ length: SMALL_TURNS }, (_, picture) => spriteOf(drawBigDie(SMALL_RADIUS, upright + turnAt(picture, SMALL_TURNS), gem.ramp, ink)));

  const outline = new PixelGrid(width, VIEW_HEIGHT);
  drawFrame(outline, look.metal);
  drawGem(outline, look.metal);
  const frame = spriteOf(outline);

  const put = (sprite: Sprite, x: number, y: number) => context.drawImage(sprite, Math.round(x), Math.round(y));
  const write = (text: string, x: number, y: number, color: string, zoom = 1) => [...text].forEach((letter, index) => {
    DIGITS[letter]?.forEach((row, down) => [...row].forEach((dot, across) => {
      if (dot !== 'x') return;
      context.fillStyle = color;
      context.fillRect(Math.round(x) + (index * DIGIT_WIDTH + across) * zoom, Math.round(y) + down * zoom, zoom, zoom);
    }));
  });
  /** With its edge, to be read over any sky. */
  const writeShaded = (text: string, x: number, y: number, color: string, zoom = 1) => {
    [[-1, 0], [0, -1], [1, 0], [0, 1], [1, 1]].forEach(([right, down]) => write(text, x + right * zoom, y + down * zoom, INK, zoom));
    write(text, x, y, color, zoom);
  };
  const lengthOf = (text: string) => text.length * DIGIT_WIDTH - 1;

  function drawPlace(index: number, race: Race, beat: number, from: number, to: number) {
    const { sky, far, ground } = places[index];
    context.save();
    context.beginPath();
    context.rect(from, 0, to - from, VIEW_HEIGHT);
    context.clip();
    put(sky, 0, 0);
    const slow = Math.floor(race.distance * 0.35) % TILE;
    const near = Math.floor(race.distance) % TILE;
    for (let x = -slow; x < width; x += TILE) put(far[beat], x, 0);
    for (let x = -near; x < width; x += TILE) put(ground, x, GROUND);
    context.restore();
  }

  function drawHole(name: HoleName, { at, width: wide }: Foe, race: Race, beat: number) {
    const {
      dark, light, isLiquid, rim,
    } = HOLES[name];
    const left = Math.round(at) - Math.floor(race.distance);
    context.fillStyle = INK;
    context.fillRect(left - 1, GROUND, wide + 2, VIEW_HEIGHT - GROUND);
    if (rim) {
      [left - 6, left + wide].forEach((x) => {
        context.fillStyle = INK;
        context.fillRect(x, GROUND - 4, 6, 5);
        context.fillStyle = rim;
        context.fillRect(x + 1, GROUND - 3, 4, 3);
      });
    }
    context.fillStyle = dark;
    context.fillRect(left, GROUND + (isLiquid ? 4 + beat : 1), wide, VIEW_HEIGHT - GROUND);
    context.fillStyle = light;
    if (isLiquid) for (let x = 2 + beat * 3; x < wide - 3; x += 9) context.fillRect(left + x, GROUND + 4 + beat, 5, 1);
    else for (let x = 2; x < wide - 3; x += 6) { context.fillRect(left + x + 1, GROUND + 8, 1, 2); context.fillRect(left + x, GROUND + 10, 3, 4); }
  }

  function drawThrow({
    age, isLanded, natural, bonus, total, isGood,
  }: Throw) {
    context.fillStyle = 'rgba(12, 10, 28, .66)';
    context.fillRect(0, 0, width, VIEW_HEIGHT);
    const [middle, top] = [Math.floor(width / 2), 27];
    const spin = isLanded ? 0 : Math.floor(age * 14) % SMALL_TURNS;
    const bounce = isLanded ? 0 : Math.abs(Math.sin(age * 9)) * 7;
    put(smallDie[spin], middle - SMALL_RADIUS - 1, top - bounce);
    if (!isLanded) return;
    writeShaded(String(natural), middle - lengthOf(String(natural)) / 2, top + SMALL_RADIUS - 3, '#ffffff');
    const sum = `${natural}${bonus < 0 ? '-' : '+'}${Math.abs(bonus)}=${total}`;
    writeShaded(sum, middle - lengthOf(sum) / 2, top + SMALL_RADIUS * 2 + 6, isGood ? '#a6f08a' : '#ff8f86');
  }

  return {
    draw(race: Race, { best, thrown, isOver }: { best: number; thrown: Throw | null; isOver: boolean }) {
      const metres = metresOf(race);
      const beat = Math.floor(race.time * 4) % 2;
      const scroll = Math.floor(race.distance);
      context.clearRect(0, 0, width, VIEW_HEIGHT);

      // The wall that comes, if there is one in sight, stands between two places.
      const border = Math.ceil((scroll + 1) / (PLACE * 10)) * PLACE * 10;
      const wall = border - scroll;
      const here = placeAt(Math.floor(scroll / 10));
      drawPlace(here, race, beat, 0, Math.min(width, Math.max(0, wall)));
      if (wall < width) drawPlace(placeAt(Math.floor(border / 10)), race, beat, Math.max(0, wall), width);
      race.foes.forEach((foe) => { if (isHole(foe.name)) drawHole(foe.name, foe, race, beat); });
      // It has not quite left the view when the next border is already the one to look for.
      [wall, wall - PLACE * 10].forEach((x) => { if (x > -30 && x < width) put(arch, x - 15, 0); });

      race.foes.forEach((foe) => {
        const pair = foes[foe.name];
        if (!pair) return;
        const sprite = pair[Math.floor(race.time * (foe.altitude ? 7 : 4) + foe.id) % 2];
        put(sprite, foe.at - scroll - (sprite.width - foe.width) / 2, GROUND + 1 - sprite.height - foe.altitude + (foe.altitude ? beat : 0));
      });
      race.pickups.forEach(({ at, altitude, isTaken }) => { if (!isTaken) put(lucky, at - scroll - 4, GROUND - altitude - 5 + beat); });

      const isDown = race.phase === 'fallen';
      const since = isDown ? race.time - race.fallenAt : 0;
      // Far behind after a natural 20, over the runner at the end.
      const lead = race.leadUntil - race.time;
      const away = lead > 0 ? Math.min(100, (10 - lead) * 150, lead * 70) : 0;
      const dieAt = race.runnerAt - 72 - away + since * 185;
      const { sprite, depth } = bigDie[Math.floor(((race.distance + since * 185 - away) / RADIUS / FULL_TURN) * TURNS + TURNS * 4) % TURNS];

      const isFlat = since > 0.34;
      const drawCat = () => {
        if (!catPictures) return;
        // It knows better: it takes the die as a mount.
        if (since > 0.12) put(catPictures.sat, dieAt - 7, GROUND - RADIUS - depth - 13);
        else put(catPictures.run[race.cat.height > 0 ? 0 : Math.floor(race.time * 9) % 2], race.runnerAt - 44, GROUND + 1 - 13 - race.cat.height);
      };
      const drawRunnerNow = () => {
        if (isFlat) {
          put(sprites.flat, race.runnerAt - sprites.flat.width / 2, GROUND + 1 - sprites.flat.height);
          return;
        }
        // Seen every other moment, as long as nothing can touch them.
        if (race.phase === 'running' && race.time < race.mercyUntil && Math.floor(race.time * 14) % 2) return;
        const isInAir = race.height > 0;
        const running = sprites.run[Math.floor(race.distance / 13) % 2];
        let picture = isInAir ? sprites.jump : running;
        if (race.phase !== 'running') picture = sprites.hurt;
        put(picture, race.runnerAt - 24, GROUND + 1 - picture.height - race.height);
      };
      if (isFlat) drawRunnerNow();
      put(sprite, dieAt - RADIUS - 1, GROUND - depth - RADIUS - 1);
      if (lead > 0 || (thrown?.isLanded && thrown.natural === 20)) put(crack, dieAt - 10, GROUND - depth - 14);
      drawCat();
      if (!isFlat) drawRunnerNow();

      if (thrown) drawThrow(thrown);
      const now = `${metres}m`;
      if (isOver) writeShaded(now, width / 2 - lengthOf(now), 25, '#ffffff', 2);
      writeShaded(now, width - 9 - lengthOf(now), 8, '#ffffff');
      if (best) {
        const record = String(best);
        const left = width - 9 - lengthOf(now) - 12 - lengthOf(record);
        writeShaded(record, left, 8, '#c9bfe6');
        put(crown, left - 10, 8);
      }
      for (let index = 0; index < DICE_PER_REROLL; index += 1) {
        context.globalAlpha = index < race.dice || race.rerolls ? 1 : 0.28;
        put(lucky, 8 + index * 11, 7);
      }
      context.globalAlpha = 1;
      if (race.rerolls > 1) writeShaded(`+${race.rerolls - 1}`, 43, 8, '#ffd451');

      put(frame, 0, 0);
      // The corners of the frame are cut.
      [[0, 0, 3, 1], [0, 1, 2, 1], [0, 2, 1, 1]].forEach(([x, y, wide, high]) => {
        context.clearRect(x, y, wide, high);
        context.clearRect(width - x - wide, y, wide, high);
        context.clearRect(x, VIEW_HEIGHT - y - high, wide, high);
        context.clearRect(width - x - wide, VIEW_HEIGHT - y - high, wide, high);
      });
    },
  };
}
