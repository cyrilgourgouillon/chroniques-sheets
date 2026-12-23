import {
  between, easeOut, envelope, TAU,
} from '../criticalEffect';
import { paintBeam, type Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { addBlackHole, paintDisk } from './blackHole';
import { addShockwave } from './decor';
import { paintGlint, paintSpot } from './props';
import { ease } from './sky';
import {
  around, pop, thrown, type Span, type Triumph,
} from './theatre';

/** Its head to the right, and what it leaves behind. */
const paintStreak = () => paintTexture(256, (context, radius) => {
  const light = context.createLinearGradient(-radius, 0, radius, 0);
  light.addColorStop(0, 'rgb(130 150 255 / 0)');
  light.addColorStop(0.7, 'rgb(190 205 255 / 0.65)');
  light.addColorStop(1, '#ffffff');
  context.fillStyle = light;
  context.beginPath();
  context.moveTo(-radius, 0);
  context.lineTo(radius * 0.86, -radius * 0.5);
  context.arc(radius * 0.8, 0, radius * 0.2, -1.4, 1.4);
  context.lineTo(radius * 0.86, radius * 0.5);
  context.fill();
});

const corner = (index: number, reach: number): Point => [Math.cos((index / 6) * TAU + TAU / 12) * reach, Math.sin((index / 6) * TAU + TAU / 12) * reach];
/** The one that every table knows: the outline of a d20, then its face, point after point. */
const OUTLINE = Array.from({ length: 6 }, (_, index) => corner(index, 3.9));
const FACE = [0, 2, 4].map((index) => corner(index, 2.35));
const PATHS: readonly { points: readonly Point[]; start: number; lasts: number }[] = [
  { points: [...OUTLINE, OUTLINE[0]], start: 0.3, lasts: 0.8 },
  { points: [...FACE, FACE[0]], start: 0.95, lasts: 0.45 },
  ...FACE.map((point, index) => ({ points: [point, OUTLINE[index * 2]], start: 1.25, lasts: 0.2 })),
];
const STEPS = 10;
/** The same line, in shorter steps, so that it can be drawn little by little. */
const inSteps = (points: readonly Point[]): Point[] => points.slice(1).flatMap(([x, y], index) => {
  const [fromX, fromY] = points[index];
  return Array.from({ length: STEPS }, (_, step): Point => [fromX + ((x - fromX) * step) / STEPS, fromY + ((y - fromY) * step) / STEPS]);
}).concat([[...points[points.length - 1]]]);

/** Two arms of dust and stars, wound around a heart that the die hides. */
const paintGalaxy = () => paintTexture(512, (context, radius) => {
  const speck = (x: number, y: number, size: number, color: string) => {
    const light = context.createRadialGradient(x, y, 0, x, y, size);
    light.addColorStop(0, `rgb(${color})`);
    light.addColorStop(1, `rgb(${color.split(' / ')[0]} / 0)`);
    context.fillStyle = light;
    context.fillRect(x - size, y - size, size * 2, size * 2);
  };
  speck(0, 0, radius * 0.62, '150 150 255 / 0.5');
  for (let star = 0; star < 1500; star += 1) {
    const share = Math.random() ** 0.8;
    const angle = (star % 2) * Math.PI + share * 4.4 + between(-0.5, 0.5) * (1.15 - share * 0.6);
    const [x, y] = [Math.cos(angle) * share * radius * 0.94, Math.sin(angle) * share * radius * 0.94];
    if (star % 5) speck(x, y, between(8, 30) * (1.1 - share * 0.5), `${star % 3 ? '92 104 230' : '176 92 216'} / ${(0.14 * (1.2 - share)).toFixed(3)}`);
    else {
      context.fillStyle = `rgb(236 238 255 / ${between(0.35, 1).toFixed(2)})`;
      context.fillRect(x, y, between(0.8, 2.2), between(0.8, 2.2));
    }
  }
});

/** A cloud where stars are born: folded again and again on itself, with its colours running into each other. */
const paintNebula = () => {
  const [side, size] = [176, 704];
  const table = Array.from({ length: 4096 }, () => Math.random());
  const noise = (x: number, y: number) => {
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const [across, down] = [x - left, y - top].map((share) => share * share * (3 - 2 * share));
    const at = (column: number, row: number) => table[(column % 64) + (row % 64) * 64];
    const [above, under] = [top, top + 1].map((row) => at(left, row) + (at(left + 1, row) - at(left, row)) * across);
    return above + (under - above) * down;
  };
  const clouds = (x: number, y: number) => [1, 2, 4, 8, 16].reduce((sum, scale, octave) => sum + noise(x * scale + octave * 17, y * scale + octave * 9) * 0.52 ** (octave + 1), 0);
  return paintTexture(size, (context, radius) => {
    const small = document.createElement('canvas');
    Object.assign(small, { width: side, height: side });
    const pen = small.getContext('2d');
    if (!pen) return;
    const picture = pen.createImageData(side, side);
    for (let row = 0; row < side; row += 1) {
      for (let column = 0; column < side; column += 1) {
        const [x, y] = [(column / side) * 3.6, (row / side) * 3.6];
        const [one, other] = [clouds(x, y), clouds(x + 5.2, y + 1.3)];
        const folded = clouds(x + 2.6 * one, y + 2.6 * other);
        const away = Math.hypot(column / side - 0.5, row / side - 0.5) * 2;
        const thick = Math.min(1, Math.max(0, (folded - 0.36) * 3.2)) * Math.max(0, 1 - away ** 2.6);
        const [pink, cyan, heart] = [Math.max(0, (one - 0.42) * 4.2), Math.max(0, (other - 0.46) * 4), Math.max(0, folded - 0.6) * 3.4];
        picture.data.set([44 + 190 * pink + 190 * heart, 40 + 34 * pink + 130 * cyan + 150 * heart, 168 + 40 * pink + 60 * cyan + 60 * heart, 255 * thick], (row * side + column) * 4);
      }
    }
    pen.putImageData(picture, 0, 0);
    Object.assign(context, { imageSmoothingEnabled: true, imageSmoothingQuality: 'high' });
    context.drawImage(small, -radius, -radius, radius * 2, radius * 2);
  });
};

/** What a black hole does not swallow leaves by its poles, as fast as light. */
const paintJets = () => paintTexture(128, (context) => {
  const pen = context;
  pen.globalCompositeOperation = 'lighter';
  for (const way of [-1, 1]) {
    ([[30, '96 120 255', 0.5], [15, '150 190 255', 0.7], [5, '255 255 255', 1]] as const).forEach(([wide, tone, strength]) => {
      const light = pen.createLinearGradient(0, 0, 0, way * 256);
      ([[0, 1], [0.3, 0.72], [0.7, 0.26], [1, 0]] as const).forEach(([at, share]) => light.addColorStop(at, `rgb(${tone} / ${share * strength})`));
      pen.fillStyle = light;
      pen.beginPath();
      pen.moveTo(-wide * 0.3, 0);
      pen.quadraticCurveTo(-wide * 0.5, way * 120, -wide, way * 256);
      pen.lineTo(wide, way * 256);
      pen.quadraticCurveTo(wide * 0.5, way * 120, wide * 0.3, 0);
      pen.fill();
    });
    // It comes out by fits and starts.
    for (let knot = 0; knot < 7; knot += 1) {
      const [y, size] = [way * (34 + knot * 32), 7 + knot * 2.4];
      const light = pen.createRadialGradient(0, y, 0, 0, y, size);
      light.addColorStop(0, `rgb(226 236 255 / ${0.8 - knot * 0.1})`);
      light.addColorStop(1, 'rgb(120 150 255 / 0)');
      pen.fillStyle = light;
      pen.fillRect(-size, y - size, size * 2, size * 2);
    }
  }
}, 512);

export const galaxyOnce = once(paintGalaxy);
const nebulaOnce = once(paintNebula);
/** White, then gold, and pink at its edge, as the clouds around it: that one shines more than it eats. */
const quasarOnce = once(() => paintDisk((heat) => `255 ${Math.round(84 + 156 * heat)} ${Math.round(190 * (1 - heat) ** 2.4 + 200 * heat ** 2.6)}`));
/** When the last line meets the first one. */
const WHOLE = 1.46;
/** When all of it goes away, and how large the hole is behind the die. */
const [LEAVES, HOLE] = [3.1, 4.3];

/** A constellation draws itself around the die, in the middle of a nebula. Once it is whole, a quasar lights up behind the die. */
export const night: Triumph = (theatre) => {
  theatre.lasts(3.95);
  const beam = paintBeam('rgb(226 232 255)', 'rgb(110 130 255');
  // As far as one can see, and in two layers that do not turn at the same pace.
  const nebula = nebulaOnce();
  ([[19, 0.045, 0, 0.95], [13, -0.09, 2.1, 0.6]] as const).forEach(([wide, pace, first, strength]) => theatre.sheet({
    map: nebula, additive: true, order: 0, z: 0.004,
  }, (seconds) => ({
    width: wide * (0.82 + 0.18 * easeOut(seconds / 1.6)), turn: first + seconds * pace, opacity: strength * envelope(seconds, [0, 0.8, 2.9, 3.75]) * (1 - 0.42 * ease((seconds - WHOLE) / 0.5)),
  })));
  theatre.sheet({
    map: galaxyOnce(), additive: true, order: 0, z: 0.005,
  }, (seconds) => ({
    width: 8 + 5 * easeOut(seconds / 1.4), height: (8 + 5 * easeOut(seconds / 1.4)) * 0.9, turn: -0.5 - seconds * 0.24, opacity: 0.8 * envelope(seconds, [0, 0.7, 1.5, 2.3]),
  }));
  const fades = (seconds: number) => 1 - envelope(seconds, [1.9, 2.5, 8, 9]);
  // Once the constellation is whole, a star is born where the die lies.
  addShockwave(theatre, {
    at: WHOLE, light: '170 190 255', reach: 28, lasts: 0.9,
  });
  theatre.sheet({
    map: paintSpot('206 216 255', 0.18), additive: true, order: 3, z: 0.05,
  }, (seconds) => ({ width: 5 + 6 * easeOut((seconds - WHOLE) / 0.5), opacity: 0.75 * envelope(seconds, [WHOLE - 0.08, WHOLE + 0.04, WHOLE + 0.08, WHOLE + 0.5]) }));
  theatre.swarm(46, {
    map: paintGlint('#fff6d8'), colors: [0xffffff, 0xffe9a8, 0xbcd0ff], additive: true, order: 6, z: 1.7,
  }, (index) => {
    const [angle, speed, size, spin] = [around(index, 46), between(4, 13), between(0.3, 0.95), between(-3, 3)];
    return (seconds) => {
      const age = seconds - WHOLE;
      const left = envelope(age, [0, 0.08, 0.5, 1.6]);
      return left ? { ...thrown({ angle, speed, drag: 1.5 }, age), turn: spin * age, width: size * left * (0.75 + 0.25 * Math.sin(seconds * 12 + index)) } : null;
    };
  });
  // The die has a black hole of its own, and it is the one in charge: nothing falls in, everything goes round.
  const tilt = 0.32;
  const shareOf = ({ width, height }: Span) => Math.min(1, width / 13, height / 12);
  const lit = (seconds: number) => 1 - ease((seconds - LEAVES) / 0.6);
  const grown = (seconds: number) => pop((seconds - WHOLE + 0.06) / 0.5) * (1 - 0.5 * ease((seconds - LEAVES) / 0.65));
  addBlackHole(theatre, {
    disk: quasarOnce(),
    light: '255 150 90',
    z: 0.06,
    order: 2,
    tilt,
    sizeAt: (seconds, span) => HOLE * shareOf(span) * grown(seconds),
    glowAt: (seconds) => 0.8 * envelope(seconds, [WHOLE - 0.05, WHOLE + 0.35, LEAVES, LEAVES + 0.6]),
    turnAt: (seconds) => -seconds * 2.6,
    opacityAt: lit,
  });
  theatre.sheet({
    map: paintJets(), additive: true, order: 1, z: 0.05,
  }, (seconds, span) => {
    const out = easeOut((seconds - WHOLE - 0.05) / 0.4);
    return out > 0 ? {
      turn: tilt + 0.02 * Math.sin(seconds * 9), width: 3.1 * shareOf(span) * (0.9 + 0.1 * Math.sin(seconds * 31)), height: 19 * shareOf(span) * out, opacity: 0.72 * lit(seconds),
    } : null;
  });
  // What goes round it, the faster the nearer.
  const orbiting = 120;
  theatre.swarm(orbiting, {
    map: paintSpot('240 244 255', 0.3), colors: [0xffffff, 0xbcd0ff, 0xffdca8, 0xe2b0ff], additive: true, order: 4, z: 0.12,
  }, () => {
    const [first, away, size, late] = [between(0, TAU), 2.7 + 3.9 * Math.random() ** 1.3, between(0.08, 0.22), between(0, 0.3)];
    const pace = 9.5 / away ** 1.25;
    return (seconds, span) => {
      const age = seconds - WHOLE - late + 0.1;
      const left = envelope(age, [0, 0.25, LEAVES - WHOLE - late, LEAVES - WHOLE + 0.5 - late]);
      if (!left) return null;
      const angle = first - pace * age;
      const reach = away * shareOf(span) * (0.7 + 0.3 * easeOut(age / 0.5));
      // Seen from a little aside, as the disk is.
      const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach * 0.8];
      return {
        x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt), turn: Math.atan2(-Math.cos(angle) * 0.8, Math.sin(angle)) + tilt, width: size * left * (1 + pace * 0.9), height: size * left,
      };
    };
  });
  PATHS.forEach(({ points, start, lasts }) => theatre.thread(inSteps(points), { width: 0.17, map: beam, additive: true }, (seconds) => ({ drawn: (seconds - start) / lasts, opacity: 0.9 * fades(seconds) })));
  const stars = [...OUTLINE.map((point, index) => ({ point, start: 0.3 + (index / 6) * 0.8, size: 1.15 })), ...FACE.map((point, index) => ({ point, start: 0.95 + (index / 3) * 0.45, size: 0.8 }))];
  theatre.swarm(stars.length, { map: paintGlint('#fffbe6'), additive: true, order: 5 }, (index) => {
    const { point: [x, y], start, size } = stars[index];
    return (seconds) => ({
      x, y, turn: seconds * 0.4, width: size * pop((seconds - start) / 0.35) * (1 + Math.sin(seconds * 6 + index) * 0.14),
    });
  }, fades);

  // The rest of the sky, which was there all along.
  theatre.swarm(120, {
    map: paintSpot('235 240 255', 0.3), additive: true, isWide: true, order: 1, z: 0.01,
  }, () => {
    const [left, top, size, pace] = [between(-0.5, 0.5), between(-0.5, 0.5), between(0.07, 0.26), between(2, 6)];
    return (seconds, { width, height }) => ({ x: left * width, y: top * height, width: size * (0.7 + Math.sin(seconds * pace + left * 40) * 0.3) });
  }, (seconds) => envelope(seconds, [0, 0.5, 2.5, 3.4]));
  theatre.swarm(16, {
    map: paintStreak(), additive: true, isWide: true, order: 4, z: 1.8,
  }, (index) => {
    const [side, start, speed, length] = [between(-0.2, 0.75), 0.1 + (index / 16) * 2.4, between(15, 27), between(2.6, 6.4)];
    const slope = -TAU * 0.4;
    return (seconds, { width, height }) => {
      const age = seconds - start;
      const left = envelope(age, [0, 0.12, 0.5, 0.95]);
      return left ? {
        x: side * width + Math.cos(slope) * speed * age, y: height * 0.55 + Math.sin(slope) * speed * age, turn: slope, width: length * left, height: length * 0.075,
      } : null;
    };
  });
};
