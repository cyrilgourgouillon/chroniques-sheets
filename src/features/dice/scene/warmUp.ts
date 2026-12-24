import type { Scene } from 'three';
import { pause, whenIdle } from '@/shared/utils/idle';
import { diceSetNamed, type DiceSetId } from '../model/diceSets';
import { simulateThrow } from '../model/throwPhysics';
import { createEffectKit, type CriticalEffect } from './criticalEffect';
import { createBlackout } from './blackout';
import { createCriticalFailure } from './criticalFailure';
import { createCriticalSuccess } from './criticalSuccess';
import { createDiceStage, type DiceStage } from './diceStage';
import { createDieFigure, type DieFigure } from './dieFigure';
import { createDieMaterials } from './dieMaterials';
import { createGlow } from './glow';
import { paintDisc } from './textures';

/** The most thrown first. */
const DICE = [20, 6, 8, 4, 10, 12];
const THROW_CHECK_MS = 400;

let hasEffects = false;

/**
 * One of each material of the critical effects and of the shadows, never released: a shader leaves with
 * the last material that uses it, and each throw brings its own.
 */
function keepEffects(scene: Scene) {
  if (hasEffects) return;
  hasEffects = true;
  createGlow([0, 0, 0], { core: 0.3 }).add(scene);
  const kit = createEffectKit(scene);
  kit.addSheet({ map: paintDisc(4, [[0, '#fff']]) }, 0);
  kit.addSheet({}, 0);
  kit.addPieces(1, [1, 1], [0xffffff], {}, 0);
  kit.addPieces(1, [1, 1], [0xffffff], { map: paintDisc(4, [[0, '#fff']]) }, 0);
}

/** What the set does for its natural 20 and its natural 1, kept for the same reason. The next set takes their place. */
const kept: Record<'triumph' | 'disaster', { set: DiceSetId; effect: CriticalEffect } | undefined> = { triumph: undefined, disaster: undefined };
const VIEW = { width: 400, height: 400, unit: 40 };
function keepScene(kind: keyof typeof kept, stage: DiceStage, figure: DieFigure, set: DiceSetId) {
  if (kept[kind]?.set === set) return;
  figure.rest(0, 0);
  const effect = kind === 'triumph' ? createCriticalSuccess(stage, figure, VIEW, set) : createCriticalFailure(stage, figure, VIEW, set);
  // In the middle of it, when everybody is on stage.
  effect.draw(1.5, VIEW);
  kept[kind]?.effect.destroy();
  kept[kind] = { set, effect };
}

/**
 * Gets ready ahead of time what the first throw would wait for: the reflections, the shaders, each die
 * with its numerals, then the physics. One piece at a time, so that the page keeps answering. A throw comes first.
 * The dice take their colour from `host`.
 */
export async function warmUpDice(set: DiceSetId, isWanted: () => boolean, host = document.body) {
  await whenIdle();
  if (!isWanted()) return;
  const stage = createDiceStage(document.createElement('div'));
  /** Runs one more piece when the way is free. Returns false once nobody wants the rest. */
  const next = async (piece: () => void) => {
    await whenIdle();
    // The throw uses the same canvas, and gets ready by itself what it needs.
    // eslint-disable-next-line no-await-in-loop -- waits for the throw to end
    while (stage.canvas.isConnected) await pause(THROW_CHECK_MS);
    if (!isWanted()) return false;
    piece();
    await stage.prepare();
    return true;
  };

  const materials = createDieMaterials(host, set);
  const shadows = createGlow([0, 0, 0], { core: 0.3 });
  const show = (sides: number, isSecond = false) => {
    keepEffects(stage.scene);
    const figure = createDieFigure({
      sides, value: 1, dropped: false, isSecond,
    }, materials, shadows.add(stage.scene));
    stage.scene.add(figure.object);
    return figure;
  };
  for (const sides of DICE) {
    // eslint-disable-next-line no-await-in-loop -- one die at a time is the point
    if (!await next(() => { show(sides); })) return;
  }
  // An advantage may bring a d20 that is unlike the first.
  if (diceSetNamed(set).second) {
    if (!await next(() => { show(20, true); })) return;
    // And once in front of the sun, it is black.
    if (!await next(() => { createBlackout(show(20, true)); })) return;
  }
  // It leaves one of them aside when it lands, in the middle of the animation.
  if (!await next(() => show(20).setFinish('dropped'))) return;
  if (!await next(() => keepScene('triumph', stage, show(20), set))) return;
  if (!await next(() => keepScene('disaster', stage, show(20), set))) return;
  // The browser runs a calculation faster once it has seen it.
  if (await next(() => simulateThrow([20, 20], 30, 18))) performance.mark('dice-ready');
}
