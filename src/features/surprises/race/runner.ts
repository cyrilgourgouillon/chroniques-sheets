import { rgb } from '@/features/appearance/pixels/color';
import { lightSprite } from '@/features/appearance/pixels/light';
import { weaponLayers } from '@/features/appearance/pixels/outfit';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { AT_REST, drawCharacter, type Look } from '@/features/appearance/pixels/portrait';
import { drawSprite } from '@/features/appearance/pixels/sprite';

/** The drawing of the portrait, as it is. Its feet are on the last row. */
export const RUNNER = { width: 48, height: 54 };

const GLOW = '#ffe2b0';
const NECK = 27;
const HIPS = 42;
const MIDDLE = 24;
/** How high a foot goes: no more than it takes to see it move. */
const STEP = 3;

/** Seen from the front, a face turns towards where it goes: its middle slides, its edges stay. */
function turned(picture: PixelGrid) {
  const out = new PixelGrid(picture.width, picture.height);
  out.fill(0, 0, picture.width, picture.height, (x, y) => {
    const aside = (x - MIDDLE) / 15;
    const slide = y < NECK ? 3 : 0;
    return picture.at(Math.abs(aside) < 1 ? Math.round(x - slide * (1 - aside ** 2)) : x, y);
  });
  return out;
}

type Lifted = 'left' | 'right' | null;

/** Nothing moves but a foot. */
function step(body: PixelGrid, weapon: PixelGrid, lifted: Lifted) {
  const picture = new PixelGrid(RUNNER.width, RUNNER.height);
  picture.fill(0, 0, RUNNER.width, HIPS, (x, y) => body.at(x, y));
  picture.fill(0, HIPS, RUNNER.width, RUNNER.height - HIPS, (x, y) => {
    const isLifted = lifted !== null && (x < MIDDLE) === (lifted === 'left');
    return body.at(x, isLifted ? y + STEP : y);
  });
  picture.stamp(weapon);
  return picture;
}

export interface RunnerPictures {
  /** One foot, then the other. */
  run: readonly [PixelGrid, PixelGrid];
  jump: PixelGrid;
  hurt: PixelGrid;
  /** Once the die has gone over. */
  flat: PixelGrid;
}

/** As thin as a sheet of paper, and a little wider. */
export const FLAT = { width: 60, height: 7 };

function flattened(picture: PixelGrid) {
  const flat = new PixelGrid(FLAT.width, FLAT.height);
  flat.fill(0, 0, FLAT.width, FLAT.height, (x, y) => picture.at(Math.round((x - FLAT.width / 2) / 1.3 + MIDDLE), Math.round(((y + 0.5) / FLAT.height) * (RUNNER.height - 4)) + 2));
  return flat;
}

export function drawRunner(look: Look): RunnerPictures {
  // Whatever happens on the sheet, they run in good health.
  const healthy = { ...look, health: 'well', conditions: [] } as const;
  const draw = (eyes: 'open' | 'wincing') => turned(drawCharacter(healthy, { pose: { ...AT_REST, eyes }, isArmed: false, light: GLOW }));
  const weapon = lightSprite(drawSprite(weaponLayers(look.weapon, look.shirt.color)), rgb(GLOW));
  const [body, wincing] = [draw('open'), draw('wincing')];
  const hurt = step(wincing, weapon, null);
  return {
    run: [step(body, weapon, 'left'), step(body, weapon, 'right')], jump: step(body, weapon, null), hurt, flat: flattened(hurt),
  };
}
