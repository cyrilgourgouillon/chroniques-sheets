import { CanvasTexture, SRGBColorSpace } from 'three';

/** A texture painted by the code around its center. It is square, unless it is told how high it is. */
export function paintTexture(size: number, paint: (context: CanvasRenderingContext2D, radius: number) => void, height = size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  context.translate(size / 2, height / 2);
  paint(context, size / 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** What takes long to make is made once: a texture given back by the graphics card can be shown again. */
export const once = <T>(make: () => T) => {
  let made: T | undefined;
  return () => {
    made ??= make();
    return made;
  };
};

/** Fills the texture with a radial gradient, given as [offset, colour] stops. */
export const paintDisc = (size: number, stops: [number, string][]) => paintTexture(size, (context, radius) => {
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  context.fillStyle = gradient;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
});
