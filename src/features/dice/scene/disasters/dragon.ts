import { Matrix4, Mesh, Vector3 } from 'three';
import {
  clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { paintTexture } from '../textures';
import { stampOnce } from '../triumphs/dragon';
import { createCoin } from '../triumphs/hoard';
import { paintSpot } from '../triumphs/props';
import { matterOf } from '../triumphs/solids';
import { ease } from '../triumphs/sky';
import type { Triumph } from '../triumphs/theatre';
import { addPuff, paintShade } from './mishaps';

/** The hoard is empty: dust, one copper coin, and what was living in the purse. */
const [LANDS, DROPS, ROLLS, TIRES, LIES] = [0.55, 0.62, 1.04, 2.2, 2.95];
const COIN = 0.56;
/** Where the coin touches the ground, and how far it goes around the die. */
const [FIRST, LAP] = [TAU * 0.08, TAU * 0.92];

/** Seen from above, its wings open. */
const paintMoth = () => paintTexture(128, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  for (const side of [-1, 1]) {
    context.save();
    context.scale(side, 1);
    context.fillStyle = '#c9baa0';
    context.fill(new Path2D('M4 2C40 0 72 26 50 58C30 74 10 44 4 24Z'));
    context.fillStyle = '#a8977c';
    context.fill(new Path2D('M4 -14C30 -78 94 -70 84 -20C70 6 30 14 4 6Z'));
    context.fillStyle = 'rgb(84 68 50 / 0.75)';
    for (const [x, y, size] of [[60, -44, 9], [38, 34, 7]]) {
      context.beginPath();
      context.arc(x, y, size, 0, TAU);
      context.fill();
    }
    context.strokeStyle = '#8d7c63';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(3, -26);
    context.quadraticCurveTo(8, -52, 24, -60);
    context.stroke();
    context.restore();
  }
  context.fillStyle = '#6c5b45';
  context.beginPath();
  context.ellipse(0, 4, 7, 32, 0, 0, TAU);
  context.fill();
});

export const pittance: Triumph = (theatre) => {
  theatre.lasts(3.2);
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / LANDS);
    return { lift: 4 * progress * (1 - progress) * 2.4, turn: TAU * easeOut(seconds / 0.85) };
  });
  theatre.strike({ at: LANDS, shake: 0.12 }, { at: ROLLS, shake: 0.03 });
  // Gold? No.
  theatre.sheet({
    map: paintSpot('255 196 80', 0.2), additive: true, order: 0, z: 0.006,
  }, (seconds) => ({ width: 11, opacity: 0.75 * envelope(seconds, [LANDS, LANDS + 0.1, LANDS + 0.12, LANDS + 0.5]) }));
  addPuff(theatre, 22, {
    at: LANDS, colors: [0x8f8068, 0x75684f, 0xa4957a], reach: [1.6, 4.2], size: [2.6, 5], strength: 0.62, lasts: 1.5,
  });

  const stamp = stampOnce();
  const copper = matterOf(theatre, {
    color: 0xd98350, metalness: 1, roughness: 0.3, envMapIntensity: 1.7, emissive: 0x4a1c08, emissiveIntensity: 0.4, bumpMap: stamp, bumpScale: 2.4,
  });
  const coin = new Mesh(createCoin(), copper);
  const [along, axis, across, basis] = [new Vector3(), new Vector3(), new Vector3(), new Matrix4()];
  /** Where it is around the die, how much it leans, and which way. */
  const courseAt = (seconds: number) => {
    const rolled = clamp01((seconds - ROLLS) / (TIRES - ROLLS));
    const share = 1 - (1 - rolled) ** 1.7;
    const settled = clamp01((seconds - TIRES) / (LIES - TIRES));
    const reach = 2.35 - 0.35 * share;
    return {
      reach,
      angle: FIRST + LAP * share,
      // It lies down slowly, then all at once, and rattles faster and faster.
      lean: 0.1 + 0.34 * rolled ** 2 + (TAU / 4 - 0.44) * settled ** 1.5,
      swing: settled > 0 ? TAU * (1.1 * settled + 5.4 * settled ** 3.2) * (1 - 0.02 * settled) : 0,
    };
  };
  theatre.put(coin, { order: 3, z: 0 }, [coin.geometry, copper, stamp], (seconds) => {
    coin.visible = seconds > DROPS;
    if (!coin.visible) return;
    const {
      reach, angle, lean, swing,
    } = courseAt(seconds);
    const falling = clamp01((seconds - DROPS) / (ROLLS - DROPS));
    const hop = seconds > ROLLS ? Math.max(0, 2.6 * (seconds - ROLLS) - 13 * (seconds - ROLLS) ** 2) : 0;
    const facing = angle + swing;
    axis.set(Math.cos(facing) * Math.cos(lean), Math.sin(facing) * Math.cos(lean), Math.sin(lean));
    along.set(-Math.sin(facing), Math.cos(facing), 0);
    across.crossVectors(along, axis);
    coin.quaternion.setFromRotationMatrix(basis.makeBasis(along, axis, across));
    // It rolls on its rim without slipping.
    coin.rotateY(-((angle - FIRST) * reach) / COIN - (1 - falling) * 5);
    coin.position.set(theatre.x + Math.cos(angle) * reach, theatre.y + Math.sin(angle) * reach, COIN * Math.cos(lean) + 0.07 + hop + 13 * (1 - falling ** 2));
    coin.scale.setScalar(COIN);
    copper.envMapRotation.set(0.4, 0, seconds * 1.4);
  });
  theatre.sheet({ map: paintShade(0.7), order: 1, z: 0.01 }, (seconds) => {
    const { reach, angle, lean } = courseAt(seconds);
    const near = clamp01((seconds - DROPS) / (ROLLS - DROPS)) ** 2;
    return near > 0 ? {
      x: Math.cos(angle) * reach + 0.12, y: Math.sin(angle) * reach - 0.12, turn: angle, width: COIN * (1.3 + 1.5 * Math.sin(lean)), height: COIN * 2.8, opacity: 0.85 * near,
    } : null;
  });

  // It had been a while since anybody opened it.
  theatre.sheet({ map: paintMoth(), order: 7, z: 2.2 }, (seconds) => {
    const age = seconds - 1.25;
    if (age <= 0 || age > 1.9) return null;
    const beat = Math.abs(Math.cos(age * 21));
    const size = 1.35 * ease(age / 0.25);
    return {
      x: 0.2 + age * 1.5 + Math.sin(age * 6.5) * 0.5, y: 0.6 + age * 1.55 + Math.sin(age * 10) * 0.32, turn: -0.6 + Math.sin(age * 5.5) * 0.5, width: size * (0.28 + 0.72 * beat), height: size, opacity: 1 - clamp01((age - 1.45) / 0.42),
    };
  });
};
