import { PixelGrid } from './PixelGrid';

const LEAVES = ['#a5ea62', '#63c653', '#379a4d', '#226b48'];
/** Three round heads of leaves: where they are, and how large. */
const HEADS = [[7, 13, 6.4], [19.5, 12.5, 6.8], [13, 9, 7.8]] as const;
const FLOWERS = [[5, 11, '#ff8ab0'], [14, 5, '#ffe14d'], [21, 11, '#ff8ab0'], [11, 13, '#ffffff'], [17, 15, '#ffe14d']] as const;

/** As in every game where one runs to the right. A small dog lives in it. */
export function drawBush() {
  const bush = new PixelGrid(27, 19);
  HEADS.forEach(([centerX, centerY, radius]) => bush.fill(0, 0, bush.width, bush.height, (x, y) => {
    const [aside, down] = [x - centerX, y - centerY];
    const far = Math.hypot(aside, down) / radius;
    if (far > 1.12) return null;
    if (far > 1) return '#17403a';
    // Lit from above, on the left. The leaves break the edge of each shade.
    const shade = 1.55 + ((aside * 0.55 + down) / radius) * 1.5 + ((x * 3 + y * 5) % 4 === 0 ? 0.45 : 0);
    return LEAVES[Math.min(3, Math.max(0, Math.floor(shade)))];
  }));
  FLOWERS.forEach(([x, y, petals]) => {
    bush.dots(petals, [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    bush.dots(petals === '#ffe14d' ? '#ff9a3c' : '#ffd23e', [x, y]);
  });
  return bush;
}
