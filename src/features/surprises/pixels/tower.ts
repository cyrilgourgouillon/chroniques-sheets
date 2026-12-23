import { dragonIn } from '@/features/appearance/pixels/dragon';
import { mix, rgb } from '@/features/appearance/pixels/color';
import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { painted, STRIP } from './strip';

const GROUND = 37;
const TOWER = { x: 112, top: 15 };
const DRAGON = dragonIn({ o: '#3d0f1c', m: '#a8283a', f: '#e0603f' });
const WINGS = [0, 1, 2, 1];
const HOVERS_AT = 46;
const COMES_UNTIL = 30;
const BREATHES_UNTIL = 58;
/** By then the dragon is gone, and the tower regrets it. */
export const TOWER_ENDS = 96;

const dusk = painted((picture) => {
  picture.fade(0, GROUND, ['#2b1c46', '#5a2b58', '#a3435a', '#e8794c', '#ffc66b']);
  picture.fill(0, 18, STRIP.width, GROUND - 18, (x, y) => (y > GROUND - 8 - 6 * Math.sin(x * 0.06 + 1) - 2 * Math.sin(x * 0.19) ? '#4a2348' : null));
  picture.rect(0, GROUND, STRIP.width, STRIP.height - GROUND, '#2a1630');
  for (let x = 1; x < STRIP.width; x += 3) picture.set(x, GROUND - ((x * 7) % 3 ? 0 : 1), '#2a1630');
  const { x, top } = TOWER;
  picture.rect(x, top + 3, 14, GROUND - top - 2, '#20122a');
  picture.rect(x + 1, top + 3, 3, GROUND - top - 2, '#57325a');
  picture.rect(x - 2, top, 18, 4, '#20122a');
  for (let tooth = 0; tooth < 5; tooth += 1) picture.rect(x - 2 + tooth * 4, top - 2, 2, 2, '#20122a');
  picture.rect(x + 7, top + 8, 2, 3, '#ffcf6b');
  picture.rect(x + 7, top + 15, 2, 3, '#ffcf6b');
});

const HEATS = ['#fff6c2', '#ffd45e', '#f9902e', '#dd4a1f'];

function drawBreath(picture: PixelGrid, tick: number, mouth: readonly [number, number]) {
  const since = tick - COMES_UNTIL;
  const target = [TOWER.x + 4, TOWER.top] as const;
  const length = Math.hypot(target[0] - mouth[0], target[1] - mouth[1]);
  const reached = Math.min(1, since / 7);
  picture.fill(mouth[0], 0, target[0] - mouth[0] + 8, STRIP.height, (x, y) => {
    const along = ((x - mouth[0]) * (target[0] - mouth[0]) + (y - mouth[1]) * (target[1] - mouth[1])) / length ** 2;
    if (along < 0 || along > reached) return null;
    const middle = mouth[1] + (target[1] - mouth[1]) * along + Math.sin(along * 9 - tick * 1.4) * along * 1.6;
    const share = Math.abs(y - middle) / (0.8 + along * 6);
    return share < 1 ? HEATS[Math.min(3, Math.floor(share * 3 + along * 1.4 + ((x + y + tick) % 3 ? 0 : 0.5)))] : null;
  });
}

function drawBlaze(picture: PixelGrid, tick: number, strength: number) {
  picture.fill(TOWER.x - 4, 0, 22, TOWER.top + 5, (x, y) => {
    const beat = Math.sin(x * 1.7 + tick * 1.1) * 2 + ((x * 5 + tick * 3) % 4);
    const height = (10 - Math.abs(x - TOWER.x - 7) * 0.75 + beat) * strength;
    const rise = (TOWER.top + 3 - y) / height;
    return height > 0 && rise >= 0 && rise < 1 ? HEATS[Math.min(3, Math.floor(rise * 4))] : null;
  });
}

/** Somebody said the word. */
export function drawTower(tick: number) {
  const picture = dusk();
  const isBreathing = tick >= COMES_UNTIL && tick < BREATHES_UNTIL;
  let left = HOVERS_AT;
  if (tick < COMES_UNTIL) left = Math.round(-40 + ((HOVERS_AT + 40) * tick) / COMES_UNTIL);
  const leaves = Math.max(0, tick - BREATHES_UNTIL);
  const top = Math.round(7 + Math.sin(tick * 0.5) * 1.5 - leaves * 1.1);
  if (tick > COMES_UNTIL + 6) {
    const strength = Math.min(1, (tick - COMES_UNTIL - 6) / 10) * (tick > 78 ? Math.max(0.35, 1 - (tick - 78) / 28) : 1);
    const glow = rgb('#ff8a3c');
    picture.fill(70, 0, 70, STRIP.height, (x, y) => {
      const below = picture.at(x, y);
      const share = 1 - Math.hypot(x - TOWER.x - 7, y - TOWER.top) / 36;
      return below && share > 0 ? mix(below, glow, Math.round(share * 4) * 0.11 * strength) : null;
    });
    drawBlaze(picture, tick, strength);
  }
  if (isBreathing) drawBreath(picture, tick, [left + 37, top + 11]);
  picture.stamp(DRAGON[WINGS[Math.floor(tick / 2) % WINGS.length]], left + Math.round(leaves * 0.6), top);
  return picture;
}
