import { fitCanvas, type Paint } from './fittedCanvas';

type Context = CanvasRenderingContext2D;
type Stops = readonly (readonly [share: number, color: string])[];

/** The same numbers each time: the stars do not move when the window does. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function filled(gradient: CanvasGradient, stops: Stops) {
  stops.forEach(([share, color]) => gradient.addColorStop(share, color));
  return gradient;
}

/** A light with nothing around it, wider than it is high or the other way round. */
function glow(context: Context, [x, y, across, up]: readonly [number, number, number, number], color: string) {
  context.save();
  context.translate(x, y);
  context.scale(across, up);
  // The colour itself is only at the heart of it.
  Object.assign(context, { fillStyle: filled(context.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, color], [1, color.replace(/[\d.]+\)$/, '0)')]]) });
  context.fillRect(-1, -1, 2, 2);
  context.restore();
}

/** Volcanic glass, broken in large planes. Each has its slope, and only a few of them face the light. */
const paintObsidian: Paint = (context, width, height) => {
  const random = seededRandom(68);
  Object.assign(context, { fillStyle: '#07050b' });
  context.fillRect(0, 0, width, height);
  const [columns, rows] = [Math.ceil(width / 150) + 1, 3];
  const corners = Array.from({ length: (columns + 1) * (rows + 1) }, (_, index) => {
    const [column, row] = [index % (columns + 1), Math.floor(index / (columns + 1))];
    return [(column - 0.5 + (random() - 0.5) * 0.85) * 150, ((row + (row % rows ? (random() - 0.5) * 0.8 : 0)) / rows) * height] as const;
  });
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const at = row * (columns + 1) + column;
      const [one, two, three, four] = [at, at + 1, at + columns + 1, at + columns + 2].map((index) => corners[index]);
      const faces = random() > 0.5 ? [[one, two, three], [two, four, three]] : [[one, two, four], [one, four, three]];
      faces.forEach((face) => {
        const facing = random();
        const lit = facing > 0.84 ? 0.74 : facing * 0.3;
        const [[x, y], , [endX, endY]] = face;
        const path = new Path2D(`M${face.map((corner) => corner.join(' ')).join('L')}Z`);
        Object.assign(context, {
          fillStyle: filled(context.createLinearGradient(x, y, endX, endY), [[0, `rgba(128, 100, 206, ${lit})`], [0.55, `rgba(64, 46, 110, ${lit * 0.7})`], [1, 'rgba(12, 8, 20, .5)']]),
          strokeStyle: `rgba(206, 188, 255, ${0.05 + lit * 0.42})`,
          lineWidth: 1,
        });
        context.fill(path);
        context.stroke(path);
      });
    }
  }
};

/** What a constellation, or a sun, takes to be whole. */
const WHOLE = 128;

/** Where nothing is written: between the name and the hit points or, on a phone, beside the name. */
function emptyPlace({ canvas }: Context) {
  const [who, gauge] = ['.who', '.hp-gauge'].map((part) => canvas.parentElement?.querySelector(part));
  if (!who || !gauge) return null;
  const words = document.createRange();
  const band = canvas.getBoundingClientRect();
  const [place, points] = [who.getBoundingClientRect(), gauge.getBoundingClientRect()];
  // The words themselves, not the boxes that hold them: those go on to the end of their column.
  const texts = document.createTreeWalker(who, NodeFilter.SHOW_TEXT);
  let end = place.left;
  while (texts.nextNode()) {
    words.selectNodeContents(texts.currentNode);
    end = Math.max(end, ...[...words.getClientRects()].map(({ width, right }) => (width ? right : 0)));
  }
  const isBeside = points.top < place.bottom && points.left > place.left + place.width / 2;
  const room = (isBeside ? points.left : band.right) - end;
  return { x: end + room / 2 - band.left, y: isBeside ? band.height / 2 : (place.top + place.bottom) / 2 - band.top, scale: Math.min(1, (room - 26) / WHOLE) };
}

/** Seven stars that sailors know, in a box of 1 by 1. */
const DIPPER = [[0, 0.1], [0.22, 0], [0.4, 0.2], [0.58, 0.36], [0.62, 0.72], [0.96, 0.82], [1, 0.42]] as const;

const paintNight: Paint = (context, width, height) => {
  const random = seededRandom(1610);
  Object.assign(context, { fillStyle: filled(context.createLinearGradient(0, 0, width, height), [[0, '#040718'], [0.5, '#0a1040'], [1, '#141a5c']]) });
  context.fillRect(0, 0, width, height);
  ([[0.98, 0.1, 0.34, 1.1, 'rgba(178, 84, 224, .5)'], [0.74, 0.7, 0.3, 0.9, 'rgba(70, 104, 240, .5)'], [0.52, 0.1, 0.24, 0.8, 'rgba(110, 70, 214, .36)'], [0.86, 0.95, 0.2, 0.6, 'rgba(236, 110, 190, .3)'], [0.12, 0.9, 0.26, 0.8, 'rgba(50, 78, 200, .34)']] as const)
    .forEach(([x, y, across, up, color]) => glow(context, [x * width, y * height, across * width, up * height], color));
  const star = (x: number, y: number, size: number, color: string) => {
    Object.assign(context, { fillStyle: color });
    context.beginPath();
    context.arc(x, y, size, 0, 7);
    context.fill();
  };
  const count = Math.round((width * height) / 720);
  for (let index = 0; index < count; index += 1) {
    const [x, y, size] = [random() * width, random() * height, 0.35 + random() ** 5 * 1.5];
    const tone = random();
    let color = `rgba(255, 255, 255, ${0.3 + random() * 0.65})`;
    if (tone > 0.86) color = 'rgba(255, 226, 150, .95)';
    else if (tone > 0.7) color = 'rgba(170, 192, 255, .9)';
    if (size > 1.35) glow(context, [x, y, 9, 9], 'rgba(214, 224, 255, .42)');
    star(x, y, size, color);
  }
  // Between the name and the hit points. A long name leaves no sky for it.
  const place = emptyPlace(context);
  if (!place || place.scale < 0.42) return;
  const size = 116 * place.scale;
  const stars = DIPPER.map(([x, y]) => [place.x + (x - 0.5) * size, place.y + (y - 0.5) * size * 0.9] as const);
  Object.assign(context, { strokeStyle: 'rgba(255, 230, 160, .42)', lineWidth: 1 });
  context.stroke(new Path2D(`M${[...stars, stars[3]].map((point) => point.join(' ')).join('L')}`));
  stars.forEach(([x, y]) => {
    glow(context, [x, y, 8, 8], 'rgba(255, 226, 150, .6)');
    star(x, y, 1.6, '#fff3cf');
  });
};

type Point = readonly [x: number, y: number];

/** Follows a crack from where it starts. It turns a little at each step, and sometimes splits in two. */
function crackFrom([x, y]: Point, heading: number, steps: number, random: () => number): Point[][] {
  const line: Point[] = [[x, y]];
  const branches: Point[][] = [];
  let [atX, atY, towards] = [x, y, heading];
  for (let step = 0; step < steps; step += 1) {
    towards += (random() - 0.5) * 1.15;
    const reach = 16 + random() * 30;
    [atX, atY] = [atX + Math.cos(towards) * reach, atY + Math.sin(towards) * reach];
    line.push([atX, atY]);
    if (steps > 3 && random() > 0.74) branches.push(...crackFrom([atX, atY], towards + (random() > 0.5 ? 0.95 : -0.95), Math.floor(steps * 0.45), random));
  }
  return [line, ...branches];
}

/** A glaze that broke, and the gold that holds it together: its shadow, its body, and the light on it. */
const paintKintsugi: Paint = (context, width, height) => {
  const random = seededRandom(1488);
  Object.assign(context, { fillStyle: filled(context.createLinearGradient(0, 0, width, height), [[0, '#0f2e2a'], [0.5, '#1d4c45'], [1, '#3a7a6f']]) });
  context.fillRect(0, 0, width, height);
  glow(context, [width * 0.8, 0, width * 0.36, height * 0.9], 'rgba(196, 236, 218, .26)');
  glow(context, [width * 0.3, height, width * 0.3, height * 0.7], 'rgba(120, 190, 170, .16)');
  const cracks = new Path2D();
  const hits: readonly Point[] = width < 700 ? [[0.86, 0.12], [0.1, 0.62]] : [[0.345, 0.46], [0.72, 0.1], [0.985, 0.86], [0.02, 0.9]];
  hits.forEach(([x, y]) => {
    const count = 4 + Math.floor(random() * 2);
    const turn = random() * 6;
    for (let arm = 0; arm < count; arm += 1) {
      crackFrom([x * width, y * height], turn + (arm / count) * Math.PI * 2, 5 + Math.floor(random() * 6), random)
        .forEach((line) => cracks.addPath(new Path2D(`M${line.map((point) => point.join(' ')).join('L')}`)));
    }
  });
  context.lineJoin = 'round';
  Object.assign(context, { strokeStyle: 'rgba(6, 20, 18, .55)', lineWidth: 5 });
  context.stroke(cracks);
  Object.assign(context, {
    strokeStyle: '#d9981f', lineWidth: 2.4, shadowColor: 'rgba(255, 196, 84, .8)', shadowBlur: 8,
  });
  context.stroke(cracks);
  Object.assign(context, { strokeStyle: '#ffe9ae', lineWidth: 0.8, shadowBlur: 0 });
  context.stroke(cracks);
};

/** Those whose band is made of plain colours: the stylesheet has them. */
const nothing: Paint = () => {};

/** The sun of a game that one had to put a coin in, over a floor without an end. */
const paintSynthwave: Paint = (context, width, height) => {
  const random = seededRandom(1984);
  const horizon = height - 46;
  Object.assign(context, { fillStyle: filled(context.createLinearGradient(0, 0, 0, horizon), [[0, '#150d24'], [0.6, '#361a55'], [1, '#8a2a7e']]) });
  context.fillRect(0, 0, width, horizon);
  for (let star = 0; star < width / 16; star += 1) {
    Object.assign(context, { fillStyle: `rgba(255, 255, 255, ${0.2 + random() * 0.6})` });
    context.fillRect(random() * width, random() * horizon * 0.7, 1.4, 1.4);
  }
  // It sets between the name and the hit points, or behind them when a long name leaves no room.
  const place = emptyPlace(context);
  const isClear = place && place.scale > 0.42 && place.y > height * 0.4;
  const [x, radius] = isClear ? [place.x, 24 + 40 * place.scale] : [width * 0.5, 58];
  glow(context, [x, horizon - 20, 260, 150], 'rgba(255, 92, 190, .5)');
  context.save();
  context.beginPath();
  context.rect(0, 0, width, horizon);
  context.clip();
  context.globalAlpha = isClear ? 1 : 0.42;
  Object.assign(context, { fillStyle: filled(context.createLinearGradient(0, horizon - radius * 1.5, 0, horizon), [[0, '#fff07a'], [0.42, '#ff9a5a'], [1, '#ff3f9e']]) });
  // It is cut in slices, thinner and thinner towards the top.
  for (let slice = 0, y = horizon; slice < 9 && y > horizon - radius * 2; slice += 1) {
    const [cut, band] = [Math.max(0, 6 - slice), 5 + slice * 2.6];
    context.save();
    context.beginPath();
    context.rect(x - radius, slice === 8 ? 0 : y - cut - band, radius * 2, slice === 8 ? y - cut : band);
    context.clip();
    context.beginPath();
    context.arc(x, horizon - radius * 0.5, radius, 0, 7);
    context.fill();
    context.restore();
    y -= cut + band;
  }
  context.restore();
  Object.assign(context, { fillStyle: filled(context.createLinearGradient(0, horizon, 0, height), [[0, '#2a1040'], [1, '#120b1e']]) });
  context.fillRect(0, horizon, width, height - horizon);
  const floor = new Path2D();
  for (let row = 0; row < 7; row += 1) floor.addPath(new Path2D(`M0 ${horizon + (row / 6) ** 2.1 * 46}H${width}`));
  const step = 34;
  for (let column = -Math.ceil((width * 2) / step); column * step < width * 2; column += 1) floor.addPath(new Path2D(`M${x + column * step * 0.42} ${horizon}L${x + column * step * 2.1} ${height}`));
  Object.assign(context, {
    strokeStyle: 'rgba(54, 249, 246, .62)', lineWidth: 1, shadowColor: 'rgba(54, 249, 246, .9)', shadowBlur: 6,
  });
  context.stroke(floor);
  Object.assign(context, {
    strokeStyle: '#ff8fe0', lineWidth: 1.6, shadowColor: '#ff5cc8', shadowBlur: 10,
  });
  context.stroke(new Path2D(`M0 ${horizon}H${width}`));
  context.shadowBlur = 0;
};

const SCENES: Readonly<Record<string, Paint>> = {
  obsidian: paintObsidian,
  night: paintNight,
  kintsugi: paintKintsugi,
  monokai: nothing,
  solarized: nothing,
  commit: nothing,
  eclipse: nothing,
  synthwave: paintSynthwave,
};

/** Those that leave room for the name. Whatever is typed there, the others stay as they are. */
export const isAroundName = (theme: string) => theme === 'night' || theme === 'synthwave';

/** Paints the scene of a theme, when it has one instead of the resin. Gives what stops it. */
export function paintScene(canvas: HTMLCanvasElement, theme: string) {
  const paint = Object.hasOwn(SCENES, theme) && SCENES[theme];
  return paint ? fitCanvas(canvas, paint, 1.5) : undefined;
}
