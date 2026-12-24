import type { TranslationKey } from '@/shared/i18n';
import type { Critical, RollMode } from './dice';

/** From the best to the worst: a normal roll lies between the two others. */
export const ROLL_MODES: readonly { value: RollMode; labelKey: TranslationKey }[] = [
  { value: 'avantage', labelKey: 'advantage' },
  { value: 'normal', labelKey: 'normalRoll' },
  { value: 'desavantage', labelKey: 'disadvantage' },
];

export const CRITICAL_LABELS: Record<Critical, TranslationKey> = {
  reussite: 'criticalSuccess',
  echec: 'criticalFailure',
};
