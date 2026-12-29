import type { DiceSetId } from '../model/diceSets';
import type { CriticalEffect, EffectView } from './criticalEffect';
import { perform } from './criticalSuccess';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { DISASTERS } from './disasters';

/** In the way of its set. The die stays the one that was thrown. */
export const createCriticalFailure = (stage: DiceStage, die: DieFigure, view: EffectView, set: DiceSetId): CriticalEffect => perform(stage, die, view, DISASTERS[set]);
