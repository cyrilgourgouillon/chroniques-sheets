import { mix, rgb } from '@/features/appearance/pixels/color';
import { STAR_ROWS } from './star';
import { painted, STRIP } from './strip';

const DOOR = {
  left: 53, top: 5, width: 34, foot: 38,
};
const CENTER = DOOR.left + DOOR.width / 2;
const GLOWS_UNTIL = 18;
/** The two leaves are out of the way. */
export const DOOR_OPEN = 40;

/** The outline of the arch: how far a column goes up. */
const archTop = (x: number) => DOOR.top + Math.round(DOOR.width / 2 - Math.sqrt(Math.max(0, (DOOR.width / 2) ** 2 - (x + 0.5 - CENTER) ** 2)));
const isInside = (x: number, y: number) => x >= DOOR.left && x < DOOR.left + DOOR.width && y >= archTop(x) && y < DOOR.foot;

const cliff = painted((picture) => {
  picture.fill(0, 0, STRIP.width, STRIP.height, (x, y) => {
    const vein = Math.sin(x * 0.21 + Math.sin(y * 0.33) * 1.8) + Math.sin(y * 0.5 - x * 0.07);
    if (vein > 1.15) return '#59617c';
    return vein < -1.1 ? '#2b3047' : '#3f465f';
  });
  picture.fade(DOOR.foot, STRIP.height, ['#2f4a45', '#1d302f']);
  for (let x = 0; x < STRIP.width; x += 3) picture.set(x, DOOR.foot - ((x * 5) % 2), '#4d7a63');
  // Two hollies watch over it.
  for (const center of [36, 104]) {
    picture.rect(center - 2, 16, 4, DOOR.foot - 16, '#4b3440');
    picture.rect(center - 2, 16, 1, DOOR.foot - 16, '#74535a');
    picture.fill(center - 15, 0, 31, 25, (x, y) => {
      const depth = 1 - Math.hypot((x - center) / 15, (y - 9) / 14);
      if (depth <= 0) return null;
      if ((x * 7 + y * 5) % 23 === 0) return '#d8354a';
      return (x * 3 + y * 5) % 7 < 2 ? '#3f8a63' : '#205043';
    });
  }
});

/** The word is said: the lines light up, then the stone opens. */
export function drawDoor(tick: number) {
  const picture = cliff();
  const opened = Math.min(1, Math.max(0, tick - GLOWS_UNTIL) / (DOOR_OPEN - GLOWS_UNTIL));
  const gap = Math.round((opened * DOOR.width) / 2);
  const shine = rgb('#a9e6ff');
  const lit = Math.min(1, tick / 10) * (0.8 + 0.2 * Math.sin(tick * 0.4));
  picture.fill(DOOR.left - 2, DOOR.top - 2, DOOR.width + 4, DOOR.foot - DOOR.top + 2, (x, y) => {
    if (!isInside(x, y)) {
      const isEdge = isInside(x + 1, y) || isInside(x - 1, y) || isInside(x, y + 1);
      return isEdge ? mix(rgb('#59617c'), shine, lit) : null;
    }
    if (Math.abs(x + 0.5 - CENTER) < gap) {
      // Behind, steps go down towards a light.
      const depth = Math.hypot((x + 0.5 - CENTER) / 11, (y - 27) / 16);
      if (y > 27 && (y - 27) % 3 === 0) return '#6b4a3a';
      return mix(rgb('#ffcf7a'), rgb('#1a1220'), Math.min(1, depth));
    }
    const isSeam = Math.abs(x + 0.5 - CENTER) < gap + 1;
    return isSeam ? mix(rgb('#2b3047'), shine, lit * 0.8) : '#4b5370';
  });
  // The star of the house, cut in two when it opens.
  STAR_ROWS.forEach((row, y) => [...row].forEach((mark, x) => {
    if (mark !== 'x') return;
    const side = x < row.length / 2 ? -1 : 1;
    const column = Math.round(CENTER - row.length / 2 + x + side * gap);
    if (isInside(column, 14 + y)) picture.set(column, 14 + y, mix(rgb('#4b5370'), shine, lit));
  }));
  return picture;
}
