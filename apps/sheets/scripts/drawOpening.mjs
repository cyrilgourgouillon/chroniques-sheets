/**
 * Draws the die that rolls while the app opens, and writes it into `index.html`: it has to be there before anything else is.
 *
 *   npm run opening
 *
 * A d20 comes back to itself after a fifth of a turn around one of its corners: a few pictures are enough for it to roll
 * for ever. It is grey, and `index.html` gives it the colour of the theme.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';

const PAGE = new URL('../index.html', import.meta.url);
const SIZE = 24;
const PICTURES = 6;
const RADIUS = 11.4;
/** From the shade to the light. The middle one leaves the colour of the theme as it is. */
const TONES = [44, 78, 112, 142, 178, 214];
const OUTLINE = 18;

const dot = (one, other) => one.reduce((sum, value, axis) => sum + value * other[axis], 0);
const unit = (vector) => vector.map((value) => value / Math.hypot(...vector));
/** The corners, two of them on the axis that it turns around. */
const corners = [[0, 0, 1], [0, 0, -1], ...Array.from({ length: 10 }, (_, index) => {
  const [turn, up] = [(index * Math.PI) / 5, index % 2 ? -1 : 1];
  return [(2 / Math.sqrt(5)) * Math.cos(turn), (2 / Math.sqrt(5)) * Math.sin(turn), up / Math.sqrt(5)];
})];
const near = (one, other) => dot(one, other) > 0.4 && dot(one, other) < 0.5;
const faces = corners.flatMap((a, first) => corners.flatMap((b, second) => corners.flatMap((c, third) => (
  first < second && second < third && near(a, b) && near(b, c) && near(a, c) ? [unit(a.map((value, axis) => value + b[axis] + c[axis]))] : []
))));
/** From the middle of the die to each of its faces. */
const DEPTH = 0.7947;
const LIGHT = unit([-0.55, 0.75, 0.62]);

/** The axis lies across the screen, a little askew. */
function posed([x, y, z], turn) {
  const [a, b] = [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
  const lean = 0.42;
  return [z * Math.cos(lean) - b * Math.sin(lean), z * Math.sin(lean) + b * Math.cos(lean), a];
}

const strip = Buffer.alloc(SIZE * (SIZE * PICTURES * 2 + 1));
const put = (picture, column, row, tone) => {
  const at = row * (SIZE * PICTURES * 2 + 1) + 1 + (picture * SIZE + column) * 2;
  strip[at] = tone;
  strip[at + 1] = 255;
};
for (let picture = 0; picture < PICTURES; picture += 1) {
  const turned = faces.map((face) => posed(face, (picture / PICTURES) * ((2 * Math.PI) / 5)));
  /** The face that is seen there, or none past the edge of the die. */
  const seenAt = (column, row) => {
    const [x, y] = [(column + 0.5 - SIZE / 2) / RADIUS, (SIZE / 2 - row - 0.5) / RADIUS];
    let [front, back, seen] = [Infinity, -Infinity, -1];
    turned.forEach((face, index) => {
      const reach = (DEPTH - face[0] * x - face[1] * y) / face[2];
      if (face[2] > 0 && reach < front) [front, seen] = [reach, index];
      if (face[2] < 0 && reach > back) back = reach;
    });
    return front > back ? seen : -1;
  };
  for (let row = 0; row < SIZE; row += 1) {
    for (let column = 0; column < SIZE; column += 1) {
      const seen = seenAt(column, row);
      if (seen >= 0) {
        const isEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([right, down]) => seenAt(column + right, row + down) < 0);
        const lit = Math.max(0, dot(turned[seen], LIGHT));
        put(picture, column, row, isEdge ? OUTLINE : TONES[Math.min(TONES.length - 1, Math.floor(lit * TONES.length))]);
      }
    }
  }
}

const chunk = (name, data) => {
  const body = Buffer.concat([Buffer.from(name), data]);
  const [length, check] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
};
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE * PICTURES, 0);
header.writeUInt32BE(SIZE, 4);
// Eight bits, grey and its opacity.
header.set([8, 4], 8);
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(strip, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);

const page = await readFile(PAGE, 'utf8');
await writeFile(PAGE, page.replace(/(--die: url\()[^)]*/, `$1data:image/png;base64,${png.toString('base64')}`));
console.log(`index.html, ${png.length} octets`);
