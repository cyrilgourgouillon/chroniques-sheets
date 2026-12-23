import { inLab } from './color';
import { PixelGrid } from './PixelGrid';
import { SPRITE } from './sprite';

const { width: WIDTH, height: HEIGHT } = SPRITE;
/** Where the ground starts, under the feet. */
const GROUND = 46;

interface Scene {
  /** The light it throws on the edge of the character. */
  rim: string;
  paint: (picture: PixelGrid) => void;
}

const inCircle = (x: number, y: number, radius: number) => x * x + y * y < radius * radius;

function planks(picture: PixelGrid, wood: string, gap: string, edge: string) {
  picture.rect(0, GROUND, WIDTH, HEIGHT - GROUND, wood);
  picture.rect(0, GROUND, WIDTH, 1, edge);
  for (let y = GROUND + 3; y < HEIGHT; y += 4) picture.rect(0, y, WIDTH, 1, gap);
  for (const [x, row] of [[7, 0], [25, 0], [40, 0], [15, 1], [33, 1], [5, 2], [28, 2]]) picture.rect(x, GROUND + 1 + row * 4, 1, row ? 3 : 2, gap);
}

export function pine(picture: PixelGrid, x: number, base: number, height: number, needles: string, light: string) {
  for (let row = 0; row < height; row += 1) {
    const reach = Math.floor((row % 6) * 0.55 + row * 0.24);
    picture.fill(x - reach, base - height + row, 2 * reach + 1, 1, (column) => (column - x < -reach / 3 ? light : needles));
  }
}

/** A line of hills or mountains, with the light on its crest. */
function ridge(picture: PixelGrid, base: number, rise: (x: number) => number, slope: string, crest = slope, crestHeight = 0) {
  for (let x = 0; x < WIDTH; x += 1) {
    const height = Math.round(rise(x));
    picture.rect(x, base - height + 1, 1, height, slope);
    picture.rect(x, base - height + 1, 1, Math.min(height, crestHeight), crest);
  }
}

function tower(picture: PixelGrid) {
  picture.rect(0, 0, WIDTH, HEIGHT, '#3a2a63');
  for (let y = 0; y < GROUND; y += 5) {
    const shift = (y % 2) * 5;
    picture.rect(0, y, WIDTH, 1, '#2b1e4d');
    for (let x = shift; x < WIDTH; x += 10) picture.rect(x, y, 1, 5, '#2b1e4d');
    for (let x = 3 + shift; x < WIDTH; x += 20) picture.rect(x, y + 1, 4, 1, '#4d3a7e');
  }
  // The window, its night and its moon.
  picture.fill(26, 5, 19, 27, (x, y) => {
    const distance = Math.hypot(x - 35.5, Math.min(0, y - 14));
    if (distance >= 9.6) return null;
    if (distance > 8.2 || x < 27 || x > 43) return '#1b1236';
    if (y > 23) return '#3f63b8';
    if (y > 15) return (x + y) % 2 ? '#3f63b8' : '#28418f';
    return '#1c2a68';
  });
  picture.fill(36, 9, 7, 8, (x, y) => (Math.hypot(x - 39, y - 13) < 3.6 && Math.hypot(x - 40.6, y - 12) > 3 ? '#ffeeb0' : null));
  picture.dots('#dff0ff', [30, 10], [33, 19], [29, 25], [41, 22], [36, 27]);
  picture.rect(35, 6, 1, 26, '#1b1236');
  picture.rect(25, 31, 21, 2, '#6b56a3');
  for (const shelf of [13, 26, 39]) {
    picture.rect(2, shelf, 14, 2, '#7a4b3a');
    picture.rect(2, shelf + 1, 14, 1, '#4d2c30');
    ['#c8515a', '#e0a94c', '#4d9cb0', '#8f5fc0', '#5fa06a', '#d47a52'].forEach((cover, index) => {
      const height = 6 + ((index * 7 + shelf) % 4);
      picture.rect(3 + index * 2, shelf - height, 2, height, cover);
      picture.rect(3 + index * 2, shelf - height + 1, 2, 1, '#ffe6a8');
    });
  }
  picture.glow(20, 22, 13, '#7a6be0', 0.45);
  planks(picture, '#5d3b55', '#3c2440', '#8a5a6b');
}

function forest(picture: PixelGrid) {
  picture.fade(0, GROUND, ['#10203f', '#163a56', '#1f5f68', '#4c9a83', '#a5d3a0']);
  picture.glow(35, 11, 12, '#d8f5d8', 0.8);
  picture.fill(30, 6, 11, 11, (x, y) => {
    if (!inCircle(x - 35, y - 11, 5.2)) return null;
    return inCircle(x - 35, y - 11, 3.5) || x < 36 ? '#fbf6d2' : '#e2e0b0';
  });
  picture.dots('#d5d2a4', [33, 9], [34, 9], [37, 13], [38, 13], [36, 8], [37, 8]);
  picture.dots('#e8f7ea', [6, 6], [13, 12], [22, 5], [27, 15], [43, 21], [9, 20]);
  for (const [x, height] of [[3, 24], [14, 20], [24, 26], [36, 22], [45, 25]]) pine(picture, x, GROUND, height, '#2a6d6b', '#3b8579');
  for (const [x, height] of [[-1, 30], [9, 33], [41, 34], [49, 29]]) pine(picture, x, GROUND + 2, height, '#12363f', '#1b4c50');
  picture.fade(45, HEIGHT, ['#2f6b4a', '#1b4539', '#12302f']);
  for (let x = 1; x < WIDTH; x += 3) {
    picture.set(x, 44 + (x % 2), '#4a8f57');
    picture.set(x + 1, 47 + (x % 4), '#3f8050');
  }
}

function forge(picture: PixelGrid) {
  picture.rect(0, 0, WIDTH, HEIGHT, '#3b2a33');
  for (let y = 1; y < GROUND; y += 7) {
    for (let x = -((y * 3) % 11); x < WIDTH; x += 11) {
      picture.rect(x, y, 10, 6, (x * 3 + y) % 5 > 2 ? '#4b353c' : '#443039');
      picture.rect(x, y, 10, 1, '#5c4146');
    }
  }
  // The mouth of the furnace, under its arch.
  const fire = new PixelGrid(WIDTH, HEIGHT);
  fire.fade(12, GROUND, ['#4a1226', '#8d1f22', '#d2481f', '#f58a2a', '#ffd15c']);
  picture.fill(4, 12, 40, GROUND - 12, (x, y) => {
    const distance = Math.hypot((x - 23.5) / 1.05, Math.min(0, y - 28));
    if (distance >= 18) return null;
    if (distance <= 15.5) return fire.at(x, y);
    return Math.floor(Math.atan2(y - 28, x - 23.5) * 6) % 2 ? '#7d5a50' : '#6b4b46';
  });
  picture.dots('#ffeaa0', [14, 30], [18, 22], [31, 25], [35, 33], [27, 19], [12, 38], [36, 40]);
  picture.fade(GROUND, HEIGHT, ['#8a5038', '#5a3230', '#3a2229']);
  picture.rect(0, GROUND, WIDTH, 1, '#c9793f');
  for (let x = 4; x < WIDTH; x += 9) picture.rect(x, GROUND + 1, 1, 4, '#4a2a2c');
}

function tavern(picture: PixelGrid) {
  picture.rect(0, 0, WIDTH, HEIGHT, '#5b2f3a');
  for (let x = 0; x < WIDTH; x += 6) {
    picture.rect(x, 0, 1, GROUND, '#40202e');
    picture.rect(x + 1, 0, 1, GROUND, '#6d3a42');
  }
  picture.rect(0, 0, WIDTH, 6, '#3a1c2a');
  picture.rect(0, 5, WIDTH, 1, '#7c4548');
  const bottles = [[3, '#5fae7a', 7], [7, '#d8635a', 5], [11, '#e9b44c', 6], [34, '#7f8fe0', 6], [38, '#5fae7a', 5], [42, '#d8635a', 8]] as const;
  for (const shelf of [19, 32]) {
    picture.rect(0, shelf, WIDTH, 2, '#9a5d45');
    picture.rect(0, shelf + 1, WIDTH, 1, '#4a2630');
    bottles.forEach(([x, glass, tallest], index) => {
      const height = tallest - ((shelf + index) % 2);
      picture.rect(x, shelf - height + 2, 3, height - 2, glass);
      picture.rect(x + 1, shelf - height, 1, 2, glass);
      picture.set(x, shelf - height + 3, '#fff1cf');
    });
  }
  // Two lanterns hang from the beam.
  for (const x of [6, 41]) picture.glow(x, 12, 11, '#ffb657');
  for (const x of [9, 38]) {
    picture.rect(x, 7, 1, 3, '#2a1320');
    picture.rect(x - 1, 9, 3, 6, '#2a1320');
    picture.rect(x - 1, 10, 3, 4, '#ffdf7e');
    picture.rect(x, 11, 1, 2, '#ffffff');
    picture.glow(x, 12, 9, '#ffcf73', 0.9);
  }
  // The counter.
  picture.rect(0, 40, WIDTH, 6, '#7d4637');
  picture.rect(0, 40, WIDTH, 1, '#c98a55');
  picture.rect(0, 45, WIDTH, 1, '#4a2630');
  planks(picture, '#8a5540', '#5b3336', '#b77b50');
}

function steppe(picture: PixelGrid) {
  picture.fade(0, 38, ['#4b2560', '#8f3367', '#d9525a', '#f58a4e', '#ffcf70']);
  picture.fill(4, 20, 15, 15, (x, y) => (inCircle(x - 11, y - 27, 7.1) && y !== 29 && y !== 32 ? '#fff0a8' : null));
  picture.glow(11, 27, 14, '#ffe48a', 0.7);
  for (const [x, y, width] of [[2, 8, 14], [24, 13, 18], [6, 15, 7], [33, 6, 12]]) {
    picture.rect(x, y, width, 1, '#ffa06a');
    picture.rect(x + 2, y + 1, width - 5, 1, '#c24a64');
  }
  ridge(picture, 40, (x) => 9 + 6 * Math.abs(Math.sin(x * 0.21 + 1)) + 3 * Math.abs(Math.sin(x * 0.55)), '#7d2f5a', '#a8415f', 3);
  ridge(picture, 42, (x) => 4 + 3 * Math.abs(Math.sin(x * 0.17 + 2.4)), '#58244c');
  picture.fade(42, HEIGHT, ['#c9763f', '#93473d', '#5a2a3a']);
  for (let x = 2; x < WIDTH; x += 5) {
    picture.rect(x, 43 + (x % 3), 1, 2, '#f0b45a');
    picture.rect(x + 2, 47 + (x % 4), 1, 2, '#e09a4c');
  }
}

function road(picture: PixelGrid) {
  picture.fade(0, 36, ['#3b7fc4', '#5aa3dc', '#8fcbec', '#d3eef0']);
  for (const [x, y, width] of [[4, 9, 11], [30, 6, 13], [36, 18, 10], [-2, 21, 9]]) {
    picture.rect(x + 2, y, width - 5, 1, '#ffffff');
    picture.rect(x + 1, y + 1, width - 2, 1, '#ffffff');
    picture.rect(x, y + 2, width, 1, '#eef9ff');
    picture.rect(x + 1, y + 3, width - 2, 1, '#b8dcf0');
  }
  picture.rect(0, 36, WIDTH, 7, '#5aa36a');
  ridge(picture, 41, (x) => 8 + 5 * Math.sin(x * 0.13 + 0.6), '#5aa36a', '#86c26a', 2);
  ridge(picture, 44, (x) => 5 + 4 * Math.sin(x * 0.16 + 3.4), '#6bb158', '#a6d468', 2);
  // A watchtower on the hill.
  picture.rect(38, 24, 5, 8, '#e8d6b0');
  picture.rect(41, 24, 2, 8, '#c2a684');
  for (let row = 0; row < 4; row += 1) picture.rect(37 + row, 23 - row, 7 - row * 2, 1, '#c8544e');
  picture.set(40, 27, '#4a3548');
  picture.fade(43, HEIGHT, ['#8fcb5c', '#5a9f50', '#3a7848']);
  picture.fill(0, 43, WIDTH, HEIGHT - 43, (x, y) => {
    if (Math.abs(x - 23.5) > 4 + (y - 43) * 1.5) return null;
    return (x + y * 2) % 7 ? '#dcb67c' : '#c3965f';
  });
}

const SCENES = {
  tower: { rim: '#8fd6ff', paint: tower },
  forest: { rim: '#a8f0dc', paint: forest },
  forge: { rim: '#ffb04d', paint: forge },
  tavern: { rim: '#ffd9a0', paint: tavern },
  steppe: { rim: '#ffd06a', paint: steppe },
  road: { rim: '#fff2b8', paint: road },
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;
export const SCENE_NAMES = Object.keys(SCENES) as SceneName[];
export const isSceneName = (value: unknown): value is SceneName => typeof value === 'string' && Object.hasOwn(SCENES, value);

const painted = new Map<SceneName, PixelGrid>();

/** The place, a step behind the character: a little darker, and less vivid. */
export function paintScene(name: SceneName) {
  let picture = painted.get(name);
  if (!picture) {
    const vivid = new PixelGrid(WIDTH, HEIGHT);
    SCENES[name].paint(vivid);
    picture = vivid.map((color) => inLab(color, ([lightness, a, b]) => [0.024 + lightness * 0.8, a * 0.8, b * 0.8]));
    painted.set(name, picture);
  }
  return { picture, rim: SCENES[name].rim };
}
