import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import type { Pair } from './pictures';

export const VIEW_HEIGHT = 108;
/** The row the feet run on. */
export const GROUND = 94;
/** Each layer repeats after as many pixels. */
export const TILE = 160;

/** A few flat colours and two layers: no more than an old machine could show. */
export interface Biome {
  /** What never moves, across the widest view. */
  sky: (picture: PixelGrid) => void;
  /** What goes by slowly, in two pictures. */
  far: Pair;
  ground: PixelGrid;
}

const layer = (height: number, paint: (picture: PixelGrid) => void) => {
  const picture = new PixelGrid(TILE, height);
  paint(picture);
  return picture;
};
const inTwo = (paint: (picture: PixelGrid, beat: 0 | 1) => void): Pair => [layer(GROUND, (picture) => paint(picture, 0)), layer(GROUND, (picture) => paint(picture, 1))];

const TORCH = [
  ['..a..', '.aya.', '.ayya', 'ayyya', 'aywya', '.aaa.', '.ooo.', '..b..', '..b..', '..b..', '..b..'],
  ['...a.', '..aa.', 'ayya.', 'ayyya', 'aywya', '.aaa.', '.ooo.', '..b..', '..b..', '..b..', '..b..'],
].map((rows) => drawRows(rows, {
  a: '#f9902e', y: '#ffd45e', w: '#fff6c2', o: '#1d1328', b: '#8a5a3c',
}));

const dungeon: Biome = {
  sky: (picture) => picture.rect(0, 0, picture.width, GROUND, '#39334f'),
  far: inTwo((picture, beat) => {
    // A brick here and there says it all.
    for (const [x, y] of [[6, 14], [22, 14], [14, 22], [60, 40], [76, 40], [68, 48], [100, 12], [92, 20], [130, 62], [146, 62], [138, 70], [10, 72], [26, 72], [104, 78], [48, 84]]) {
      picture.rect(x, y, 14, 6, '#2b263f');
      picture.rect(x + 1, y + 1, 13, 5, '#463f61');
    }
    picture.rect(70, 14, 20, 22, '#231f35');
    picture.rect(72, 16, 16, 18, '#5b6fb8');
    picture.rect(76, 16, 2, 18, '#231f35');
    picture.rect(82, 16, 2, 18, '#231f35');
    picture.rect(79, 19, 3, 4, '#f6f1d4');
    for (const x of [34, 122]) picture.stamp(TORCH[beat], x, 34);
  }),
  ground: layer(VIEW_HEIGHT - GROUND, (picture) => {
    picture.rect(0, 0, TILE, 14, '#6b6390');
    picture.rect(0, 0, TILE, 1, '#a79fcb');
    for (let x = 0; x < TILE; x += 20) picture.rect(x, 1, 1, 6, '#4b4468');
    picture.rect(0, 7, TILE, 1, '#4b4468');
    for (let x = 10; x < TILE; x += 20) picture.rect(x, 8, 1, 6, '#4b4468');
  }),
};

const [PLASTER, BEAM, LIT, SHUT] = ['#e9c79a', '#8a5540', '#ffe07a', '#6d4a52'];
/** A house with its beams, and somebody who goes from one window to the other. */
function drawHouse(picture: PixelGrid, left: number, width: number, height: number, roof: string, isLeftLit: boolean) {
  const top = GROUND - height;
  const peak = Math.round(width * 0.42);
  picture.fill(left - 3, top - peak, width + 6, peak, (x, y) => {
    const share = (y - top + peak + 1) / peak;
    if (Math.abs(x - left - (width - 1) / 2) > (share * (width + 6)) / 2) return null;
    return (x + (y % 4 < 2 ? 0 : 3)) % 6 && y % 2 ? roof : '#8f4038';
  });
  picture.rect(left, top, width, height, PLASTER);
  for (const x of [0, Math.floor(width / 2) - 1, width - 2]) picture.rect(left + x, top, 2, height, BEAM);
  picture.rect(left, top, width, 2, BEAM);
  picture.rect(left, top + 18, width, 2, BEAM);
  [isLeftLit, !isLeftLit].forEach((isLit, side) => {
    const x = left + (side ? Math.ceil(width * 0.75) - 4 : Math.floor(width * 0.25) - 3);
    picture.rect(x - 1, top + 5, 9, 9, BEAM);
    picture.rect(x, top + 6, 7, 7, isLit ? LIT : SHUT);
    picture.rect(x + 3, top + 6, 1, 7, BEAM);
  });
  picture.rect(left + Math.floor(width * 0.25) - 4, GROUND - 14, 9, 14, BEAM);
  picture.rect(left + Math.floor(width * 0.25) - 3, GROUND - 13, 7, 13, '#a9694a');
}

const village: Biome = {
  sky: (picture) => {
    picture.rect(0, 0, picture.width, 40, '#c8607a');
    picture.rect(0, 40, picture.width, 22, '#e07f6c');
    picture.rect(0, 62, picture.width, GROUND - 62, '#f2a86e');
    const left = Math.round(picture.width * 0.4);
    picture.fill(left - 13, 26, 27, 27, (x, y) => (Math.hypot(x - left, y - 40) < 11.4 ? '#ffd98a' : null));
    // Two clouds and their flat bottoms.
    for (const [x, y] of [[20, 22], [picture.width - 66, 34]]) {
      picture.rect(x, y, 30, 3, '#eb9a92');
      picture.rect(x + 6, y - 3, 16, 3, '#eb9a92');
    }
  },
  far: inTwo((picture, beat) => {
    drawHouse(picture, 6, 36, 38, '#b8564a', beat === 0);
    drawHouse(picture, 62, 28, 48, '#a84c46', beat === 1);
    drawHouse(picture, 110, 40, 34, '#b8564a', beat === 0);
    // Supper is on the fire.
    picture.rect(36, 34, 5, 12, '#7d4a44');
    for (const [x, y, size] of beat ? [[37, 28, 4], [40, 21, 5], [44, 12, 6]] : [[36, 30, 3], [38, 24, 5], [42, 16, 5]]) picture.rect(x, y, size, size - 1, '#f3b8a4');
    // The washing, in the wind.
    picture.rect(92, 62, 17, 1, '#6d4a52');
    for (const [x, paint] of [[94, '#f4ece0'], [100, '#7c8fd0'], [105, '#f4ece0']] as const) picture.rect(x + (beat && x === 100 ? 1 : 0), 63, 4, x === 100 ? 8 : 6, paint);
  }),
  ground: layer(VIEW_HEIGHT - GROUND, (picture) => {
    picture.rect(0, 0, TILE, 14, '#8f7c86');
    picture.rect(0, 0, TILE, 1, '#cfc0bf');
    for (let row = 0; row < 3; row += 1) for (let x = (row % 2) * 5; x < TILE; x += 10) picture.rect(x, 1 + row * 5, 1, 4, '#6c5a68');
    for (const y of [5, 10]) picture.rect(0, y, TILE, 1, '#6c5a68');
    for (let x = 12; x < TILE; x += 40) picture.rect(x, 6, 7, 2, '#a5939a');
  }),
};

const PINE = drawRows([
  '.......p.......', '......ppp......', '......ppp......', '.....ppppp.....', '....ppppppp....', '.....ppppp.....', '....ppppppp....', '...ppppppppp...', '..ppppppppppp..', '....ppppppp....', '...ppppppppp...', '..ppppppppppp..', '.ppppppppppppp.', 'ppppppppppppppp', '......ttt......', '......ttt......',
], { p: '#2f6b5a', t: '#2a2440' });

const forest: Biome = {
  sky: (picture) => {
    picture.rect(0, 0, picture.width, 52, '#1d2453');
    picture.rect(0, 52, picture.width, GROUND - 52, '#2c376f');
    for (let index = 0; index < 22; index += 1) picture.set((index * 37 + 11) % picture.width, (index * 17 + 5) % 48, '#cfd8ff');
    // Between the dice and the distance, which are written over the sky.
    const left = Math.round(picture.width * 0.4);
    picture.fill(left - 9, 8, 19, 19, (x, y) => (Math.hypot(x - left, y - 17) < 8.4 ? '#f6f1d4' : null));
    picture.rect(left - 4, 13, 3, 3, '#d9d3b4');
    picture.rect(left + 2, 19, 2, 2, '#d9d3b4');
  },
  far: inTwo((picture, beat) => {
    for (const [x, height] of [[0, 34], [22, 26], [40, 40], [70, 30], [92, 38], [118, 28], [138, 36]]) {
      picture.fill(x, GROUND - height, 24, height, (column, y) => (Math.abs(column - x - 11.5) < ((y - GROUND + height) * 12) / height ? '#25305f' : null));
    }
    for (const [x, y] of [[14, 0], [84, 0], [128, 0]]) picture.stamp(PINE, x, GROUND - PINE.height - y);
    // Somebody watches from the bushes, and blinks.
    picture.fill(50, GROUND - 9, 22, 9, (x, y) => (Math.hypot((x - 61) / 11, (y - GROUND) / 9) < 1 ? '#27574d' : null));
    if (!beat) picture.dots('#ffe98a', [57, GROUND - 5], [63, GROUND - 5]);
  }),
  ground: layer(VIEW_HEIGHT - GROUND, (picture) => {
    picture.rect(0, 0, TILE, 14, '#4a3a4c');
    picture.rect(0, 0, TILE, 4, '#4e9a58');
    picture.rect(0, 0, TILE, 1, '#8fd070');
    for (let x = 3; x < TILE; x += 9) picture.rect(x, 4, 4, 1, '#4e9a58');
    for (let x = 6; x < TILE; x += 23) picture.rect(x, 9, 4, 2, '#64506a');
  }),
};

const PALM_LEAVES = drawRows([
  '.....ggggg......ggggg.....', '...ggGGGGGgg..ggGGGGGgg...', '..gGGGgggGGGggGGGgggGGGg..', '.gGGgg...ggGGGGgg...ggGGg.', 'gGGg...ggggGGGGgggg...gGGg', 'gGg..ggGGGGGnnGGGGGgg..gGg', 'gg..gGGGgggnttngggGGGg..gg', 'g..gGGgg...ttnt..ggGGg...g', '...gGg.....tt......gGg....', '...gg......tt.......gg....', '...g.......tt........g....',
], {
  g: '#2f8a5c', G: '#4fb676', t: '#a5714a', n: '#6a4230',
});
function drawPalm(picture: PixelGrid, left: number, height: number) {
  const top = GROUND - height;
  // Bent by the wind, with a ring here and there.
  for (let y = top + 6; y < GROUND; y += 1) {
    const bend = Math.round(((y - top) / height) ** 2 * 6);
    picture.rect(left + 11 + bend, y, y > GROUND - 4 ? 4 : 3, 1, y % 4 ? '#a5714a' : '#7a5038');
  }
  picture.stamp(PALM_LEAVES, left, top);
}
const SHIP = drawRows(['.....m......', '.....mww....', '..wwwmwwww..', '.wwwwmwwwww.', '.wwwwmwwwww.', '..wwwmwwww..', '.....m......', 'bbbbbbbbbbbb', '.bbbbbbbbbb.', '..bbbbbbbb..'], { m: '#6a4230', w: '#fff6e4', b: '#8a5540' });
/** It belongs to somebody much larger. */
const TENTACLES = [
  ['....vvvv......', '..vvVVVVv.....', '.vVVvvvVVv....', '.vVv...vVVv...', '.vVVv...vVwv..', '..vvv...vVVv..', '.......vVVwv..', '......vVVVv...', '.....vVVwv....', '....vVVVv.....', '....vVVwv.....', '...vVVVVv.....', '...vVVVwv.....', '..vVVVVVv.....'],
  ['.......vvvv...', '.....vvVVVVv..', '....vVVvvvVVv.', '....vVv...vVv.', '....vVVv.vVVv.', '.....vvv..vv..', '....vVVv......', '....vVVwv.....', '.....vVVVv....', '.....vVVwv....', '....vVVVv.....', '...vVVVwv.....', '...vVVVVv.....', '..vVVVVwv.....'],
].map((rows) => drawRows(rows, { v: '#5a3580', V: '#9a5fc0', w: '#e3b8f0' }));

const beach: Biome = {
  sky: (picture) => {
    picture.rect(0, 0, picture.width, 42, '#3f97d3');
    picture.rect(0, 42, picture.width, 14, '#74bfe6');
    picture.rect(0, 56, picture.width, 24, '#2470b0');
    picture.rect(0, 56, picture.width, 1, '#9adcf0');
    picture.rect(0, 80, picture.width, GROUND - 80, '#f0cf8e');
    const left = Math.round(picture.width * 0.4);
    picture.fill(left - 9, 8, 19, 19, (x, y) => (Math.hypot(x - left, y - 17) < 8.4 ? '#ffe98a' : null));
    for (const [x, y] of [[26, 30], [picture.width - 60, 36]]) {
      picture.rect(x, y, 26, 3, '#d8f0fa');
      picture.rect(x + 5, y - 3, 13, 3, '#d8f0fa');
    }
  },
  far: inTwo((picture, beat) => {
    picture.stamp(SHIP, 52, 47 + beat);
    picture.stamp(TENTACLES[beat], 92, 52);
    // The water comes, and goes.
    for (const [x, y, length] of [[8, 62, 9], [34, 68, 12], [74, 63, 8], [92, 71, 12], [126, 66, 10], [148, 61, 7], [16, 74, 10], [62, 73, 9]]) picture.rect(x + beat * 3, y, length, 1, '#5fb4e0');
    picture.fill(0, 77, TILE, 6, (x, y) => {
      const reach = 79 + beat + Math.round(Math.sin((x / TILE) * Math.PI * 6) * 1.4);
      if (y > reach) return null;
      return y === reach ? '#ffffff' : '#3f97d3';
    });
    drawPalm(picture, 2, 46);
    drawPalm(picture, 122, 38);
  }),
  ground: layer(VIEW_HEIGHT - GROUND, (picture) => {
    picture.rect(0, 0, TILE, 14, '#dfb36c');
    picture.rect(0, 0, TILE, 1, '#fff0bd');
    for (let index = 0; index < 34; index += 1) picture.set((index * 43 + 7) % TILE, 2 + ((index * 5) % 11), '#b98a4a');
    for (let x = 22; x < TILE; x += 52) picture.rect(x, 5, 6, 1, '#f6d99a');
    picture.dots('#ffffff', [70, 7], [71, 6], [72, 7]);
    picture.dots('#e2563c', [130, 9], [129, 10], [130, 10], [131, 10], [130, 11]);
  }),
};

const lair: Biome = {
  sky: (picture) => {
    picture.rect(0, 0, picture.width, GROUND, '#3a1728');
    picture.rect(0, 66, picture.width, GROUND - 66, '#5a222c');
  },
  far: inTwo((picture, beat) => {
    for (const [x, length] of [[4, 16], [20, 9], [46, 21], [66, 11], [98, 18], [118, 8], [140, 14]]) {
      picture.fill(x - 6, 0, 13, length, (column, y) => (Math.abs(column - x) < 6 * (1 - y / length) ? '#260e1b' : null));
    }
    // The owner of the place sleeps with one eye open.
    picture.fill(58, 32, 26, 14, (x, y) => (Math.hypot((x - 71) / 13, (y - 39) / 7) < 1 ? '#260e1b' : null));
    if (beat) picture.rect(61, 39, 21, 1, '#c8842a');
    else {
      picture.fill(60, 34, 22, 10, (x, y) => (Math.hypot((x - 71) / 10.5, (y - 39) / 4.8) < 1 ? '#ffd451' : null));
      picture.rect(70, 34, 2, 10, '#260e1b');
    }
    for (const [x, reach] of [[20, 20], [54, 13], [112, 24], [146, 12]]) {
      picture.fill(x - reach, GROUND - reach, reach * 2, reach, (column, y) => {
        const height = GROUND - y;
        if (Math.hypot((column - x) / reach, height / (reach * 0.72)) > 1) return null;
        return (column * 3 + y * 5) % 11 === 0 ? '#ffe795' : '#c8842a';
      });
    }
    const glint = beat ? [[18, 82], [110, 78]] : [[26, 84], [118, 81]];
    for (const [x, y] of glint) picture.dots('#ffffff', [x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
  }),
  ground: layer(VIEW_HEIGHT - GROUND, (picture) => {
    picture.rect(0, 0, TILE, 14, '#4a2f3c');
    picture.rect(0, 0, TILE, 1, '#8f6470');
    for (let x = 8; x < TILE; x += 32) {
      picture.rect(x, 5, 9, 1, '#f9902e');
      picture.rect(x + 7, 6, 6, 1, '#f9902e');
    }
    for (let x = 24; x < TILE; x += 32) picture.rect(x, 9, 5, 2, '#381f2c');
  }),
};

/** Out of the corridor, across the village and the woods, along the sea, to the lair. And the corridor again, faster. */
export const BIOMES: readonly Biome[] = [dungeon, village, forest, beach, lair];

/** Between two of them, one goes through a wall. */
export const ARCH = layer(GROUND, (picture) => {
  picture.rect(0, 0, 30, GROUND, '#1d1328');
  picture.rect(2, 0, 26, GROUND, '#544c74');
  picture.rect(2, 0, 4, GROUND, '#7d74a5');
  for (let y = 8; y < GROUND; y += 12) {
    picture.rect(2, y, 26, 1, '#1d1328');
    picture.rect(y % 24 ? 10 : 19, y + 1, 1, 11, '#1d1328');
  }
}).crop(0, 0, 30, GROUND);
