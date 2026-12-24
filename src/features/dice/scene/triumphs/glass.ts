import { Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { once, paintTexture } from '../textures';
import { addGlints, addRays, paintSpot } from './props';
import type { Theatre, Triumph } from './theatre';

/** When the rings of the window stop turning, all at once. */
const FITS = 0.95;
export const RADIUS = 4.5;
/** Where the window is cut, as shares of its radius: each ring turns on its own. */
const CUTS = [0.12, 0.45, 0.66, 1];

/** Mostly blue and red, as in the old cathedrals. The rest is only there to answer them. */
const [RUBY, SAPPHIRE, EMERALD, AMBER, VIOLET] = [[236, 24, 60], [36, 104, 246], [18, 190, 118], [255, 186, 44], [158, 66, 232]];
type Glass = readonly number[];

/** The whole window, painted once. A pane is never quite like its neighbour: that is what makes it look blown. */
const paintWindow = () => paintTexture(1024, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  context.lineJoin = 'round';
  const at = (angle: number, reach: number) => [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  const pane = ([red, green, blue]: Glass, middle: readonly [number, number], size: number, lead: number, draw: () => void) => {
    const thickness = 0.8 + Math.random() * 0.42;
    const tone = (share: number) => `rgb(${[red, green, blue].map((channel) => Math.round(Math.min(255, (channel * thickness + 255 * Math.max(0, share)) * (share < 0 ? 1 + share : 1)))).join(' ')})`;
    const light = context.createRadialGradient(...middle, size * 0.05, ...middle, size);
    light.addColorStop(0, tone(0.34));
    light.addColorStop(0.55, tone(0.1));
    light.addColorStop(1, tone(-0.24));
    context.beginPath();
    draw();
    context.closePath();
    context.fillStyle = light;
    context.fill();
    // A line of paint follows the edge, as the masters did.
    context.save();
    context.clip();
    context.strokeStyle = 'rgb(8 4 14 / 0.2)';
    context.lineWidth = lead * 2.6;
    context.stroke();
    context.restore();
    // The lead: dark, and rounded by a thread of light.
    context.strokeStyle = '#0c0910';
    context.lineWidth = lead;
    context.stroke();
    context.strokeStyle = 'rgb(150 140 160 / 0.35)';
    context.lineWidth = lead * 0.22;
    context.stroke();
  };
  /** A cell between two angles and two distances. */
  const cell = (color: Glass, [from, to]: [number, number], [near, far]: [number, number], lead = 1.5) => pane(color, at((from + to) / 2, (near + far) / 2), Math.max(far - near, (to - from) * far) * 0.72, lead, () => {
    context.arc(0, 0, far, from, to);
    context.arc(0, 0, near, to, from, true);
  });
  const turns = (count: number, draw: (from: number, to: number, index: number) => void) => {
    for (let index = 0; index < count; index += 1) draw((index / count) * TAU, ((index + 1) / count) * TAU, index);
  };
  /** Pointed like an arch, its foot towards the die. */
  const petal = (color: Glass, angle: number, half: number, [near, far]: [number, number]) => pane(color, at(angle, near + (far - near) * 0.62), (far - near) * 0.62, 1.5, () => {
    const wide = near + (far - near) * 0.6;
    context.moveTo(...at(angle, near));
    context.quadraticCurveTo(...at(angle - half * 1.15, wide * 0.86), ...at(angle - half * 0.72, wide));
    context.quadraticCurveTo(...at(angle - half * 0.5, far * 0.97), ...at(angle, far));
    context.quadraticCurveTo(...at(angle + half * 0.5, far * 0.97), ...at(angle + half * 0.72, wide));
    context.quadraticCurveTo(...at(angle + half * 1.15, wide * 0.86), ...at(angle, near));
  });

  // The heart: blue behind, with twelve red petals.
  turns(12, (from, to) => cell(SAPPHIRE, [from, to], [12, 45]));
  turns(12, (from) => petal(RUBY, from + TAU / 24, TAU / 24, [15, 43]));
  // Lancets, side by side, each under its own arch.
  turns(24, (from, to, index) => cell(index % 2 ? VIOLET : SAPPHIRE, [from, to], [46, 66]));
  turns(24, (from, to, index) => petal(index % 2 ? RUBY : AMBER, (from + to) / 2, TAU / 62, [47.5, 64]));
  // Twelve red roundels on a blue ground, and the star that each of them holds.
  turns(12, (from, to) => {
    const middle = (from + to) / 2;
    cell(SAPPHIRE, [from, middle], [67, 96]);
    cell(SAPPHIRE, [middle, to], [67, 96]);
  });
  turns(12, (from, to, index) => {
    const middle = at((from + to) / 2, 81.5);
    pane(RUBY, middle, 14, 2, () => context.arc(...middle, 13, 0, TAU));
    pane(index % 3 ? AMBER : EMERALD, middle, 10, 1.4, () => {
      for (let point = 0; point < 12; point += 1) {
        const [x, y] = at((point / 12) * TAU + from, point % 2 ? 4.6 : 9.6);
        context.lineTo(middle[0] + x, middle[1] + y);
      }
    });
  });
  // Bubbles and streaks: no light goes through old glass evenly.
  for (let flaw = 0; flaw < 2600; flaw += 1) {
    const [x, y] = at(Math.random() * TAU, Math.sqrt(Math.random()) * 98);
    context.fillStyle = flaw % 3 ? 'rgb(6 2 16 / 0.07)' : 'rgb(255 246 226 / 0.16)';
    context.beginPath();
    context.ellipse(x, y, 0.3 + Math.random() * 1.7, 0.2 + Math.random() * 0.5, Math.random() * TAU, 0, TAU);
    context.fill();
  }
  for (const cut of [...CUTS.slice(0, -1), 0.965, 0.99]) {
    context.strokeStyle = '#0c0910';
    context.lineWidth = 2.6;
    context.beginPath();
    context.arc(0, 0, cut * 100, 0, TAU);
    context.stroke();
  }
});

export const windowOnce = once(paintWindow);
/** The same colours without the lead: what is left of a window once its light has travelled. */
const glowOnce = once(() => paintTexture(256, (context, radius) => {
  context.imageSmoothingQuality = 'high';
  context.beginPath();
  context.arc(0, 0, radius * 0.9, 0, TAU);
  context.clip();
  // The same picture many times, each a little aside: no browser is asked for a blur that it may not have.
  const copies = 40;
  for (let copy = 0; copy < copies; copy += 1) {
    const [angle, away] = [copy * 2.39996, radius * 0.13 * Math.sqrt((copy + 0.5) / copies)];
    context.globalAlpha = 1 / (copy + 1);
    context.drawImage(windowOnce().image as HTMLCanvasElement, -radius + Math.cos(angle) * away, -radius + Math.sin(angle) * away, radius * 2, radius * 2);
  }
  context.globalAlpha = 1;
  const edge = context.createRadialGradient(0, 0, radius * 0.45, 0, 0, radius * 0.9);
  edge.addColorStop(0, '#000');
  edge.addColorStop(1, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = edge;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
}));

/** The rings of the window, from the heart to the edge. Each keeps the place that it has in the painting. */
export function addRings(theatre: Theatre, turnRing: (pane: Mesh<RingGeometry, MeshBasicMaterial>, index: number, seconds: number) => void) {
  const map = windowOnce();
  CUTS.slice(1).forEach((far, index) => {
    const ring = new RingGeometry(CUTS[index] * RADIUS, far * RADIUS, 96, 1);
    const [points, uvs] = [ring.getAttribute('position'), ring.getAttribute('uv')];
    for (let point = 0; point < points.count; point += 1) uvs.setXY(point, points.getX(point) / RADIUS / 2 + 0.5, points.getY(point) / RADIUS / 2 + 0.5);
    const pane = new Mesh(ring, new MeshBasicMaterial({
      map, transparent: true, depthWrite: false, toneMapped: false,
    }));
    theatre.put(pane, { order: 2, z: 0.03 + index * 0.002 }, [ring, pane.material, map], (seconds) => turnRing(pane, index, seconds));
  });
}

/** How far a ring still has to turn before it fits, and its share of the way there. */
export function fitting(index: number, seconds: number, fits = FITS) {
  const start = index * 0.09;
  const progress = easeOut((seconds - start) / (fits - start));
  return { start, progress, turn: (index % 2 ? 1 : -1) * (2.4 - index * 0.5) * (1 - progress) };
}

/** A rose window whose rings turn until they fit. Then the sun comes through. */
export const glass: Triumph = (theatre) => {
  theatre.strike({ at: FITS, shake: 0 });
  addRays(theatre, ['255 90 120', '255 190 70', '80 220 150', '90 160 255', '180 120 255'], 1.15, FITS - 0.12);
  addRings(theatre, ({ material, rotation, scale }, index, seconds) => {
    const { start, progress, turn } = fitting(index, seconds);
    // Dark until it fits, then lit from behind, more at first.
    material.color.setScalar(seconds < FITS ? 0.5 + 0.25 * progress : 1.12 + 0.6 * Math.exp(-3 * (seconds - FITS)));
    Object.assign(material, { opacity: 0.97 * envelope(seconds, [start, start + 0.25, 2.6, 3.25]) });
    rotation.set(0, 0, turn + Math.max(0, seconds - FITS) * 0.05);
    scale.setScalar(0.82 + 0.18 * progress + 0.06 * clamp01((seconds - 2.6) / 0.65));
  });
  // The sun is behind it: the glass glows, and its colours lie on the table, larger and turning.
  const glow = glowOnce();
  theatre.sheet({
    map: glow, additive: true, order: 3, z: 0.05,
  }, (seconds) => ({ width: RADIUS * 2.12, turn: Math.max(0, seconds - FITS) * 0.05, opacity: (0.2 + 0.45 * Math.exp(-3 * Math.max(0, seconds - FITS))) * envelope(seconds, [FITS - 0.05, FITS + 0.08, 2.5, 3.2]) }));
  theatre.sheet({
    map: glow, additive: true, order: 0, z: 0.004,
  }, (seconds) => ({ width: RADIUS * (3.6 + 2 * easeOut((seconds - FITS) / 1.2)), turn: -seconds * 0.12, opacity: 0.8 * envelope(seconds, [FITS - 0.05, FITS + 0.3, 2.4, 3.2]) }));
  // Dust in the beams.
  theatre.swarm(44, {
    colors: [0xff9ab0, 0xffe0a0, 0xa0f0d0, 0xa8c8ff, 0xd8b8ff], map: paintSpot('255 255 255', 0.3), additive: true, order: 5, z: 1.7,
  }, () => {
    const [angle, away, speed, size, pace] = [between(0, TAU), between(1.4, 7), between(0.15, 0.6), between(0.08, 0.24), between(2, 5)];
    return (seconds) => ({
      x: Math.cos(angle) * (away + speed * seconds), y: Math.sin(angle) * (away + speed * seconds) + seconds * 0.25, width: size * (0.7 + 0.3 * Math.sin(seconds * pace + angle)),
    });
  }, (seconds) => envelope(seconds, [FITS, FITS + 0.4, 2.5, 3.3]));
  addGlints(theatre, 14, { color: '#ffffff', reach: [1.6, 4.6], from: FITS });
};
