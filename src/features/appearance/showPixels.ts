import type { PixelGrid } from './pixels/PixelGrid';

/** From one picture of a scene to the next. */
export const PACE_MS = 130;

/**
 * Each pixel of the picture becomes a square of the same whole number of pixels of the screen. When the
 * size does not divide evenly, as with a zoom of 125 %, the picture is a little larger and the browser reduces it.
 */
export function showPixels(canvas: HTMLCanvasElement, picture: PixelGrid) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const shown = Number.parseFloat(getComputedStyle(canvas.parentElement ?? canvas).width) || picture.width;
  const size = Math.max(1, Math.ceil((shown * window.devicePixelRatio) / picture.width - 0.01));
  Object.assign(canvas, { width: picture.width * size, height: picture.height * size });
  picture.pixels.forEach((pixel, index) => {
    if (!pixel) return;
    context.fillStyle = `rgb(${pixel.join(' ')})`;
    context.fillRect((index % picture.width) * size, Math.floor(index / picture.width) * size, size, size);
  });
}
