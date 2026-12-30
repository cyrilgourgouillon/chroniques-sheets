import type { PixelGrid } from './PixelGrid';

/** A picture in pixels, among other things on a canvas, each of them a square of `size`. */
export function drawPixels(context: CanvasRenderingContext2D, picture: PixelGrid, left: number, top: number, size: number) {
  picture.pixels.forEach((pixel, index) => {
    if (!pixel) return;
    context.fillStyle = `rgb(${pixel.join(' ')})`;
    context.fillRect(left + (index % picture.width) * size, top + Math.floor(index / picture.width) * size, size, size);
  });
}
