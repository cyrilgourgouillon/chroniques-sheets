export type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

/** Gives a canvas the size that it has on the page, and paints it again when that changes. Gives what stops it. */
export function fitCanvas(canvas: HTMLCanvasElement, paint: Paint, mostPixels = 1) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  let [width, height] = [0, 0];
  const fit = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width || (width === Math.round(box.width) && height === Math.round(box.height))) return;
    [width, height] = [Math.round(box.width), Math.round(box.height)];
    const scale = Math.min(mostPixels, window.devicePixelRatio || 1);
    Object.assign(canvas, { width: Math.round(width * scale), height: Math.round(height * scale) });
    context.scale(scale, scale);
    paint(context, width, height);
  };
  fit();
  const resizes = new ResizeObserver(fit);
  resizes.observe(canvas);
  return () => resizes.disconnect();
}
