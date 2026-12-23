import { Mesh, SphereGeometry } from 'three';
import {
  between, easeOut, envelope, TAU,
} from '../criticalEffect';
import { paintBeam, type Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { addShockwave } from './decor';
import { paintGlint, paintSpot } from './props';
import { matterOf } from './solids';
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

/** The moon, unrolled: its seas, then its craters. */
const paintMoon = () => paintTexture(256, (context) => {
  context.fillStyle = '#e9e6da';
  context.fillRect(-128, -64, 256, 128);
  const spot = (x: number, y: number, size: number, color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, size * 1.15, size, 0, 0, TAU);
    context.fill();
  };
  for (let sea = 0; sea < 16; sea += 1) spot(between(-120, 120), between(-40, 40), between(8, 22), 'rgb(150 150 160 / 0.32)');
  for (let crater = 0; crater < 60; crater += 1) {
    const [x, y, size] = [between(-124, 124), between(-52, 52), between(1.4, 6)];
    spot(x, y, size, 'rgb(112 112 126 / 0.55)');
    spot(x + size * 0.24, y + size * 0.24, size * 0.78, 'rgb(236 234 224 / 0.75)');
  }
}, 128);
const [galaxyOnce, moonOnce] = [once(paintGalaxy), once(paintMoon)];
/** When the last line meets the first one. */
const WHOLE = 1.46;

/** A constellation draws itself around the die, before a galaxy that turns. */
export const night: Triumph = (theatre) => {
  const beam = paintBeam('rgb(226 232 255)', 'rgb(110 130 255');
  theatre.sheet({
    map: galaxyOnce(), additive: true, order: 0, z: 0.005,
  }, (seconds) => ({
    width: 8 + 5 * easeOut(seconds / 1.4), height: (8 + 5 * easeOut(seconds / 1.4)) * 0.9, turn: -0.5 - seconds * 0.24, opacity: envelope(seconds, [0, 0.7, 2.5, 3.3]),
  }));
  const fades = (seconds: number) => 1 - envelope(seconds, [2.6, 3.3, 8, 9]);
  // Once the constellation is whole, a star is born where the die lies.
  addShockwave(theatre, {
    at: WHOLE, light: '170 190 255', reach: 28, lasts: 0.9,
  });
  theatre.sheet({
    map: paintSpot('206 216 255', 0.18), additive: true, order: 3, z: 0.05,
  }, (seconds) => ({ width: 5 + 6 * easeOut((seconds - WHOLE) / 0.5), opacity: 0.85 * envelope(seconds, [WHOLE - 0.08, WHOLE + 0.04, WHOLE + 0.1, WHOLE + 1.1]) }));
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
  // The moon goes round it all, with its halo.
  const orbit = (seconds: number, { width, height }: Span) => {
    const angle = 2.5 - seconds * 1.15;
    return { x: Math.cos(angle) * Math.min(5.3, width * 0.4), y: Math.sin(angle) * Math.min(4.4, height * 0.36) };
  };
  const moonlight = (seconds: number) => envelope(seconds, [0.15, 0.7, 2.6, 3.25]);
  theatre.sheet({
    map: paintSpot('190 204 255', 0.24), additive: true, order: 1, z: 0.02,
  }, (seconds, span) => ({ ...orbit(seconds, span), width: 3.9, opacity: 0.6 * moonlight(seconds) }));
  const skin = moonOnce();
  const moon = new Mesh(new SphereGeometry(0.72, 24, 16), matterOf(theatre, {
    map: skin, roughness: 1, envMapIntensity: 0.4, emissive: 0x8f9cd0, emissiveMap: skin, emissiveIntensity: 0.42,
  }));
  theatre.put(moon, { order: 2, z: 1 }, [moon.geometry, moon.material, skin], (seconds, span) => {
    const { x, y } = orbit(seconds, span);
    moon.position.set(theatre.x + x, theatre.y + y, 1);
    moon.rotation.set(0.3, seconds * 0.7, 0.2);
    moon.scale.setScalar(moonlight(seconds) || 0.0001);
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
  theatre.swarm(24, {
    map: paintStreak(), additive: true, isWide: true, order: 4, z: 1.8,
  }, (index) => {
    const [side, start, speed, length] = [between(-0.2, 0.75), 0.1 + (index / 24) * 2.4, between(15, 27), between(2.6, 6.4)];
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
