import {
  BufferGeometry, Float32BufferAttribute, Object3D,
} from 'three';
import {
  between, clamp01, createEffectKit, easeOut, envelope, TAU, type CriticalEffect, type EffectView,
} from './criticalEffect';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { paintDisc, paintTexture } from './textures';

type Point = [x: number, y: number];

const MAX_DROPS = 360;
const EMBER_COUNT = 46;
const SMOKE_COUNT = 11;
const CRACK_COUNT = 10;

/** A broken line from one point to another. */
function jaggedLine([fromX, fromY]: Point, [toX, toY]: Point, steps: number, spread: number): Point[] {
  const length = Math.hypot(toX - fromX, toY - fromY);
  const [acrossX, acrossY] = [-(toY - fromY) / length, (toX - fromX) / length];
  return Array.from({ length: steps + 1 }, (_, step) => {
    const progress = step / steps;
    const offset = step === 0 || step === steps ? 0 : between(-spread, spread);
    return [fromX + (toX - fromX) * progress + acrossX * offset, fromY + (toY - fromY) * progress + acrossY * offset];
  });
}

/** Ribbons along several lines, thinner towards their end. The texture runs across them. */
function createRibbons(lines: Point[][], width: number, height: number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  lines.forEach((line) => {
    // Neighbours share the edge at their corner, so that the light runs through it.
    const edges = line.map(([x, y], index) => {
      const [fromX, fromY] = line[Math.max(0, index - 1)];
      const [toX, toY] = line[Math.min(line.length - 1, index + 1)];
      const reach = ((width / 2) * (1 - (index / line.length) * 0.8)) / (Math.hypot(toX - fromX, toY - fromY) || 1);
      const [acrossX, acrossY] = [-(toY - fromY) * reach, (toX - fromX) * reach];
      return [[x - acrossX, y - acrossY, height], [x + acrossX, y + acrossY, height]];
    });
    edges.slice(1).forEach(([left, right], index) => {
      const [fromLeft, fromRight] = edges[index];
      positions.push(...fromLeft, ...fromRight, ...right, ...fromLeft, ...right, ...left);
      uvs.push(0, 0.5, 1, 0.5, 1, 0.5, 0, 0.5, 1, 0.5, 0, 0.5);
    });
  });
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new Float32BufferAttribute(uvs, 2));
}

/** Bright in the middle, gone at the edges: turns a ribbon into a beam. */
const paintBeam = (core: string, edge: string) => paintTexture(64, (context, radius) => {
  const gradient = context.createLinearGradient(-radius, 0, radius, 0);
  gradient.addColorStop(0, `${edge} / 0)`);
  gradient.addColorStop(0.36, `${edge} / 0.5)`);
  gradient.addColorStop(0.5, core);
  gradient.addColorStop(0.64, `${edge} / 0.5)`);
  gradient.addColorStop(1, `${edge} / 0)`);
  context.fillStyle = gradient;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
});

/** Lightning strikes the die, the table cracks, and it starts to rain on the ashes. */
export function createCriticalFailure(stage: DiceStage, die: DieFigure, { width, height, unit }: EffectView): CriticalEffect {
  const kit = createEffectKit(stage.scene);
  const { x, y } = die.object.position;
  const sky: Point = [x + between(-3, 3), height / unit / 2 + 2];
  const strike = jaggedLine(sky, [x, y], 13, 0.75);
  const branches = [3, 6, 8].map((step) => {
    const [fromX, fromY] = strike[step];
    return jaggedLine([fromX, fromY], [fromX + between(-4.5, 4.5), fromY - between(2, 4.5)], 5, 0.4);
  });
  const glare = paintBeam('rgb(150 170 255 / 0.55)', 'rgb(110 120 255');
  const core = paintBeam('rgb(255 255 255)', 'rgb(200 215 255');
  const lightning = [{ lines: [strike], width: 1 }, { lines: branches, width: 0.5 }].flatMap(({ lines, width: share }) => [
    kit.addShape(createRibbons(lines, 1.7 * share, 1.9), { map: glare, additive: true }, 6),
    kit.addShape(createRibbons(lines, 0.34 * share, 1.95), { map: core, additive: true }, 7),
  ]);
  // A single flash, softened: repeated ones are unsafe for photosensitive players.
  const flash = kit.addSheet({ color: 0xc9d4ff, opacity: 0 }, 5);
  flash.scale.set((width / unit) * 1.3, (height / unit) * 1.3, 1);

  const cracks = Array.from({ length: CRACK_COUNT }, (_, index) => {
    const angle = ((index + between(-0.3, 0.3)) / CRACK_COUNT) * TAU;
    const reach = between(2.4, 5.4);
    return jaggedLine([Math.cos(angle) * 0.55, Math.sin(angle) * 0.55], [Math.cos(angle) * reach, Math.sin(angle) * reach], 7, 0.3);
  });
  const ember = kit.addShape(createRibbons(cracks, 0.62, 0.01), { map: paintBeam('rgb(255 120 60)', 'rgb(200 20 30'), additive: true }, 1);
  const crack = kit.addShape(createRibbons(cracks, 0.17, 0.02), { color: 0x0a0406 }, 2);
  const scorch = kit.addSheet({ map: paintDisc(128, [[0, 'rgb(6 3 5 / 0.85)'], [0.45, 'rgb(12 4 8 / 0.55)'], [1, 'rgb(12 4 8 / 0)']]) }, 0);

  const smokeMap = paintDisc(128, [[0, 'rgb(74 70 82 / 0.62)'], [0.5, 'rgb(58 54 66 / 0.3)'], [1, 'rgb(50 46 58 / 0)']]);
  const smoke = Array.from({ length: SMOKE_COUNT }, (_, index) => ({
    sheet: kit.addSheet({ map: smokeMap }, 8),
    start: index * 0.09,
    drift: between(-0.9, 0.9),
    rise: between(1.1, 2.3),
    size: between(1.6, 3),
  }));
  const embers = kit.addPieces(EMBER_COUNT, [1, 1], [0xff7a3c, 0xff4a2a, 0xffb25a], { additive: true }, 4);
  const emberPaths = Array.from({ length: EMBER_COUNT }, () => ({
    angle: between(0, TAU), speed: between(3, 13), rise: between(0.4, 1.8), life: between(0.7, 2.1), size: between(0.05, 0.12), phase: between(0, TAU),
  }));
  const rain = kit.addPieces(MAX_DROPS, [1.25, 1], [0x6b7a8c, 0x9db0c6, 0xbcd8f2], { opacity: 0.55 }, 3);
  const drops = Array.from({ length: MAX_DROPS }, (_, index) => ({
    x: (index * 0.61803398875) % 1,
    phase: (index * 0.41421356237) % 1,
    speed: between(620, 1080),
    length: between(14, 34),
  }));
  const piece = new Object3D();
  die.setFinish('dropped');

  return {
    destroy() {
      stage.shake(0, 0);
      kit.destroy();
    },
    draw(seconds, view) {
      const quake = Math.exp(-4.6 * seconds);
      stage.shake(Math.sin(seconds * 71) * 0.34 * quake, Math.cos(seconds * 83) * 0.34 * quake);
      die.perform({ x: Math.sin(seconds * 97) * 0.13 * quake, y: Math.cos(seconds * 89) * 0.13 * quake, turn: Math.sin(seconds * 61) * 0.16 * quake });

      // The bolt hesitates once, then goes out.
      const bolt = seconds < 0.09 || (seconds > 0.15 && seconds < 0.36) ? 1 - seconds * 1.6 : 0;
      lightning.forEach(({ material }) => Object.assign(material, { opacity: bolt }));
      Object.assign(flash.material, { opacity: 0.42 * Math.max(0, 1 - seconds / 0.4) ** 2 });
      flash.position.z = 2;

      const growth = easeOut(seconds / 0.4);
      [ember, crack].forEach((shape) => {
        shape.position.set(x, y, 0);
        shape.scale.set(growth, growth, 1);
      });
      Object.assign(ember.material, { opacity: envelope(seconds, [0, 0.1, 0.5, 2.8]) * (0.82 + Math.sin(seconds * 9) * 0.18) });
      scorch.position.set(x, y, 0);
      scorch.scale.setScalar(7.5 * growth);

      smoke.forEach(({
        sheet, start, drift, rise, size,
      }) => {
        const age = clamp01((seconds - start) / 2.6);
        sheet.position.set(x + drift * (0.4 + age * 2.4), y + rise * age * 2.4, 1.6);
        sheet.scale.setScalar(size * (0.5 + age * 1.9));
        Object.assign(sheet.material, { opacity: age > 0 ? (1 - age) * Math.min(1, age * 7) : 0 });
      });

      emberPaths.forEach(({
        angle, speed, rise, life, size, phase,
      }, index) => {
        const age = seconds / life;
        const travel = (speed * (1 - Math.exp(-3.4 * seconds))) / 3.4;
        piece.position.set(x + Math.cos(angle) * travel + Math.sin(phase + seconds * 4) * 0.2, y + Math.sin(angle) * travel + rise * seconds, 1.4);
        piece.rotation.set(0, 0, phase);
        piece.scale.setScalar(Math.max(0.0001, size * (1 - age) * (0.75 + Math.sin(phase + seconds * 21) * 0.25)));
        piece.updateMatrix();
        embers.setMatrixAt(index, piece.matrix);
      });
      embers.instanceMatrix.needsUpdate = true;

      const span = view.height + 80;
      rain.scale.setScalar(1 / view.unit);
      rain.count = Math.min(MAX_DROPS, Math.max(110, Math.round((view.width * view.height) / 3200)));
      Object.assign(rain.material, { opacity: 0.6 * clamp01(seconds / 0.5) });
      drops.slice(0, rain.count).forEach((drop, index) => {
        const distance = seconds * drop.speed;
        piece.position.set(
          ((drop.x * view.width + distance * 0.22) % (view.width + 20)) - 10 - view.width / 2,
          view.height / 2 + 40 - ((drop.phase * span + distance) % span),
          0,
        );
        piece.rotation.set(0, 0, Math.atan(0.22));
        piece.scale.set(1, drop.length, 1);
        piece.updateMatrix();
        rain.setMatrixAt(index, piece.matrix);
      });
      rain.instanceMatrix.needsUpdate = true;
      return true;
    },
  };
}
