import {
  Mesh, Quaternion, TetrahedronGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import { addShockwave } from '../triumphs/decor';
import { arrange, breakDie, skinOf } from '../triumphs/pieces';
import { addSolids, matterOf } from '../triumphs/solids';
import { around, thrown, type Triumph } from '../triumphs/theatre';
import { addPuff, tossed } from './mishaps';

/** It was old, and it was only bone. In a thousand pieces, counted. */
const BREAKS = 0.55;
const THOUSAND = 1000;
const [FLAT, OVER] = [new Vector3(0, 0, 1), new Vector3(1, 0, 0)];

/** Thrown away, it slides a little once it has fallen. */
const slid = (speed: number, angle: number, age: number, landed: number) => {
  const { x, y } = thrown({ angle, speed, drag: 1.1 }, age - landed);
  const more = speed * 0.07 * (1 - Math.exp(-7 * landed));
  return [x + Math.cos(angle) * more, y + Math.sin(angle) * more] as const;
};

export const toDust: Triumph = (theatre) => {
  const { body, x, y } = theatre;
  theatre.lasts(2.8);
  const [die, broken] = [skinOf(body), breakDie(body, ({ z }) => (z > 0.7 ? 1 : 3))];
  if (!die || !broken) return;
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / BREAKS);
    return { lift: 4 * progress * (1 - progress) * 3, turn: TAU * easeOut(seconds / BREAKS), isGone: seconds >= BREAKS };
  });
  theatre.strike({ at: BREAKS, shake: 0.2 });
  addShockwave(theatre, {
    at: BREAKS, light: '236 220 190', reach: 20, lasts: 0.5, strength: 0.6,
  });

  const height = body.position.z;
  // The face that was read: it goes up, spins, and lies down where everybody can see it.
  const top = broken.pieces.reduce((best, { middle }, index) => (middle.z > broken.pieces[best].middle.z ? index : best), 0);
  const flights = broken.pieces.map(({ middle }) => ({
    angle: Math.atan2(middle.y, middle.x) + between(-0.4, 0.4),
    speed: between(1.6, 6.4),
    up: between(2.5, 8.5),
    axis: new Vector3(between(-1, 1), between(-1, 1), between(-0.4, 0.4)).normalize(),
    spin: between(4, 12) * (Math.random() < 0.5 ? 1 : -1),
    // Each of them ends flat, on one of its sides.
    lying: new Quaternion().setFromAxisAngle(FLAT, between(0, TAU)).multiply(new Quaternion().setFromUnitVectors(middle.clone().normalize(), FLAT)),
  }));
  const marrow = matterOf(theatre, { color: 0xd9c39a, roughness: 0.85, envMapIntensity: 0.8 });
  const shards = new Mesh(broken.geometry, [die.material[0], marrow]);
  shards.frustumCulled = false;
  theatre.put(shards, { order: 3 }, [broken.geometry, marrow], (seconds) => {
    const age = seconds - BREAKS;
    shards.visible = age >= 0;
    if (!shards.visible) return;
    shards.position.set(x, y, height);
    arrange(broken, (placement, index) => {
      const { aside, turned } = placement;
      const { middle } = broken.pieces[index];
      if (index === top) {
        const { high, flown, landed } = tossed({
          up: 9.4, from: height + middle.z, rest: 0.14, bounce: 0.2,
        }, age);
        aside.set(0, 0, high - height - middle.z);
        turned.setFromAxisAngle(OVER, (1 - flown) * TAU * 3 + Math.sin(landed * 40) * 0.12 * Math.exp(-7 * landed) * (landed ? 1 : 0));
        return;
      }
      const {
        angle, speed, up, axis, spin, lying,
      } = flights[index];
      const { high, landed } = tossed({ up, from: height + middle.z, rest: 0.13 }, age);
      const [left, down] = slid(speed, angle, age, landed);
      aside.set(left, down, high - height - middle.z);
      const tumbling = Math.exp(-9 * landed);
      turned.setFromAxisAngle(axis, spin * (age - landed)).slerp(lying, landed ? 1 - tumbling : 0);
    });
  });

  // The rest of the thousand.
  addSolids(theatre, THOUSAND - broken.pieces.length, {
    geometry: new TetrahedronGeometry(1), matter: matterOf(theatre, { roughness: 0.7, envMapIntensity: 0.9, flatShading: true }), colors: [0xf6ead0, 0xe4d0a6, 0xcdb486, 0xfff8e6, 0xb0936a], order: 2,
  }, (index) => {
    const [angle, speed, up, spin, over] = [between(0, TAU), 0.5 + 9.5 * Math.random() ** 1.5, between(1, 10), between(4, 16), between(-9, 9)];
    const size = index % 9 ? between(0.025, 0.075) : between(0.09, 0.17);
    const [long, thin] = [between(0.8, 2.2), between(0.45, 1)];
    return (piece, seconds) => {
      const age = seconds - BREAKS;
      if (age <= 0) return false;
      const { high, landed } = tossed({
        up, from: 0.8, rest: size * 0.5, bounce: 0.24,
      }, age);
      const [left, down] = slid(speed, angle, age, landed);
      const turning = age - landed + (1 - Math.exp(-6 * landed)) * 0.12;
      piece.position.set(left, down, high);
      piece.rotation.set(index + spin * turning, index * 2 + over * turning, index * 3);
      piece.scale.set(size * long, size, size * thin);
      return true;
    };
  });
  addPuff(theatre, 20, {
    at: BREAKS, colors: [0xe6d6b4, 0xcdb88e, 0xf4ead2], reach: [1.6, 5.2], size: [1.8, 3.8], strength: 0.62, lasts: 1.7,
  });
  // What still floats, for a while.
  theatre.swarm(40, { colors: [0xf4e6c4, 0xd8c294], order: 5, z: 1.4 }, (index) => {
    const [angle, away, size, sway] = [around(index, 40), between(1, 5.5), between(0.03, 0.07), between(0, TAU)];
    return (seconds) => {
      const age = seconds - BREAKS - 0.1;
      const left = clamp01(age / 0.3) * (1 - clamp01((age - 1.1) / 1));
      return left > 0 ? {
        x: Math.cos(angle) * away * easeOut(age / 0.8) + Math.sin(sway + age * 2) * 0.2, y: Math.sin(angle) * away * easeOut(age / 0.8) - 0.4 * age, turn: sway + age * 3, width: size * left,
      } : null;
    };
  });
};
