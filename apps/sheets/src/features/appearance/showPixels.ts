import type { PixelGrid } from '@chroniques/dice-3d/pixels';

/**
 * Where a picture is first laid, a pixel for a pixel, before it is made larger. Each canvas has its own: a browser
 * may copy late, and a shared one could then show somebody in the place of another.
 */
const easels = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>();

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
  // Also wipes the last picture.
  Object.assign(canvas, { width: picture.width * size, height: picture.height * size });
  const easel = easels.get(canvas) ?? document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!easel) return;
  easels.set(canvas, easel);
  if (easel.canvas.width !== picture.width) easel.canvas.width = picture.width;
  if (easel.canvas.height !== picture.height) easel.canvas.height = picture.height;
  const image = easel.createImageData(picture.width, picture.height);
  picture.pixels.forEach((pixel, index) => {
    if (pixel) image.data.set([pixel[0], pixel[1], pixel[2], 255], index * 4);
  });
  easel.putImageData(image, 0, 0);
  context.imageSmoothingEnabled = false;
  context.drawImage(easel.canvas, 0, 0, canvas.width, canvas.height);
}
