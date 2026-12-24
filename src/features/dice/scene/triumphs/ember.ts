import {
  Color, Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { jaggedLine, type Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { tinted } from '../tinted';
import { addShockwave } from './decor';
import { addSparks, paintSpot } from './props';
import { CLOUDS, createPainting, FIRE } from './shaders';
import { addSolids } from './solids';
import {
  around, thrown, type Theatre, type Triumph,
} from './theatre';

/** The die falls back, the ground gives way, and everything that was under it comes out. */
const [BURSTS, COOLS] = [0.6, 2.35];
/** How far the fire is computed, in die radii. */
const REACH = 6;

/** Fire that leaves the die in every direction, behind the front of the blast. */
const FLAMES = /* glsl */`
uniform float uTime, uPower, uFront, uBlast, uSpirit;
varying vec2 vUv;
${CLOUDS}
${FIRE}
void main() {
  vec2 place = (vUv - .5) * ${(REACH * 2).toFixed(1)};
  float away = length(place);
  // Nothing is worked out where nothing burns: each point has a cost.
  float tall = .9 + uPower * 3.7;
  bool isFlame = away < tall, isFront = uBlast > .02 && abs(away - uFront) < 1.7;
  if (away > ${REACH.toFixed(1)} || (!isFlame && !isFront)) discard;
  vec2 heading = place / max(away, .001);
  // The same direction gives the same tongue, which its own way out keeps stretching.
  float tongues = clouds(vec3(heading * 4.6, away * .55 - uTime * 2.3));
  float curls = clouds(vec3(place * 1.9 - heading * uTime * 3.6, uTime * 1.4));
  float heat = 0.;
  if (isFlame) {
    float room = uPower * (2.7 + .8 * heading.y);
    heat = .9 - (away - .86) / max(room, .05) + (tongues - .47) * 2.7 + (curls - .47) * 1.2;
    heat *= smoothstep(tall, tall * .6, away) * min(1., uPower * 1.6);
  }
  if (isFront) {
    float off = (away - uFront - (tongues - .5) * 2.) / .8;
    heat = max(heat, uBlast * exp(-off * off) * (.75 + (curls - .4) * 1.6));
  }
  gl_FragColor = fire(clamp(heat * smoothstep(${REACH.toFixed(1)}, ${(REACH - 0.9).toFixed(1)}, away), 0., 1.05));
  // What burns souls has their colour.
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(.52, .46, .0)), dot(gl_FragColor.rgb, vec3(.0, .16, .55)), dot(gl_FragColor.rgb, vec3(.12, .26, .42))), uSpirit);
}`;

/** The ground, broken from the die outwards, and what shines through. */
const paintLava = () => paintTexture(1024, (context, radius) => {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  const cracks: { line: Point[]; wide: number }[] = [];
  const crack = (from: Point, angle: number, long: number, wide: number) => {
    const line = jaggedLine(from, [from[0] + Math.cos(angle) * long, from[1] + Math.sin(angle) * long], 9, long * 0.055);
    cracks.push({ line, wide });
    if (wide > 0.012) [3, 5, 7].forEach((step) => crack(line[step], angle + between(0.35, 0.95) * (Math.random() > 0.5 ? 1 : -1), long * between(0.28, 0.5), wide * 0.5));
  };
  for (let index = 0; index < 12; index += 1) {
    const angle = around(index, 12, 0.7);
    crack([Math.cos(angle) * 0.1, Math.sin(angle) * 0.1], angle, between(0.6, 0.86), 0.024);
  }
  for (const [share, color, blur] of [[2.6, 'rgb(150 22 0 / 0.55)', 0.05], [1.3, 'rgb(255 86 10 / 0.9)', 0.02], [0.5, 'rgb(255 226 130)', 0]] as const) {
    context.strokeStyle = color;
    context.shadowColor = 'rgb(255 60 0)';
    context.shadowBlur = radius * blur;
    cracks.forEach(({ line, wide }) => line.slice(1).forEach(([x, y], step) => {
      context.lineWidth = radius * wide * share * (1 - (step / line.length) * 0.8);
      context.beginPath();
      context.moveTo(line[step][0] * radius, line[step][1] * radius);
      context.lineTo(x * radius, y * radius);
      context.stroke();
    }));
  }
});
const lavaOnce = once(paintLava);

/** What shines through the broken ground. `glow` gives its colour to the given one, and says how wide it is. */
export function addLava(theatre: Theatre, glow: (seconds: number, color: Color) => { width: number; opacity: number } | null) {
  const lava = lavaOnce();
  const ground = new Mesh(new PlaneGeometry(1, 1), tinted(new MeshBasicMaterial({
    map: lava, transparent: true, depthWrite: false, toneMapped: false,
  })));
  theatre.put(ground, { order: 1, z: 0.01 }, [ground.geometry, ground.material, lava], (seconds) => {
    const pose = glow(seconds, ground.material.color);
    ground.visible = pose !== null;
    if (!pose) return;
    ground.scale.setScalar(pose.width);
    ground.material.opacity = pose.opacity;
  });
}

/** Fire around the die: how strong it is, how far the front of the blast has gone, and what is left of the blast. That of the spirits is as red as blood. */
export function addFlames(theatre: Theatre, burn: (seconds: number) => { power: number; front?: number; blast?: number }, isSpirit = false) {
  const uniforms = {
    uTime: { value: 0 }, uPower: { value: 0 }, uFront: { value: 0 }, uBlast: { value: 0 }, uSpirit: { value: isSpirit ? 1 : 0 },
  };
  const flames = new Mesh(new PlaneGeometry(REACH * 2, REACH * 2), createPainting(FLAMES, uniforms));
  theatre.put(flames, { order: 2, z: 0.05 }, [flames.geometry, flames.material], (seconds) => {
    const { power, front = 0, blast = 0 } = burn(seconds);
    uniforms.uTime.value = seconds;
    uniforms.uFront.value = front;
    uniforms.uBlast.value = blast;
    uniforms.uPower.value = power;
    flames.visible = power > 0.01;
  });
}

export const ember: Triumph = (theatre) => {
  const { swarm } = theatre;
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / BURSTS);
    return { lift: 4 * progress * (1 - progress) * 3.2, turn: TAU * easeOut(seconds / 0.9) };
  });
  theatre.strike({ at: BURSTS, shake: 0.26 });
  addShockwave(theatre, {
    at: BURSTS, light: '255 176 90', reach: 30, lasts: 0.6,
  });
  // A single flash, softened: repeated ones are unsafe for photosensitive players.
  theatre.sheet({
    map: paintSpot('255 200 120', 0.25), additive: true, order: 5, z: 0.5,
  }, (seconds) => (seconds > BURSTS && seconds < BURSTS + 0.4 ? { width: 20, opacity: 0.7 * (1 - (seconds - BURSTS) / 0.4) ** 2 } : null));

  const [hot, cold] = [new Color(1.5, 1.35, 1.1), new Color(0.75, 0.16, 0.05)];
  addLava(theatre, (seconds, heat) => {
    const age = seconds - BURSTS;
    // It cools down as it is looked at, and still breathes.
    heat.lerpColors(hot, cold, clamp01(age / 1.9)).multiplyScalar(1 + 0.12 * Math.sin(seconds * 8));
    return age > 0 && seconds < 3.36 ? { width: 11.5 * (0.35 + 0.65 * easeOut(age / 0.28)), opacity: 1 - clamp01((seconds - COOLS - 0.25) / 0.72) } : null;
  });
  addFlames(theatre, (seconds) => {
    const age = seconds - BURSTS;
    return {
      front: 0.8 + 6.2 * easeOut(age / 0.75),
      blast: age > 0 ? 1.5 * (1 - clamp01(age / 0.7)) ** 1.2 : 0,
      // It blazes up, settles, and goes out from the outside in.
      power: age < 0 ? 0.14 * clamp01(seconds / 0.3) : (0.78 + 0.5 * Math.exp(-3.4 * age)) * easeOut(age / 0.14) * (1 - clamp01((seconds - COOLS) / 0.95)),
    };
  });

  // Pieces of the ground, still burning.
  const rocks = Array.from({ length: 26 }, (_, index) => ({
    angle: around(index, 26), speed: between(5, 14), up: between(7, 17), size: between(0.13, 0.36), spin: between(3, 11),
  }));
  const placeOf = (index: number, age: number) => {
    const { angle, speed, up } = rocks[index];
    return { ...thrown({ angle, speed, drag: 1.1 }, age), z: 0.4 + up * age - 10.5 * age ** 2 };
  };
  const rock = new IcosahedronGeometry(1, 0);
  // Some of its sides are still red, the others are only stone.
  const sides = Array.from({ length: rock.getAttribute('position').count / 3 }, (_, side) => (side % 3 ? [0.1, 0.055, 0.045] : [1.5, 0.3, 0.05]));
  rock.setAttribute('color', new Float32BufferAttribute(sides.flatMap((side) => [...side, ...side, ...side]), 3));
  addSolids(theatre, rocks.length, {
    geometry: rock, matter: tinted(new MeshBasicMaterial({ vertexColors: true, toneMapped: false })), order: 3,
  }, (index) => (piece, seconds) => {
    const { x, y, z } = placeOf(index, Math.max(0, seconds - BURSTS));
    if (seconds < BURSTS || z < 0) return false;
    const { size, spin } = rocks[index];
    piece.position.set(x, y, z);
    piece.rotation.set(spin * seconds, index, spin * 0.7 * seconds);
    piece.scale.set(size, size * 0.8, size * 1.15);
    return true;
  });
  const trail = 5;
  swarm(rocks.length * trail, {
    colors: [0xffd890, 0xff9a3a, 0xff6a1c, 0xe8400c, 0xb02a06], map: paintSpot('255 255 255', 0.3), additive: true, order: 4, z: 0,
  }, (index) => {
    const [own, rank] = [Math.floor(index / trail), index % trail];
    return (seconds) => {
      const age = seconds - BURSTS - rank * 0.035;
      if (age <= 0) return null;
      const { x, y, z } = placeOf(own, age);
      return z > 0 ? {
        x, y, z, width: rocks[own].size * (3.6 - rank * 0.5),
      } : null;
    };
  });
  addSparks(theatre, 120, [0xfff0b0, 0xffa63c, 0xff5a1c], BURSTS);
  // What flies off a fire at night.
  swarm(70, {
    colors: [0xffd27a, 0xff8a2c, 0xff4d1a], map: paintSpot('255 255 255', 0.35), additive: true, order: 5,
  }, (index) => {
    const [side, speed, sway, size] = [between(-4.2, 4.2), between(1.9, 4.8), between(0, TAU), between(0.1, 0.3)];
    const start = BURSTS + (index / 70) * 1.4;
    return (seconds) => {
      const age = seconds - start;
      const left = envelope(age, [0, 0.12, 0.6, 1.3]);
      return left ? {
        x: side * (0.6 + age * 0.4) + Math.sin(sway + age * 4) * 0.34, y: speed * age - 0.8, width: size * left,
      } : null;
    };
  });
};
