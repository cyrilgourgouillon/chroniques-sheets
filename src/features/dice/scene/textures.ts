import { CanvasTexture, SRGBColorSpace } from 'three';

/** A square texture painted by the code around its center. */
export function paintTexture(size: number, paint: (context: CanvasRenderingContext2D, radius: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  context.translate(size / 2, size / 2);
  paint(context, size / 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Fills the texture with a radial gradient, given as [offset, colour] stops. */
export const paintDisc = (size: number, stops: [number, string][]) => paintTexture(size, (context, radius) => {
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  context.fillStyle = gradient;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
});
