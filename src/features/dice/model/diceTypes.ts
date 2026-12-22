import type { TranslationKey } from '@/shared/i18n';
import type { Critical, RollMode } from './dice';

export const ROLL_MODES: readonly { value: RollMode; labelKey: TranslationKey }[] = [
  { value: 'normal', labelKey: 'normalRoll' },
  { value: 'avantage', labelKey: 'advantage' },
  { value: 'desavantage', labelKey: 'disadvantage' },
];

export const CRITICAL_LABELS: Record<Critical, TranslationKey> = {
  reussite: 'criticalSuccess',
  echec: 'criticalFailure',
};
