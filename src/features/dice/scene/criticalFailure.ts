import { Object3D } from 'three';
import {
  between, clamp01, createEffectKit, type CriticalEffect, type EffectView,
} from './criticalEffect';
import type { DiceSetId } from '../model/diceSets';
import { ARRIVES, centreOf, comeTo } from './centre';
import { perform } from './criticalSuccess';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import {
  createRibbons, jaggedLine, paintBeam, type Point,
} from './ribbons';
import { DISASTERS } from './disasters';

const MAX_DROPS = 360;

/** Lightning strikes the die, then it rains on it. The table does not suffer: a 1 is sad enough. */
function createStorm(stage: DiceStage, die: DieFigure, view: EffectView): CriticalEffect {
  const { width, height, unit } = view;
  const kit = createEffectKit(stage.scene);
  const centre = centreOf(view);
  const wayAt = comeTo(centre, die);
  const { x, y } = centre;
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
  return {
    destroy: kit.destroy,
    draw(seconds, seen) {
      // The rain is already there. The lightning waits for the die.
      const struck = seconds - ARRIVES;
      // A start, no more.
      const start = struck > 0 ? Math.exp(-9 * struck) : 0;
      const way = wayAt(seconds);
      die.perform({ ...way, x: way.x + Math.sin(struck * 70) * 0.05 * start, turn: way.turn + Math.sin(struck * 50) * 0.05 * start });

      // The bolt hesitates once, then goes out.
      const bolt = struck > 0 && (struck < 0.09 || (struck > 0.15 && struck < 0.36)) ? 1 - struck * 1.6 : 0;
      lightning.forEach(({ material }) => Object.assign(material, { opacity: bolt }));
      Object.assign(flash.material, { opacity: struck > 0 ? 0.24 * Math.max(0, 1 - struck / 0.4) ** 2 : 0 });
      flash.position.z = 2;

      const span = seen.height + 80;
      rain.scale.setScalar(1 / seen.unit);
      rain.count = Math.min(MAX_DROPS, Math.max(110, Math.round((seen.width * seen.height) / 3200)));
      Object.assign(rain.material, { opacity: 0.6 * clamp01(seconds / 0.5) });
      drops.slice(0, rain.count).forEach((drop, index) => {
        const distance = seconds * drop.speed;
        piece.position.set(
          ((drop.x * seen.width + distance * 0.22) % (seen.width + 20)) - 10 - seen.width / 2,
          seen.height / 2 + 40 - ((drop.phase * span + distance) % span),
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

/** Under a storm, or in the way of its set. The die stays the one that was thrown. */
export function createCriticalFailure(stage: DiceStage, die: DieFigure, view: EffectView, set: DiceSetId): CriticalEffect {
  const disaster = DISASTERS[set];
  return disaster ? perform(stage, die, view, disaster) : createStorm(stage, die, view);
}
