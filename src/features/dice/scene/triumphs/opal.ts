import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, type Texture,
} from 'three';
import {
  between, easeOut, envelope, TAU,
} from '../criticalEffect';
import { once, paintTexture } from '../textures';
import {
  addGlints, addRays, paintEmblem, paintSpot,
} from './props';
import {
  fitted, STAGE,
  around, pop, type Theatre, type Triumph,
} from './theatre';

const STEPS = 56;
/** One behind the other, from the furthest to the nearest. */
const VEILS = [
  {
    hue: 0.92, high: 0.2, tall: 0.5, pace: 0.7, wave: 1.1,
  },
  {
    hue: 0.52, high: 0.02, tall: 0.46, pace: -0.9, wave: 1.5,
  },
  {
    hue: 0.76, high: -0.16, tall: 0.44, pace: 1.1, wave: 1.25,
  },
  {
    hue: 0.12, high: -0.32, tall: 0.36, pace: -1.3, wave: 1.7,
  },
];

/** Bright at its hem, and thinner and thinner up there. */
function paintVeil() {
  const texture = paintTexture(256, (context, radius) => {
    // Whole waves only: the picture follows itself across the view.
    const wave = Math.PI / radius;
    for (let column = -radius; column < radius; column += 1) {
      const shade = 0.6 + 0.4 * Math.sin(column * wave * 8) * Math.sin(column * wave * 3 + 1);
      const light = context.createLinearGradient(0, radius, 0, -radius);
      light.addColorStop(0, 'rgb(255 255 255 / 0)');
      light.addColorStop(0.08, `rgb(255 255 255 / ${shade})`);
      light.addColorStop(0.35, `rgb(255 255 255 / ${shade * 0.55})`);
      light.addColorStop(1, 'rgb(255 255 255 / 0)');
      context.fillStyle = light;
      context.fillRect(column, -radius, 1, radius * 2);
    }
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}

/** A strip across the view, which its waves pull up and down. */
function createStrip() {
  const uvs: number[] = [];
  const order: number[] = [];
  for (let step = 0; step <= STEPS; step += 1) {
    uvs.push((step / STEPS) * 3, 0, (step / STEPS) * 3, 1);
    if (step < STEPS) order.push(step * 2, step * 2 + 2, step * 2 + 1, step * 2 + 1, step * 2 + 2, step * 2 + 3);
  }
  const geometry = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(new Float32Array((STEPS + 1) * 6), 3))
    .setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(order);
  return geometry;
}

/** Every colour in turn, as on a soap bubble. */
const paintPrism = () => paintTexture(512, (context, radius) => {
  const steps = 90;
  for (let step = 0; step < steps; step += 1) {
    context.strokeStyle = `hsl(${(step / steps) * 720} 95% 74%)`;
    context.lineWidth = radius * 0.1;
    context.beginPath();
    context.arc(0, 0, radius * 0.86, (step / steps) * TAU, ((step + 1.4) / steps) * TAU);
    context.stroke();
  }
  // Soft on both sides.
  const edge = context.createRadialGradient(0, 0, radius * 0.7, 0, 0, radius);
  edge.addColorStop(0, 'transparent');
  edge.addColorStop(0.5, '#000');
  edge.addColorStop(1, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = edge;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
});
const [prismOnce, veilOnce] = [once(paintPrism), once(paintVeil)];
const FIRES = ['255 74 160', '60 176 255', '160 84 255', '60 236 160', '255 176 50'];

interface Drape {
  /** How much of its height it has, and how far it has come down, as a share of the view. */
  rise: number;
  fallen?: number;
  opacity: number;
  color: [hue: number, saturation: number, lightness: number];
}

/** The veils of the northern lights, that hang around the die. `speed` is how fast they move. */
export function addVeils(theatre: Theatre, drape: (seconds: number, veil: (typeof VEILS)[number]) => Drape, speed = 1) {
  VEILS.forEach((veil, index) => {
    const {
      high, tall, pace, wave,
    } = veil;
    const strip = createStrip();
    const points = strip.getAttribute('position');
    theatre.shape(strip, {
      map: veilOnce(), additive: true, order: 1, z: 0.01 + index * 0.004,
    }, (seconds, span) => {
      const width = fitted(STAGE + 1, span);
      const height = width * 0.82;
      const {
        rise, fallen = 0, opacity, color,
      } = drape(seconds, veil);
      const time = seconds * speed;
      for (let step = 0; step <= STEPS; step += 1) {
        const share = step / STEPS - 0.5;
        const swing = Math.sin(share * TAU * wave + time * pace * 2.2 + index) * 0.09 + Math.sin(share * TAU * wave * 2.3 - time * pace * 1.6) * 0.035;
        // They come to nothing on both sides.
        const full = Math.sqrt(Math.max(0, 1 - (share * 2) ** 2));
        const foot = (high + swing - fallen) * height;
        points.setXY(step * 2, share * width, foot);
        points.setXY(step * 2 + 1, share * width + swing * 5 * full, foot + tall * height * rise * full * (0.75 + swing * 2.2));
      }
      points.needsUpdate = true;
      return { opacity, color };
    });
  });
}

/** The die opens like an eye of light, and somebody has walked around it. */
export const opal: Triumph = (theatre) => {
  // Its fire: beams of every colour, a heart that changes, and rings that leave one after the other.
  addRays(theatre, FIRES, 1.05);
  const heart = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map: paintSpot('255 255 255', 0.22), transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending,
  }));
  theatre.put(heart, { order: 2, z: 0.03 }, [heart.geometry, heart.material, heart.material.map as Texture], (seconds) => {
    heart.scale.setScalar(5.6 + Math.sin(seconds * 4.2) * 0.7);
    heart.material.color.setHSL((0.86 + seconds * 0.24) % 1, 0.95, 0.52);
    heart.material.opacity = 0.8 * envelope(seconds, [0, 0.2, 2.5, 3.3]);
    heart.visible = heart.material.opacity > 0.01;
  });
  const prism = prismOnce();
  [0.12, 0.62, 1.12, 1.62].forEach((start, index) => theatre.sheet({
    map: prism, additive: true, order: 3, z: 0.05,
  }, (seconds) => {
    const progress = (seconds - start) / 1.35;
    return progress > 0 && progress < 1 ? { width: 2 + 15 * easeOut(progress), turn: seconds * (index % 2 ? 0.8 : -0.8), opacity: 0.8 * (1 - progress) ** 1.3 } : null;
  }));
  theatre.swarm(46, {
    colors: [0xffb8da, 0xb0e8ff, 0xdcc4ff, 0xc0ffe2, 0xffe8b8], map: paintSpot('255 255 255', 0.3), additive: true, order: 5, z: 1.7,
  }, (index) => {
    const [angle, speed, size, turn, start] = [around(index, 46), between(1.4, 4.2), between(0.12, 0.42), between(0.4, 1.1), (index % 12) * 0.12];
    return (seconds) => {
      const age = seconds - start;
      const left = envelope(age, [0, 0.2, 1, 2]);
      const away = 0.8 + speed * age;
      return left ? { x: Math.cos(angle + turn * age) * away, y: Math.sin(angle + turn * age) * away, width: size * left } : null;
    };
  });
  addVeils(theatre, (seconds, { hue }) => ({
    rise: envelope(seconds, [0, 1.1, 8, 9]), opacity: 0.85 * envelope(seconds, [0.05, 0.6, 2.4, 3.3]), color: [(hue + seconds * 0.07) % 1, 0.95, 0.6],
  }));

  const paws = 9;
  theatre.swarm(paws, { map: paintEmblem('opal', '#ffffff'), colors: [0xffd9ec, 0xd6f4ff, 0xe6dcff], order: 5 }, (index) => {
    // Left, right, left: around the die, and away.
    const angle = TAU * 0.62 - (index / paws) * TAU * 0.92;
    const reach = 2.35 + index * 0.13 + (index % 2 ? 0.24 : -0.24);
    return (seconds) => ({
      x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, turn: angle + Math.PI, width: 0.78 * pop((seconds - 0.35 - index * 0.14) / 0.18),
    });
  }, (seconds) => 1 - envelope(seconds, [2.4, 3.2, 8, 9]));
  addGlints(theatre, 24, { color: '#ffffff', reach: [1.3, 6] });
};
