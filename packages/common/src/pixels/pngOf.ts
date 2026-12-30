import type { PixelGrid } from './PixelGrid';

/** Each pixel of a drawing becomes a square of that many pixels: sharp at any size, and large enough for a screen. */
export const PNG_SCALE = 16;

/** A PNG. What is empty in the drawing stays transparent. */
export function pngOf({ width, height, pixels }: PixelGrid, scale = PNG_SCALE): Promise<Blob> {
  const small = Object.assign(document.createElement('canvas'), { width, height });
  const large = Object.assign(document.createElement('canvas'), { width: width * scale, height: height * scale });
  const [from, to] = [small.getContext('2d'), large.getContext('2d')];
  if (!from || !to) return Promise.reject(new Error('no canvas'));
  const image = from.createImageData(width, height);
  pixels.forEach((pixel, index) => { if (pixel) image.data.set([...pixel, 255], index * 4); });
  from.putImageData(image, 0, 0);
  to.imageSmoothingEnabled = false;
  to.drawImage(small, 0, 0, large.width, large.height);
  return new Promise((resolve, reject) => { large.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/png'); });
}
