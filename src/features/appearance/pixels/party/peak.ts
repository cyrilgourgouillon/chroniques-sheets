import { isWoven } from '@/shared/utils/weave';
import { mix, rgb } from '../color';
import { PixelGrid } from '../PixelGrid';
import { drawRows } from '../rows';
import { shine } from './light';
import { PARTY, WAIST, type Place } from './place';

type Point = readonly [x: number, y: number];

const isInside = (x: number, y: number, shape: readonly Point[]) => shape.reduce((inside, [toX, toY], index) => {
  const [fromX, fromY] = shape[(index + shape.length - 1) % shape.length];
  const crosses = (fromY > y) !== (toY > y) && x < ((toX - fromX) * (y - fromY)) / (toY - fromY) + fromX;
  return crosses ? !inside : inside;
}, false);

function awayFrom(x: number, y: number, [fromX, fromY]: Point, [toX, toY]: Point) {
  const [across, down] = [toX - fromX, toY - fromY];
  const share = Math.max(0, Math.min(1, ((x - fromX) * across + (y - fromY) * down) / (across * across + down * down || 1)));
  return Math.hypot(x - fromX - across * share, y - fromY - down * share);
}

const SCALES = {
  ink: '#0f1f2c', dark: '#1c4350', plain: '#2b6a70', light: '#4c9a8c', bright: '#8fd0ac', horn: '#e9d9b4', hornDark: '#a98d68', skin: '#7d2f4c', skinLit: '#a8455a', skinDark: '#562038',
};
const CENTER = 99.5;

/** Mountains one behind the other, under a sky that has seen better days. */
function backdrop() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.rect(0, 60, PARTY.width, PARTY.height - 60, '#342443');
  picture.fade(0, 62, ['#2a1a44', '#5a2752', '#a83e55', '#ea7a4c', '#ffc873']);
  for (const [x, y, width] of [[4, 12, 30], [150, 8, 36], [26, 21, 18], [168, 24, 26], [60, 6, 22]]) {
    picture.rect(x, y, width, 1, '#e88a5e');
    picture.rect(x + 3, y + 1, width - 7, 1, '#7a3355');
  }
  const ridge = (base: number, peaks: readonly (readonly [x: number, height: number])[], rock: string, shade: string, white: number) => {
    for (let x = 0; x < PARTY.width; x += 1) {
      const height = Math.max(...peaks.map(([at, tall]) => tall - Math.abs(x - at) * 0.92 + Math.sin(x * 0.9) * 0.8));
      const side = peaks.reduce((best, peak) => (peak[1] - Math.abs(x - peak[0]) > best[1] - Math.abs(x - best[0]) ? peak : best))[0];
      picture.fill(x, Math.round(base - height), 1, 80, (column, y) => {
        const down = y - base + height;
        if (down < white + (column % 3) * 1.5) return x < side ? '#f7ecf2' : '#c3b4d2';
        return x < side ? rock : shade;
      });
    }
  };
  ridge(62, [[16, 36], [52, 26], [146, 28], [186, 40]], '#6d4a6d', '#4f3458', 9);
  ridge(74, [[-4, 34], [34, 22], [70, 20], [128, 21], [164, 23], [204, 36]], '#4a3354', '#342443', 5);
  return picture;
}

/** One wing, on the right. The other is its reflection. */
const WRIST: Point = [140, 5];
const FINGERS: readonly Point[] = [[197, 13], [187, 39], [163, 54]];
const SHOULDER: Point = [113, 45];
const wingAt = (lift: number) => {
  const move = ([x, y]: Point, share: number): Point => [x, y + lift * share];
  const wrist = move(WRIST, 0.5);
  const fingers = FINGERS.map((finger, index) => move(finger, 1 - index * 0.25));
  // The skin hangs between the fingers.
  const hem = [SHOULDER, wrist, fingers[0], [181, 25 + lift * 0.8], fingers[1], [167, 41 + lift * 0.6], fingers[2], [138, 47], SHOULDER] as const;
  return { wrist, fingers, hem };
};

function drawWings(picture: PixelGrid, lift: number) {
  const { wrist, fingers, hem } = wingAt(lift);
  const bones: readonly (readonly [Point, Point, number])[] = [[SHOULDER, wrist, 2.6], ...fingers.map((finger): [Point, Point, number] => [wrist, finger, 1.5])];
  const half = new PixelGrid(100, 62);
  half.fill(0, 0, 100, 62, (column, y) => {
    const x = column + 100;
    const bone = bones.find(([from, to, width]) => awayFrom(x, y, from, to) < width);
    if (bone) return awayFrom(x, y, bone[0], bone[1]) > bone[2] - 1 ? SCALES.ink : SCALES.light;
    if (!isInside(x, y, hem)) return null;
    if (!isInside(x, y + 1.4, hem) || !isInside(x + 1, y, hem)) return SCALES.ink;
    // The setting sun shows through it.
    const fold = Math.sin(Math.atan2(y - wrist[1], x - wrist[0]) * 15);
    if (fold > 0.55) return SCALES.skinLit;
    return fold < -0.6 || isWoven(x, y, 0.2) ? SCALES.skinDark : SCALES.skin;
  });
  picture.stamp(half, 100, 0);
  picture.stamp(half.mirrored(), 0, 0);
  // The claw at the bend of each wing.
  for (const x of [wrist[0], 199 - wrist[0]]) picture.fill(Math.round(x) - 1, Math.round(wrist[1]) - 5, 3, 5, (column, y) => (column === Math.round(x) || y > wrist[1] - 3 ? SCALES.horn : null));
}

/** How far the horns are from their middle line. */
const HORN: readonly Point[] = [[9, 11], [15, 7], [20, 0], [19, -8]];
const hornAt = (across: number, y: number) => HORN.slice(1).reduce((best, to, index) => {
  const away = awayFrom(across, y, HORN[index], to) - (3.4 - index * 0.8);
  return away < best ? away : best;
}, Infinity);

/** Seen from the front, a little from below. `open` is how far the jaw drops. */
function drawHead(picture: PixelGrid, top: number, { open, isBlinking }: { open: number; isBlinking: boolean }) {
  // The neck comes from behind everybody.
  picture.fill(82, top + 24, 36, picture.height - top - 24, (x, y) => {
    const across = Math.abs(x - CENTER);
    const reach = 11 + (y - top - 24) * 0.22;
    if (across > reach) return null;
    if (across > reach - 1.2) return SCALES.ink;
    if (across < 6) return (y - top) % 5 === 0 ? SCALES.dark : '#d9b97c';
    return isWoven(x, y, 0.3) ? SCALES.dark : SCALES.plain;
  });
  picture.fill(74, top - 9, 52, 50, (x, y) => {
    const across = Math.abs(x - CENTER);
    const down = y - top;
    const horn = hornAt(across, down);
    /** Half the width of the head at each row: the brow, the cheeks, then the muzzle. */
    let reach = -1;
    if (down >= 4 && down < 10) reach = 7 + (down - 4) * 1.1;
    else if (down >= 10 && down < 18) reach = 13.6 - Math.max(0, down - 14) * 0.5;
    else if (down >= 18 && down < 31) reach = 11.6 - (down - 18) * 0.28;
    if (across <= reach) {
      if (across > reach - 1.2 || down === 4) return SCALES.ink;
      // Angry eyes, under a heavy brow.
      const brow = 12.5 + (9 - across) * 0.42;
      if (across > 3.4 && across < 10.6 && down >= brow - 1.4 && down < brow) return SCALES.ink;
      if (across > 3.6 && across < 10.2 && down >= brow && down < 18.4) {
        if (isBlinking) return down > 17 ? SCALES.ink : SCALES.plain;
        if (Math.abs(across - 6.6) < 0.8) return SCALES.ink;
        return down < brow + 1.2 ? '#fff3a0' : '#ffb52e';
      }
      if (down > 24 && down < 28 && across > 2.4 && across < 5.2) return SCALES.ink;
      if (down >= 29.5) return SCALES.ink;
      if (across < 2.4 && down < 24) return down % 4 === 3 ? SCALES.plain : SCALES.bright;
      if (across < 5 && down > 21) return SCALES.light;
      if (down < 10) return isWoven(x, y, 0.35) ? SCALES.light : SCALES.plain;
      return across > reach - 4 || isWoven(x, y, 0.18) ? SCALES.dark : SCALES.plain;
    }
    // The jaw, and what glows behind the teeth.
    const jaw = 31 + open;
    if (open > 0 && down >= 31 && down < jaw) {
      if (across > 7.6) return null;
      if (across > 6.4) return SCALES.ink;
      const isTooth = (Math.floor(across) % 3 === 1 && (down < 33 || down > jaw - 2));
      if (isTooth) return '#fff6e0';
      return down - 31 > open / 2 ? '#ffd45e' : '#f2703a';
    }
    if (down >= jaw && down < jaw + 5 && across <= 7.4 - (down - jaw) * 1.1) {
      return across > 6 - (down - jaw) * 1.1 || down > jaw + 3 ? SCALES.ink : SCALES.plain;
    }
    if (open === 0 && down === 31 && Math.floor(across) % 4 === 2 && across < 8) return '#fff6e0';
    if (horn < 0) {
      if (horn > -1) return SCALES.ink;
      return Math.floor(down * 0.9 + across) % 4 === 0 ? SCALES.hornDark : SCALES.horn;
    }
    // The spikes of the cheeks.
    if (down >= 15 && down < 23 && across < 18 - Math.abs(down - 18) * 1.6) return across > 16.5 - Math.abs(down - 18) * 1.6 ? SCALES.ink : SCALES.hornDark;
    return null;
  });
}

const GOBLET = drawRows(['ooooooooo', 'ohyyyyydo', '.ohyyydo.', '..oyydo..', '...oyo...', '...oyo...', '..ohydo..', '..ooooo..'], {
  o: '#4a2a14', h: '#fff3b0', y: '#ffd45e', d: '#d98f1c',
});
const CROWN = drawRows(['.o....o....o.', 'oyo..oyo..oyo', 'oyyooyyyooyyo', 'ohyyyyyyyyydo', 'ohryyybyyyrdo', 'oyyyyyyyyyydo', 'ooooooooooooo'], {
  o: '#4a2a14', h: '#fff3b0', y: '#ffd45e', d: '#d98f1c', r: '#e8505a', b: '#4fb0e0',
});
const GEMS = [[22, 74, '#e8505a', '#ffb0a8'], [63, 80, '#4fb0e0', '#c0ecff'], [90, 74, '#7fd06a', '#dcffc8'], [128, 81, '#c07fe0', '#f0d0ff'], [176, 75, '#e8505a', '#ffb0a8'], [188, 85, '#4fb0e0', '#c0ecff'], [8, 87, '#7fd06a', '#dcffc8'], [106, 87, '#e8505a', '#ffb0a8']] as const;

/** Without any order, but always the same. */
const chance = (seed: number) => {
  const spread = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return spread - Math.floor(spread);
};

/** What they came for. It was not theirs. */
function front() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  const topAt = (x: number) => WAIST + 1 - Math.round(2.4 * Math.sin(x * 0.045 + 0.6) + 1.6 * Math.sin(x * 0.13));
  picture.fill(0, WAIST - 5, PARTY.width, PARTY.height - WAIST + 5, (x, y) => {
    const depth = y - topAt(x);
    if (depth < 0) return null;
    return isWoven(x, y, depth / 30) ? '#a5661c' : '#c98a26';
  });
  // Coins that fell as they pleased, those of the front over the others.
  Array.from({ length: 270 }, (_, index) => ({ x: Math.round(chance(index) * (PARTY.width + 6)) - 4, y: WAIST - 4 + Math.round(chance(index + 0.37) * 33), turn: Math.floor(chance(index + 0.71) * 6) }))
    .filter(({ x, y }) => y >= topAt(Math.max(0, x + 2)) - 1)
    .sort((one, other) => one.y - other.y)
    .forEach(({ x, y, turn }) => {
      const [light, plain] = y > 86 ? ['#ffcf4a', '#dc9a2c'] : ['#ffe58a', '#f2b838'];
      if (turn === 0) {
        // On its edge.
        picture.rect(x + 1, y, 2, 4, plain);
        picture.rect(x + 1, y, 1, 4, light);
        return;
      }
      picture.rect(x + 1, y, 4, 1, light);
      picture.rect(x, y + 1, 6, 1, plain);
      picture.set(x + 1, y + 1, light);
      picture.rect(x + 1, y + 2, 4, 1, '#9a5c18');
    });
  GEMS.forEach(([x, y, color, light]) => {
    picture.fill(x, y, 6, 6, (column, row) => (Math.abs(column - x - 2.5) + Math.abs(row - y - 2.5) < 3.6 ? color : null));
    picture.dots(light, [x + 2, y + 1], [x + 1, y + 2]);
  });
  picture.stamp(GOBLET, 40, WAIST + 3);
  picture.stamp(CROWN, 146, WAIST + 2);
  return picture;
}

/** The same drawings come back with each breath. */
function kept(draw: (picture: PixelGrid, step: number, isBlinking: boolean) => void) {
  const drawn = new Map<string, PixelGrid>();
  return (step: number, isBlinking = false) => {
    const key = `${step} ${isBlinking}`;
    const known = drawn.get(key);
    if (known) return known;
    const picture = new PixelGrid(PARTY.width, WAIST + 4);
    draw(picture, step, isBlinking);
    drawn.set(key, picture);
    return picture;
  };
}
const HEAD_TOP = 10;
const wings = kept(drawWings);
const head = kept((picture, open, isBlinking) => drawHead(picture, HEAD_TOP, { open, isBlinking }));

const ROARS_EVERY = 104;
const ROARS_FOR = 30;

/** They all smile for the picture. Nobody has told them yet. */
export const peak: Place = {
  light: '#ffc06a',
  far: '#4a2448',
  isArmed: true,
  backdrop,
  front,
  behind(picture, tick) {
    const now = tick % ROARS_EVERY;
    const roar = now > ROARS_EVERY - ROARS_FOR ? Math.sin(((now - ROARS_EVERY + ROARS_FOR) / ROARS_FOR) * Math.PI) : 0;
    const breath = Math.sin(tick * 0.09);
    picture.stamp(wings(Math.round(breath * 2 - roar * 3)));
    // It raises its head to roar.
    const top = 1 + Math.round(breath - roar * 5);
    if (roar > 0.2) shine(picture, { x: 100, y: top + 34 }, Math.round(30 + roar * 34), '#ff9a3c', 0.55 * roar);
    picture.stamp(head(Math.round(roar * 7), tick % 61 < 3), 0, top - HEAD_TOP);
    // Two threads of smoke, as long as it holds its breath.
    if (!roar) {
      for (const [x, late] of [[96, 0], [103, 6]] as const) {
        const age = (tick + late) % 26;
        const [across, up] = [x + (x < 100 ? -1 : 1) * Math.round(age * 0.5), top + 27 - Math.round(age * 0.35)];
        picture.fill(across, up, 2, 2, (column, y) => {
          const below = picture.at(column, y);
          return below && age < 18 ? mix(below, rgb('#d8cfe0'), 0.6 - age * 0.03) : null;
        });
      }
    }
  },
  among(picture, tick) {
    const now = tick % ROARS_EVERY;
    if (now > ROARS_EVERY - ROARS_FOR + 4 && now < ROARS_EVERY - 4) shine(picture, { x: 100, y: 40 }, 78, '#ff9a3c', 0.26);
  },
  before(picture, tick) {
    for (const [x, y, start] of [[17, 70, 0], [52, 76, 13], [84, 82, 27], [122, 71, 39], [147, 86, 8], [179, 78, 21]] as const) {
      const now = (tick + start) % 48;
      if (now < 5) {
        const reach = now < 3 ? now : 5 - now;
        for (let step = -reach; step <= reach; step += 1) picture.dots('#fffbe0', [x + step, y], [x, y + step]);
      }
    }
    // Snow, blown off the summits.
    for (let flake = 0; flake < 22; flake += 1) {
      const x = (flake * 61 + tick * (1.3 + (flake % 3) * 0.4)) % (PARTY.width + 10);
      picture.set(Math.round(x) - 5, Math.round(((flake * 37) % 60) + Math.sin(tick * 0.1 + flake) * 2), '#ffeedd');
    }
  },
};
