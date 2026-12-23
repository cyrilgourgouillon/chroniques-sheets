import { Object3D } from 'three';
import {
  between, clamp01, createEffectKit, type CriticalEffect, type EffectView,
} from './criticalEffect';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import {
  createRibbons, jaggedLine, paintBeam, type Point,
} from './ribbons';

const MAX_DROPS = 360;

/** Lightning strikes the die, then it rains on it. The table does not suffer: a 1 is sad enough. */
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
    destroy: kit.destroy,
    draw(seconds, view) {
      // A start, no more.
      const start = Math.exp(-9 * seconds);
      die.perform({ x: Math.sin(seconds * 70) * 0.05 * start, turn: Math.sin(seconds * 50) * 0.05 * start });

      // The bolt hesitates once, then goes out.
      const bolt = seconds < 0.09 || (seconds > 0.15 && seconds < 0.36) ? 1 - seconds * 1.6 : 0;
      lightning.forEach(({ material }) => Object.assign(material, { opacity: bolt }));
      Object.assign(flash.material, { opacity: 0.24 * Math.max(0, 1 - seconds / 0.4) ** 2 });
      flash.position.z = 2;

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
