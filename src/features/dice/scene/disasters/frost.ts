import {
  Mesh, RingGeometry, SphereGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { jaggedLine } from '../ribbons';
import { once, paintDisc, paintTexture } from '../textures';
import { addShockwave } from '../triumphs/decor';
import {
  arrange, breakPlate, seeds, wanders,
} from '../triumphs/pieces';
import { addGlints } from '../triumphs/props';
import { cracksOf } from '../triumphs/shards';
import { ease } from '../triumphs/sky';
import { addSolids, matterOf } from '../triumphs/solids';
import { around, type Triumph } from '../triumphs/theatre';

/** A frozen lake: it cracks, it cracks more, the die goes through, and the ice closes over it. */
const [FIRST, SECOND, GOES, FREEZES, SETS] = [0.3, 0.68, 1.08, 1.95, 2.5];
const LAKE = 5;
/** Those that lie closer than this give way. */
const HOLE = 1.75;

const iceOnce = once(() => paintTexture(1024, (context, radius) => {
  const ground = context.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
  ([[0, 'rgb(142 200 232 / 0.72)'], [0.6, 'rgb(172 218 240 / 0.8)'], [0.86, 'rgb(214 238 250 / 0.9)'], [1, 'rgb(240 250 255 / 0.95)']] as const).forEach(([place, tone]) => ground.addColorStop(place, tone));
  context.fillStyle = ground;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  // Air caught under it, old scratches, and snow that nobody has swept.
  for (let bubble = 0; bubble < 240; bubble += 1) {
    const [angle, away, size] = [between(0, TAU), Math.sqrt(Math.random()) * radius, between(1.5, 8)];
    context.strokeStyle = `rgb(255 255 255 / ${between(0.12, 0.42).toFixed(2)})`;
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(Math.cos(angle) * away, Math.sin(angle) * away, size, 0, TAU);
    context.stroke();
  }
  for (let vein = 0; vein < 26; vein += 1) {
    const [angle, away, turn, long] = [between(0, TAU), Math.sqrt(Math.random()) * radius * 0.9, between(0, TAU), radius * between(0.12, 0.5)];
    const [x, y] = [Math.cos(angle) * away, Math.sin(angle) * away];
    context.strokeStyle = `rgb(255 255 255 / ${between(0.1, 0.34).toFixed(2)})`;
    context.lineWidth = between(1, 3.4);
    context.beginPath();
    jaggedLine([x, y], [x + Math.cos(turn) * long, y + Math.sin(turn) * long], 8, long * 0.05).forEach((point) => context.lineTo(...point));
    context.stroke();
  }
  for (let drift = 0; drift < 30; drift += 1) {
    const [angle, away, size] = [between(0, TAU), radius * between(0.62, 1), radius * between(0.08, 0.24)];
    const [x, y] = [Math.cos(angle) * away, Math.sin(angle) * away];
    const snow = context.createRadialGradient(x, y, 0, x, y, size);
    snow.addColorStop(0, 'rgb(255 255 255 / 0.55)');
    snow.addColorStop(1, 'rgb(255 255 255 / 0)');
    context.fillStyle = snow;
    context.fillRect(x - size, y - size, size * 2, size * 2);
  }
}));

/** Ice that has just set: needles that have met in the middle. */
const freshOnce = once(() => paintTexture(512, (context, radius) => {
  context.fillStyle = 'rgb(150 206 236 / 0.5)';
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.lineCap = 'round';
  const needle = (x: number, y: number, angle: number, long: number, wide: number) => {
    context.strokeStyle = `rgb(244 252 255 / ${between(0.3, 0.75).toFixed(2)})`;
    context.lineWidth = wide;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * long, y + Math.sin(angle) * long);
    context.stroke();
    if (long < radius * 0.12) return;
    for (let twig = 1; twig < 6; twig += 1) {
      const share = twig / 6;
      for (const side of [-1, 1]) needle(x + Math.cos(angle) * long * share, y + Math.sin(angle) * long * share, angle + side * (TAU / 6), long * 0.3 * (1 - share * 0.6), wide * 0.55);
    }
  };
  for (let index = 0; index < 13; index += 1) {
    const angle = around(index, 13, 0.6);
    needle(Math.cos(angle) * radius, Math.sin(angle) * radius, angle + Math.PI + between(-0.35, 0.35), radius * between(0.6, 0.95), 4.4);
  }
  // It has no edge: it is the same ice.
  const edge = context.createRadialGradient(0, 0, radius * 0.66, 0, 0, radius);
  edge.addColorStop(0, '#000');
  edge.addColorStop(1, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = edge;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
}));

/** Never quite round: it is a pond, not a plate. */
const shoreOf = () => {
  const [one, two] = [between(0, TAU), between(0, TAU)];
  return Array.from({ length: 56 }, (_, index): [number, number] => {
    const angle = (index / 56) * TAU;
    const reach = LAKE * (0.9 + 0.055 * Math.sin(angle * 3 + one) + 0.045 * Math.sin(angle * 5 + two));
    return [Math.cos(angle) * reach, Math.sin(angle) * reach];
  });
};

export const thinIce: Triumph = (theatre) => {
  theatre.lasts(3.1);
  theatre.lead((seconds) => {
    const shiver = [FIRST, SECOND].reduce((sum, at) => sum + (seconds > at ? Math.exp(-6 * (seconds - at)) : 0), 0);
    const age = Math.max(0, seconds - GOES);
    // It goes straight down, comes back up for air, and that is when the ice takes it: the 1 is all that shows.
    const sunk = 1.76 * ease(age / 0.26) - 0.5 * envelope(age, [0.24, 0.42, 0.44, 0.62]) - 0.42 * ease((seconds - FREEZES + 0.15) / 0.4);
    return {
      lift: 0.5 * envelope(seconds, [0, 0.12, 0.14, 0.28]) - sunk, turn: Math.sin(seconds * 47) * 0.05 * shiver, x: Math.sin(seconds * 63) * 0.05 * shiver, size: 1 - 0.1 * ease(age / 0.6),
    };
  });
  theatre.strike({ at: FIRST, shake: 0.05 }, { at: SECOND, shake: 0.09 }, { at: GOES, shake: 0.16 });
  const shown = (seconds: number) => clamp01(seconds / 0.22);

  // Deep, and dark in the middle.
  const water = paintDisc(256, [[0, 'rgb(3 14 30 / 0.86)'], [0.5, 'rgb(6 30 56 / 0.86)'], [0.86, 'rgb(12 52 86 / 0.8)'], [0.93, 'rgb(20 70 104 / 0)'], [1, 'rgb(20 70 104 / 0)']]);
  theatre.sheet({ map: water, order: 1, z: 0.012 }, (seconds) => ({ width: LAKE * 1.98, opacity: shown(seconds) }));

  const broken = breakPlate(LAKE, shoreOf(), seeds(34, LAKE, { tight: 0.6 }), { wander: 0.1 });
  const floes = broken.pieces.map(({ middle }) => {
    const away = Math.hypot(middle.x, middle.y);
    const angle = Math.atan2(middle.y, middle.x);
    return {
      gives: clamp01((HOLE + 0.5 - away) / 0.5),
      drift: new Vector3(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(Math.max(between(0.5, 1) * clamp01(1.5 - away * 0.35), 1.7 - away)),
      axis: new Vector3(-Math.sin(angle), Math.cos(angle), between(-0.2, 0.2)).normalize(),
      tilt: between(0.3, 0.62),
      beat: between(5, 8),
      size: between(0.62, 0.84),
    };
  });
  const map = iceOnce();
  const ice = matterOf(theatre, {
    map, roughness: 0.1, metalness: 0.1, envMapIntensity: 0.75, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, transparent: true, depthWrite: false,
  });
  const lake = new Mesh(broken.geometry, ice);
  lake.frustumCulled = false;
  theatre.put(lake, { order: 2, z: 0.02 }, [broken.geometry, ice, map], (seconds) => {
    ice.opacity = shown(seconds);
    lake.scale.setScalar(0.88 + 0.12 * easeOut(seconds / 0.3));
    const age = seconds - GOES;
    // The new ice holds them where they are.
    const calm = 1 - ease((seconds - FREEZES) / (SETS - FREEZES));
    arrange(broken, (placement, index) => {
      const {
        gives, drift, axis, tilt, beat, size,
      } = floes[index];
      if (age <= 0 || !gives) return 1;
      const gone = easeOut(age / 0.55) * gives;
      const rocking = Math.exp(-1.6 * age) * tilt * Math.sin(age * beat + 0.6) + tilt * 0.22 * calm * Math.sin(age * beat * 0.5 + index);
      placement.aside.copy(drift).multiplyScalar(gone);
      placement.turned.setFromAxisAngle(axis, rocking * gives);
      return 1 - (1 - size) * gone;
    });
  });
  // It is heard before it is seen: three times, each further than the last.
  const seams = cracksOf(broken.polygons).map((line) => [...wanders(line, LAKE, 0.1), line[line.length - 1]]);
  const reaches = (seconds: number) => 0.3 * easeOut((seconds - SECOND) / 0.1) + 0.7 * easeOut((seconds - GOES + 0.04) / 0.14);
  /** Those that go with the hole. */
  const isTaken = ([[fromX, fromY]]: readonly (readonly [number, number])[]) => Math.hypot(fromX, fromY) < HOLE * 0.95;
  for (const [width, color, opacity, shift] of [[0.085, 0x0a2c4c, 0.55, -0.02], [0.05, 0xffffff, 0.95, 0.012]] as const) {
    theatre.strokes(seams.filter((seam) => !isTaken(seam)), {
      width, color, order: 3, z: 0.03,
    }, (seconds) => ({
      drawn: reaches(seconds), opacity: opacity * (1 - 0.45 * ease((seconds - FREEZES) / 0.6)), x: shift, y: -shift,
    }));
    theatre.strokes(seams.filter(isTaken), {
      width, color, order: 3, z: 0.03,
    }, (seconds) => ({
      drawn: 0.34 * easeOut((seconds - FIRST) / 0.1) + 0.66 * easeOut((seconds - SECOND) / 0.12), opacity: seconds < GOES ? opacity : 0, x: shift, y: -shift,
    }));
  }

  // Splash.
  addShockwave(theatre, {
    at: GOES + 0.1, light: '120 180 220', reach: 6, lasts: 0.7, strength: 0.35,
  });
  addSolids(theatre, 54, {
    geometry: new SphereGeometry(1, 8, 6),
    matter: matterOf(theatre, {
      color: 0xcfeaff, metalness: 0.5, roughness: 0.05, envMapIntensity: 2.4, transparent: true, opacity: 0.62,
    }),
    order: 5,
  }, (index) => {
    const [angle, speed, up, size] = [around(index, 54), between(0.8, 5.6), between(5, 12.5), between(0.04, 0.13)];
    return (drop, seconds) => {
      const age = seconds - GOES - 0.12;
      const high = 0.2 + up * age - 13 * age ** 2;
      if (age <= 0 || high < 0) return false;
      drop.position.set(Math.cos(angle) * (0.6 + speed * age), Math.sin(angle) * (0.6 + speed * age), high);
      drop.scale.set(size, size, size * 1.5);
      return true;
    };
  });
  const bubble = paintDisc(64, [[0, 'rgb(210 240 255 / 0.1)'], [0.7, 'rgb(210 240 255 / 0.2)'], [0.86, 'rgb(244 252 255 / 0.95)'], [1, 'rgb(244 252 255 / 0)']]);
  theatre.swarm(13, { map: bubble, order: 2, z: 0.016 }, (index) => {
    const [angle, away, size, start] = [index * 2.39996, between(0.1, 0.95), between(0.16, 0.34), GOES + 0.34 + index * 0.075];
    return (seconds) => {
      const age = (seconds - start) / 0.42;
      if (age <= 0 || age >= 1) return null;
      return { x: Math.cos(angle) * away + Math.sin(age * 9 + index) * 0.05, y: Math.sin(angle) * away, width: size * (0.3 + 0.9 * age) };
    };
  });

  // The hole closes, from its edge to the middle.
  const fresh = freshOnce();
  const [rim, turns] = [HOLE * 1.6, 48];
  const ring = new RingGeometry(0, rim, turns, 1);
  const [points, uvs] = [ring.getAttribute('position'), ring.getAttribute('uv')];
  const frozen = new Mesh(ring, matterOf(theatre, {
    map: fresh, roughness: 0.08, metalness: 0.1, envMapIntensity: 1, emissive: 0xffffff, emissiveMap: fresh, emissiveIntensity: 0.35, transparent: true, depthWrite: false,
  }));
  theatre.put(frozen, { order: 4, z: 0.034 }, [ring, frozen.material, fresh], (seconds) => {
    const closed = ease((seconds - FREEZES) / (SETS - FREEZES));
    frozen.visible = closed > 0;
    frozen.material.opacity = Math.min(1, closed * 3) * 0.92;
    for (let point = 0; point < points.count; point += 1) {
      const angle = ((point % (turns + 1)) / turns) * TAU;
      const reach = point <= turns ? rim * (1 - closed) * (0.86 + 0.14 * Math.sin(angle * 7)) : rim;
      const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      points.setXYZ(point, x, y, 0);
      uvs.setXY(point, x / rim / 2 + 0.5, y / rim / 2 + 0.5);
    }
    points.needsUpdate = true;
    uvs.needsUpdate = true;
  });
  addGlints(theatre, 9, { color: '#f0fbff', reach: [0.3, 4], from: SETS - 0.3 });
};
