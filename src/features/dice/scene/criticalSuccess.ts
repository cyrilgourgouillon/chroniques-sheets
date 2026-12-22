import { Object3D } from 'three';
import {
  between, createEffectKit, easeOut, envelope, TAU, type CriticalEffect,
} from './criticalEffect';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { paintDisc, paintTexture } from './textures';

const CONFETTI_COLORS = [0xffd451, 0xf87186, 0x4dd6a0, 0xb78aff, 0x61ccfa];
const CONFETTI_COUNT = 150;
const SPARK_COUNT = 72;
const GLINT_COUNT = 14;
const DURATION = 3.4;

/** A sunburst of uneven beams, brighter near the die. */
const paintRays = (beams: number) => paintTexture(512, (context, radius) => {
  const light = context.createRadialGradient(0, 0, radius * 0.08, 0, 0, radius);
  light.addColorStop(0, 'rgb(255 240 190 / 0.95)');
  light.addColorStop(0.35, 'rgb(255 196 84 / 0.5)');
  light.addColorStop(1, 'rgb(255 150 40 / 0)');
  context.fillStyle = light;
  for (let beam = 0; beam < beams; beam += 1) {
    const angle = (beam / beams) * TAU;
    const width = (TAU / beams) * (beam % 3 === 0 ? 0.34 : 0.17);
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius, angle - width, angle + width);
    context.fill();
  }
});

/** A four-pointed star, for the glints of polished stone. */
const paintGlint = () => paintTexture(64, (context, radius) => {
  context.fillStyle = '#fff8e0';
  context.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const reach = point % 2 === 0 ? radius : radius * 0.13;
    context.lineTo(Math.cos((point / 8) * TAU) * reach, Math.sin((point / 8) * TAU) * reach);
  }
  context.fill();
});

/** The die leaps and spins in a burst of light, sparks and confetti. */
export function createCriticalSuccess(stage: DiceStage, die: DieFigure): CriticalEffect {
  const kit = createEffectKit(stage.scene);
  const { x, y } = die.object.position;
  const halo = kit.addSheet({
    map: paintDisc(128, [[0, 'rgb(255 236 170 / 0.9)'], [0.4, 'rgb(255 190 80 / 0.4)'], [1, 'rgb(255 160 40 / 0)']]), additive: true,
  }, 1);
  const rays = [14, 9].map((beams) => kit.addSheet({ map: paintRays(beams), additive: true }, 1));
  const ringMap = paintDisc(256, [
    [0.74, 'rgb(255 214 120 / 0)'], [0.9, 'rgb(255 238 190 / 0.95)'], [0.95, 'rgb(255 190 80 / 0.6)'], [1, 'rgb(255 170 60 / 0)'],
  ]);
  const rings = [0, 0.16].map((delay) => ({ delay, sheet: kit.addSheet({ map: ringMap, additive: true }, 2) }));
  const sparks = kit.addPieces(SPARK_COUNT, [1, 1], [0xfff4cf, 0xffc65a, 0xff9d3c], { additive: true }, 4);
  const confetti = kit.addPieces(CONFETTI_COUNT, [6, 10], CONFETTI_COLORS, {}, 3);
  const glintMap = paintGlint();
  const glints = Array.from({ length: GLINT_COUNT }, (_, index) => ({
    sheet: kit.addSheet({ map: glintMap, additive: true }, 5),
    angle: between(0, TAU),
    reach: between(1.3, 4.6),
    start: 0.25 + (index / GLINT_COUNT) * 2,
    size: between(0.5, 1.15),
  }));

  const sparkPaths = Array.from({ length: SPARK_COUNT }, () => ({
    angle: between(0, TAU), speed: between(7, 24), life: between(0.45, 1.15), size: between(0.05, 0.12),
  }));
  const papers = Array.from({ length: CONFETTI_COUNT }, (_, index) => {
    const angle = ((index + Math.random()) / CONFETTI_COUNT) * TAU;
    const speed = between(150, 470);
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed + 170,
      turn: between(-7, 7),
      flip: between(4, 13),
      sway: between(0, TAU),
      delay: index % 3 === 0 ? 0.22 : 0,
    };
  });
  const piece = new Object3D();

  return {
    destroy: kit.destroy,
    draw(seconds, { unit }) {
      const hop = seconds < 0.75 ? Math.sin((seconds / 0.75) * Math.PI) : 0;
      die.perform({ lift: hop * 1.9, turn: TAU * easeOut(seconds / 1.05) });

      halo.position.set(x, y, 0.01);
      halo.scale.setScalar(5.4 + Math.sin(seconds * 5) * 0.5);
      halo.material.opacity = envelope(seconds, [0, 0.12, 2, 3]);
      rays.forEach((sheet, index) => {
        sheet.position.set(x, y, 0.01);
        sheet.rotation.set(0, 0, seconds * (index ? -0.42 : 0.3));
        sheet.scale.setScalar(easeOut(seconds / 0.5) * (index ? 11 : 16));
        Object.assign(sheet.material, { opacity: envelope(seconds, [0, 0.18, 1.8, 3]) * (index ? 0.75 : 0.6) });
      });
      rings.forEach(({ delay, sheet }) => {
        const progress = (seconds - delay) / 0.85;
        sheet.position.set(x, y, 0.02);
        sheet.scale.setScalar(1 + easeOut(progress) * 22);
        Object.assign(sheet.material, { opacity: progress > 0 && progress < 1 ? (1 - progress) ** 1.4 : 0 });
      });
      glints.forEach(({
        sheet, angle, reach, start, size,
      }) => {
        const age = (seconds - start) / 0.55;
        const shine = age > 0 && age < 1 ? Math.sin(age * Math.PI) : 0;
        sheet.position.set(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 0.03);
        sheet.rotation.set(0, 0, age * 0.7);
        sheet.scale.setScalar(shine * size + 0.0001);
      });

      sparkPaths.forEach(({
        angle, speed, life, size,
      }, index) => {
        const age = seconds / life;
        // Air slows the sparks, then their weight takes over.
        const travel = (speed * (1 - Math.exp(-3.2 * seconds))) / 3.2;
        const fall = 5.5 * seconds ** 2;
        const slope = Math.atan2(Math.sin(angle) * speed * Math.exp(-3.2 * seconds) - 11 * seconds, Math.cos(angle) * speed * Math.exp(-3.2 * seconds));
        piece.position.set(x + Math.cos(angle) * travel, y + Math.sin(angle) * travel - fall, 0.04);
        piece.rotation.set(0, 0, slope);
        const glow = Math.max(0, 1 - age);
        piece.scale.set(size * (2 + speed * 0.32) * glow + 0.0001, size * glow + 0.0001, 1);
        piece.updateMatrix();
        sparks.setMatrixAt(index, piece.matrix);
      });
      sparks.instanceMatrix.needsUpdate = true;

      confetti.position.set(x, y, 0.05);
      confetti.scale.setScalar(Math.max(0.65, unit / 54) / unit);
      papers.forEach(({
        vx, vy, turn, flip, sway, delay,
      }, index) => {
        const age = Math.max(0, seconds - delay);
        const drag = (1 - Math.exp(-1.7 * age)) / 1.7;
        piece.position.set(vx * drag * 1.5 + Math.sin(sway + age * 3.4) * 16 * age, vy * drag * 1.5 - 118 * age ** 2, 0);
        piece.rotation.set(age * flip, age * flip * 0.6, turn * age);
        piece.scale.setScalar(age > 0 ? 1 : 0.0001);
        piece.updateMatrix();
        confetti.setMatrixAt(index, piece.matrix);
      });
      confetti.instanceMatrix.needsUpdate = true;
      Object.assign(confetti.material, { opacity: 1 - envelope(seconds, [2.2, DURATION, 9, 10]) });
      return seconds < DURATION;
    },
  };
}
