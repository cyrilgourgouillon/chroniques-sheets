import {
  Color, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { largeCoronaOnce } from '../corona';
import { CAMERA_HEIGHT } from '../diceStage';
import { once, paintDisc, paintTexture } from '../textures';
import { paintGlint, paintSpot } from './props';
import {
  around, type Pose, type Span, type Theatre,
} from './theatre';

/** From 0 to 1, slow at both ends. */
export const ease = (share: number) => {
  const way = clamp01(share);
  return way * way * (3 - 2 * way);
};

/** Its light, as shares of its radius: a disc that reddens at its edge, then nothing. */
const sunOnce = once(() => paintTexture(512, (context, radius) => {
  const light = context.createRadialGradient(0, 0, 0, 0, 0, radius * 0.985);
  ([[0, '#fffef6'], [0.5, '#fff3bd'], [0.78, '#ffd159'], [0.93, '#ff9a1f'], [0.985, '#f2660c'], [1, 'rgb(240 90 10 / 0)']] as const).forEach(([place, tone]) => light.addColorStop(place, tone));
  context.fillStyle = light;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.beginPath();
  context.arc(0, 0, radius * 0.94, 0, TAU);
  context.clip();
  for (let grain = 0; grain < 700; grain += 1) {
    const [angle, away] = [between(0, TAU), Math.sqrt(Math.random()) * radius];
    context.fillStyle = grain % 2 ? 'rgb(255 255 236 / 0.13)' : 'rgb(214 84 0 / 0.07)';
    context.beginPath();
    context.arc(Math.cos(angle) * away, Math.sin(angle) * away, between(3, 13), 0, TAU);
    context.fill();
  }
}));

/** Black, with an edge soft enough not to look cut out. */
const shadeOnce = once(() => paintDisc(512, [[0, '#000'], [0.982, '#000'], [1, 'rgb(0 0 0 / 0)']]));

/** Full, as it rises over the trees: its seas, its craters, and the rays of the youngest of them. */
const fullMoonOnce = once(() => paintTexture(512, (context, radius) => {
  context.beginPath();
  context.arc(0, 0, radius * 0.985, 0, TAU);
  context.clip();
  const ground = context.createRadialGradient(-radius * 0.25, -radius * 0.3, radius * 0.1, 0, 0, radius);
  ([[0, '#fffdf2'], [0.6, '#e6e1d2'], [0.92, '#b9b4aa'], [1, '#8d8a86']] as const).forEach(([place, tone]) => ground.addColorStop(place, tone));
  context.fillStyle = ground;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  const spot = (x: number, y: number, size: number, tone: string) => {
    const soft = context.createRadialGradient(x * radius, y * radius, size * radius * 0.35, x * radius, y * radius, size * radius);
    soft.addColorStop(0, `rgb(${tone})`);
    soft.addColorStop(1, `rgb(${tone.split(' / ')[0]} / 0)`);
    context.fillStyle = soft;
    context.fillRect((x - size) * radius, (y - size) * radius, size * 2 * radius, size * 2 * radius);
  };
  for (const [x, y, size] of [[-0.34, -0.42, 0.36], [0.12, -0.36, 0.26], [0.36, -0.12, 0.28], [-0.52, 0.04, 0.42], [-0.2, 0.3, 0.26], [0.56, -0.38, 0.17], [0.52, 0.16, 0.2], [-0.62, 0.34, 0.2]] as const) spot(x, y, size, '92 90 98 / 0.55');
  for (let crater = 0; crater < 110; crater += 1) {
    const [angle, away, size] = [between(0, TAU), Math.sqrt(Math.random()) * 0.93, between(0.012, 0.05)];
    const [x, y] = [Math.cos(angle) * away, Math.sin(angle) * away];
    spot(x, y, size, '70 68 78 / 0.5');
    spot(x + size * 0.3, y + size * 0.3, size * 0.8, '255 253 242 / 0.5');
  }
  context.globalCompositeOperation = 'lighter';
  for (const [x, y] of [[-0.12, 0.66], [-0.44, -0.08]]) {
    for (let ray = 0; ray < 22; ray += 1) {
      const [angle, long] = [(ray / 22) * TAU + between(-0.1, 0.1), between(0.15, 0.6)];
      context.strokeStyle = 'rgb(255 252 236 / 0.09)';
      context.lineWidth = radius * between(0.008, 0.03);
      context.beginPath();
      context.moveTo(x * radius, y * radius);
      context.lineTo((x + Math.cos(angle) * long) * radius, (y + Math.sin(angle) * long) * radius);
      context.stroke();
    }
  }
}));

/** The stars that daylight was hiding. */
export function addStars({ swarm }: Theatre, count: number, light: (seconds: number) => number) {
  swarm(count, {
    map: paintSpot('236 240 255', 0.32), additive: true, isWide: true, order: 0, z: 0.004,
  }, () => {
    const [left, top, size, pace] = [between(-0.5, 0.5), between(-0.5, 0.5), between(0.06, 0.24), between(2, 6)];
    return (seconds, { width, height }) => ({ x: left * width, y: top * height, width: size * (0.72 + Math.sin(seconds * pace + left * 40) * 0.28) });
  }, light);
}

interface Course {
  /** The size of the sun, in die radii. The moon is only a little larger. */
  size: number;
  /** Where the moon is from the middle of the sun, as shares of the size of the sun. Null when it is not there. */
  moonAt: (seconds: number) => readonly [x: number, y: number] | null;
  sunlight: (seconds: number) => number;
  corona: (seconds: number) => number;
  /** When the last ray goes through a valley of the moon, and from which side. */
  sparks: readonly (readonly [at: number, angle: number])[];
  /** Its light goes to the edges of the page. */
  isGrand?: boolean;
  /** Something else plays the sun and the moon: only their light is left, behind it. */
  isPlayed?: boolean;
}

/** How far the streamers go, in sizes of the sun. */
const REACH = 3.3;
/** Above a die at rest. */
const OVER = 2.2;

/** By how much something at this height has to give way, to be seen where it would be on the table. */
export const lowered = (z: number, { width, height }: Span) => 1 - z / (Math.max(width, height) * CAMERA_HEIGHT);

/** The moon goes past the sun. As long as a ray of it is left, one cannot see what surrounds it. */
export function playEclipse(theatre: Theatre, {
  size, moonAt, sunlight, corona, sparks, isGrand = false, isPlayed = false,
}: Course) {
  const { sheet } = theatre;
  sheet({
    map: paintSpot('255 176 74', 0.16), additive: true, order: 0, z: 0.005,
  }, (seconds) => ({ width: size * 3.6, opacity: sunlight(seconds) * 0.75 }));
  const crown = largeCoronaOnce();
  const layers: [scale: number, turn: number, share: number, color: number][] = [[1, 0.035, 0.66, 0xf0eeff], [0.8, -0.06, 0.42, 0xffdcae], [1.26, 0.022, 0.42, 0xb4c4ff]];
  if (isGrand) layers.splice(1, 1, [2.9, -0.016, 0.34, 0xd8d8f4]);
  for (const [scale, turn, share, color] of layers) {
    sheet({
      map: crown, color, additive: true, order: 1, z: 0.008,
    }, (seconds) => {
      const lit = corona(seconds);
      return lit > 0 ? {
        width: size * REACH * scale * (0.72 + 0.28 * easeOut(lit)) * (1 + 0.018 * Math.sin(seconds * 2.6 + scale * 9)), turn: scale * 2 + seconds * turn * TAU * 0.4, opacity: lit * share,
      } : null;
    });
  }
  if (!isPlayed) sheet({ map: sunOnce(), order: 2, z: 0.012 }, (seconds) => ({ width: size, opacity: clamp01(sunlight(seconds) * 1.6) }));
  // Over the die, which is the heart of the sun. Whatever is around the moon goes up with it.
  const up = isPlayed ? 0 : OVER;
  const raised = (pose: Pose, span: Span): Pose => {
    const share = lowered(up, span);
    return {
      ...pose, x: (theatre.x + (pose.x ?? 0)) * share - theatre.x, y: (theatre.y + (pose.y ?? 0)) * share - theatre.y, width: (pose.width ?? 1) * share,
    };
  };
  sheet({ map: shadeOnce(), order: 3, z: up + 0.016 }, (seconds, span) => {
    const place = moonAt(seconds);
    // Black on a dark sky: it is only seen once it hides something.
    return place ? raised({
      x: place[0] * size, y: place[1] * size, width: size * 1.035, opacity: clamp01((1.02 - Math.hypot(...place)) * 6),
    }, span) : null;
  });
  // What burns on the edge of the sun, thin and pink, for as long as nothing dazzles.
  const flames = paintDisc(512, [[0.93, 'rgb(255 70 110 / 0)'], [0.962, 'rgb(255 96 120 / 0.95)'], [0.982, 'rgb(255 170 160 / 0.5)'], [1, 'rgb(255 120 130 / 0)']]);
  sheet({
    map: flames, additive: true, order: 4, z: up + 0.018,
  }, (seconds, span) => raised({ width: size * 1.075, opacity: 0.85 * corona(seconds) }, span));

  const star = paintGlint('#ffffff');
  const flare = paintSpot('255 246 224', 0.12);
  sparks.forEach(([at, angle]) => {
    const [x, y] = [Math.cos(angle) * size * 0.5, Math.sin(angle) * size * 0.5];
    const bright = (seconds: number) => envelope(seconds, [at - 0.2, at, at + 0.06, at + 0.5]);
    for (const [map, width, turn, order] of [[flare, 0.95, 0, 7], [star, 1.5, 0, 8], [star, 0.7, TAU / 8, 8]] as const) {
      sheet({
        map, additive: true, order, z: up + 0.03,
      }, (seconds, span) => {
        const lit = bright(seconds);
        return lit > 0 ? raised({
          x, y, turn: turn + (seconds - at) * 0.3, width: size * width * (0.35 + 0.65 * lit), opacity: lit,
        }, span) : null;
      });
    }
  });
  // The last rays, each between two mountains.
  const beads = sparks.length * 9;
  theatre.swarm(beads, {
    map: flare, additive: true, order: 6, z: up + 0.024,
  }, (index) => {
    const [at, angle] = sparks[index % sparks.length];
    const rank = Math.floor(index / sparks.length);
    const own = angle + (rank - 4) * 0.13;
    const start = at - 0.24 + Math.abs(rank - 4) * -0.03;
    return (seconds, span) => {
      const lit = envelope(seconds, [start - 0.1, start, start + 0.08, start + 0.24]);
      return lit ? raised({ x: Math.cos(own) * size * 0.505, y: Math.sin(own) * size * 0.505, width: size * 0.13 * lit * (1 - Math.abs(rank - 4) * 0.09) }, span) : null;
    };
  });
}

/** The full moon, in the light that is given to it. */
export function addMoon(theatre: Theatre, { width, light, tint }: { width: number; light: (seconds: number) => number; tint: (seconds: number, color: Color) => void }) {
  const map = fullMoonOnce();
  const moon = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map, transparent: true, depthWrite: false, toneMapped: false,
  }));
  theatre.put(moon, { order: 1, z: 0.012 }, [moon.geometry, moon.material, map], (seconds, span) => {
    const lit = light(seconds);
    moon.visible = lit > 0;
    moon.material.opacity = lit;
    tint(seconds, moon.material.color);
    moon.scale.setScalar(Math.min(width, span.width * 0.92, span.height * 0.92) * (0.94 + 0.06 * ease(seconds / 1.2)));
  });
}

const BATS_FLY = 2.4;
/** Drawn with the wings spread. */
const paintBat = () => paintTexture(128, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  context.fillStyle = '#050106';
  context.beginPath();
  ([[0, -14], [7, -28], [11, -14], [30, -26], [62, -30], [98, -8], [74, -6], [66, 14], [46, 2], [34, 20], [18, 8], [0, 30], [-18, 8], [-34, 20], [-46, 2], [-66, 14], [-74, -6], [-98, -8], [-62, -30], [-30, -26], [-11, -14], [-7, -28]] as const).forEach(([x, y]) => context.lineTo(x, y));
  context.fill();
});

/** They cross the moon, and beat their wings. */
export function addBats({ swarm }: Theatre, count: number, from: number) {
  swarm(count, { map: paintBat(), order: 5, z: 0.03 }, (index) => {
    const [high, size, pace, late, sway] = [between(-2.4, 2.8), between(0.5, 1.15), between(13, 20), (index / count) * 0.5 + between(0, 0.15), between(0, TAU)];
    const way = index % 3 ? 1 : -1;
    return (seconds) => {
      const age = (seconds - from - late) / (BATS_FLY - late * 0.6);
      if (age <= 0 || age >= 1) return null;
      const shown = envelope(age, [0, 0.12, 0.82, 1]);
      return {
        x: way * (age * 13 - 6.5), y: high + Math.sin(sway + age * 9) * 0.5 + age * 0.9, turn: way * 0.12 + Math.sin(sway + age * 9) * 0.12, width: size * shown, height: size * shown * (0.45 + 0.55 * Math.abs(Math.sin(seconds * pace + sway))),
      };
    };
  });
}

/** Specks that hang in the light, and drift down. */
export function addAsh({ swarm }: Theatre, count: number, colors: number[], light: (seconds: number) => number) {
  swarm(count, {
    map: paintSpot('255 255 255', 0.3), colors, additive: true, order: 6, z: 0.6,
  }, (index) => {
    const [angle, away, size, fall, sway] = [around(index, count), between(1.2, 6.4), between(0.07, 0.22), between(0.3, 1.1), between(0, TAU)];
    return (seconds) => ({ x: Math.cos(angle) * away + Math.sin(sway + seconds * 1.6) * 0.3, y: Math.sin(angle) * away + 1.2 - fall * seconds, width: size * (0.7 + 0.3 * Math.sin(seconds * 4 + sway)) });
  }, light);
}
