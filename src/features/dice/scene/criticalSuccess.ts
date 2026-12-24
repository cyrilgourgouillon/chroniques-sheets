import { TRIUMPH_LIGHT } from '../model/triumphLight';
import type { DiceSetId } from '../model/diceSets';
import {
  ARRIVES, asUpright, centreOf, comeTo,
} from './centre';
import {
  createEffectKit, easeOut, envelope, type CriticalEffect, type EffectView,
} from './criticalEffect';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { paintDisc } from './textures';
import { OWN_LIGHT, TRIUMPHS, WITHOUT_GLOW } from './triumphs';
import { channelsOf } from './paint';
import { createTheatre, type Theatre } from './triumphs/theatre';

const AS_IT_IS = { x: 1, y: 1, z: 1 };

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

/** The die comes to the middle of the view, then plays the part of its set, as long as it lasts. */
export function perform(stage: DiceStage, die: DieFigure, view: EffectView, prepare: (theatre: Theatre) => void): CriticalEffect {
  const kit = createEffectKit(stage.scene);
  const centre = centreOf(view);
  const wayAt = comeTo(centre, die);
  const theatre = createTheatre(kit, die.object, {
    centre, gem: die.gem, renew: () => die.setFinish('renewed'), reflections: stage.scene.environment, language: stage.canvas?.closest<HTMLElement>('[lang]')?.lang,
  });
  asUpright(die, () => prepare(theatre));
  // Nothing shows until the die is there.
  let hasBegun = false;
  kit.show(false);

  return {
    destroy() {
      stage.scene.position.set(0, 0, 0);
      kit.destroy();
    },
    draw(played, { width, height, unit }) {
      const seconds = Math.max(0, played - ARRIVES);
      const span = { width: width / unit, height: height / unit };
      const {
        isGone = false, size = 1, squash, turn, lift, x = 0, y = 0,
      } = theatre.dieAt(seconds, span);
      const way = wayAt(played);
      die.show(!isGone);
      die.object.scale.setScalar(size);
      die.perform({
        turn: turn + way.turn, x: x + way.x, y: y + way.y, lift: lift + way.lift,
      });
      // What was left of the landing ends here.
      die.squeeze(squash ?? AS_IT_IS);
      const shake = theatre.shakenBy(seconds);
      stage.scene.position.set(shake.x, shake.y, 0);
      if (played >= ARRIVES) {
        if (!hasBegun) kit.show(true);
        hasBegun = true;
        theatre.draw(seconds, span);
      }
      return seconds < theatre.duration;
    },
  };
}

/** The die leaps and spins, and its set has its own way to rejoice. */
export const createCriticalSuccess = (stage: DiceStage, die: DieFigure, view: EffectView, set: DiceSetId) => perform(stage, die, view, (theatre) => {
  const own = OWN_LIGHT[set]?.(theatre.gem);
  const light = own ? channelsOf(own) : TRIUMPH_LIGHT[set];
  if (!WITHOUT_GLOW.includes(set)) addGlow(theatre, light, set === 'gems' ? 1 : 0.55);
  TRIUMPHS[set](theatre);
});
