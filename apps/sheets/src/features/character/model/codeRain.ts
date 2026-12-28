import { prefersStillness } from '@chroniques/dice-3d/graphics';
import { fitCanvas } from './fittedCanvas';

const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789{}[]();=+*/$#';
/** Of a glyph, in pixels of the page. */
const CELL = 15;
const STEP_MS = 80;
/** Enough of them for the first drop to be at the bottom, and for its trail to be there. */
const WARM_UP = 42;
const [GROUND, TRAIL, HEAD] = ['#020a06', '#1fbf66', '#c9ffe0'];

/**
 * Fills the band with the code that everything is made of. A few glyphs are written at each step, over a veil that puts
 * out the older ones: there is no more to paint, and nothing at all once the band is out of sight. Gives what stops it.
 */
export function letCodeRain(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  let drops: { row: number; speed: number }[] = [];
  let rows = 0;

  const step = () => {
    context.fillStyle = 'rgb(2 10 6 / .075)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drops.forEach((drop, column) => {
      const from = Math.floor(drop.row);
      const to = drop.row + drop.speed;
      const write = (row: number, color: string) => {
        context.fillStyle = color;
        context.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], column * CELL, (row + 1) * CELL);
      };
      if (Math.floor(to) > from) {
        // What was the head of the drop joins its trail.
        context.fillStyle = GROUND;
        context.fillRect(column * CELL, from * CELL + 2, CELL, CELL);
        write(from, TRAIL);
        write(from + 1, HEAD);
      }
      Object.assign(drop, to > rows + 4 ? { row: -2 - Math.random() * 14, speed: 0.4 + Math.random() * 0.6 } : { row: to });
    });
  };

  const stopFitting = fitCanvas(canvas, (_, width, height) => {
    context.font = `${CELL - 2}px Consolas, Menlo, monospace`;
    context.fillStyle = GROUND;
    context.fillRect(0, 0, width, height);
    rows = Math.ceil(height / CELL);
    drops = Array.from({ length: Math.ceil(width / CELL) }, () => ({ row: Math.random() * (rows + 14) - 14, speed: 0.4 + Math.random() * 0.6 }));
    for (let warm = 0; warm < WARM_UP; warm += 1) step();
  });

  let isInSight = true;
  const sight = new IntersectionObserver((entries) => { isInSight = entries[entries.length - 1].isIntersecting; });
  sight.observe(canvas);
  const timer = setInterval(() => {
    if (isInSight && !document.hidden && !prefersStillness()) step();
  }, STEP_MS);
  return () => {
    clearInterval(timer);
    stopFitting();
    sight.disconnect();
  };
}
