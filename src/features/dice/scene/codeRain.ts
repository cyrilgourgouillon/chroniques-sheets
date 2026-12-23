import {
  length, subtract, type DieFace, type Vector,
} from '../model/dieMesh';
import { CELL_SIZE, faceAtlas } from './faceAtlas';

/** Signs across a face, and down it. */
const SIGNS = 11;
const SIGN_SIZE = CELL_SIZE / SIGNS;
/** Each sign is a drawing of a few squares, so that no font is needed. */
const SQUARES = { across: 4, down: 5 };
const SQUARE = SIGN_SIZE / 6;
/** From here on, a sign shines on its surroundings. */
const SHINING = 0.62;

const chance = (seed: number) => Math.abs((Math.sin(seed) * 43758.5453) % 1);

/** How bright a sign is: the drop that falls down its column is white, and what it leaves behind fades. */
function brightnessAt(column: number, row: number, seed: number) {
  const drop = chance(seed + column * 7.13) * SIGNS;
  const trail = 4 + chance(seed + column * 3.71) * 6;
  const behind = (drop - row + SIGNS) % SIGNS;
  return Math.max(0, 1 - behind / trail) ** 1.4;
}

/** Columns of signs that fall down each face. `shade` gives the colour of a point for a brightness. */
export function paintCodeRain(context: CanvasRenderingContext2D, faces: DieFace[], shade: (point: Vector, depth: number) => Vector) {
  const { cell, point } = faceAtlas(faces);
  faces.forEach(({ radius, center }, index) => {
    const [left, top] = cell(index);
    for (let column = 0; column < SIGNS; column += 1) {
      for (let row = 0; row < SIGNS; row += 1) {
        const seed = (index * SIGNS + column) * SIGNS + row + 1;
        const brightness = brightnessAt(column, row, index * 17.3);
        const middle = point(index, (column + 0.5) / SIGNS, (row + 0.5) / SIGNS);
        // Nothing to draw in the corners of the cell, out of the face.
        if (brightness > 0.05 && length(subtract(middle, center)) < radius * 2.2) {
          const color = `rgb(${shade(middle, 0.2 + brightness * 0.8).map(Math.round).join(' ')})`;
          context.fillStyle = color;
          context.shadowColor = color;
          context.shadowBlur = brightness > SHINING ? 9 : 0;
          context.beginPath();
          for (let square = 0; square < SQUARES.across * SQUARES.down; square += 1) {
            if (chance(seed * 12.9898 + square * 78.233) > 0.46) {
              context.rect(
                left + column * SIGN_SIZE + (square % SQUARES.across) * SQUARE,
                top + row * SIGN_SIZE + Math.floor(square / SQUARES.across) * SQUARE,
                SQUARE * 0.92,
                SQUARE * 0.92,
              );
            }
          }
          context.fill();
        }
      }
    }
  });
  context.shadowBlur = 0;
}
