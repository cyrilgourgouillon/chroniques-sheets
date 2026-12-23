import { TRIUMPH_LIGHT } from '../model/triumphLight';
import type { DiceSetId } from '../model/diceSets';
import {
  createEffectKit, easeOut, envelope, type CriticalEffect,
} from './criticalEffect';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { paintDisc } from './textures';
import { HARD_EDGED, TRIUMPHS } from './triumphs';
import { createTheatre, type Theatre } from './triumphs/theatre';

/** What every die has in common: a glow, and two waves that leave from it. */
function addGlow(theatre: Theatre, light: string, strength: number) {
  const { sheet } = theatre;
  sheet({
    map: paintDisc(128, [[0, `rgb(${light} / 0.85)`], [0.4, `rgb(${light} / 0.38)`], [1, `rgb(${light} / 0)`]]), additive: true, order: 1, z: 0.01,
  }, (seconds) => ({
    width: 5.4 + Math.sin(seconds * 5) * 0.5, opacity: envelope(seconds, [0, 0.12, 2, 3]),
  }));
  const wave = paintDisc(256, [[0.74, `rgb(${light} / 0)`], [0.9, `rgb(${light} / 0.95)`], [0.95, `rgb(${light} / 0.6)`], [1, `rgb(${light} / 0)`]]);
  [0, 0.16].forEach((delay) => sheet({ map: wave, additive: true, z: 0.02 }, (seconds) => {
    const progress = (seconds - theatre.firstBlow - delay) / 0.85;
    return progress > 0 && progress < 1 ? { width: 1 + easeOut(progress) * 22, opacity: strength * (1 - progress) ** 1.4 } : null;
  }));
}

/** The die leaps and spins, and its set has its own way to rejoice. */
export function createCriticalSuccess(stage: DiceStage, die: DieFigure, set: DiceSetId): CriticalEffect {
  const kit = createEffectKit(stage.scene);
  const theatre = createTheatre(kit, die.object.position, stage.scene.environment);
  if (!HARD_EDGED.includes(set)) addGlow(theatre, TRIUMPH_LIGHT[set], set === 'gems' ? 1 : 0.55);
  TRIUMPHS[set](theatre);

  return {
    destroy() {
      stage.scene.position.set(0, 0, 0);
      kit.destroy();
    },
    draw(seconds, { width, height, unit }) {
      const span = { width: width / unit, height: height / unit };
      die.perform(theatre.dieAt(seconds, span));
      const { x, y } = theatre.shakenBy(seconds);
      stage.scene.position.set(x, y, 0);
      theatre.draw(seconds, span);
      return seconds < theatre.duration;
    },
  };
}
