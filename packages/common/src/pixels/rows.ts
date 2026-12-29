import { PixelGrid } from './PixelGrid';

/** A small drawing written row by row: each mark is a colour, and any other an empty pixel. */
export function drawRows(rows: readonly string[], colors: Readonly<Record<string, string>>) {
  const picture = new PixelGrid(Math.max(...rows.map(({ length }) => length)), rows.length);
  rows.forEach((row, y) => [...row].forEach((mark, x) => { if (colors[mark]) picture.set(x, y, colors[mark]); }));
  return picture;
}
