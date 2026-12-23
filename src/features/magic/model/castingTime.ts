import type { TurnPart } from '@/features/character/model';
import { t } from '@/shared/i18n';
import { normalized } from '@/shared/utils/normalized';

/** What a casting time says at a glance. A plain action is what is expected: it goes without saying. */
export function castingTimeTag(time: string) {
  const words = normalized(time);
  if (words.includes('bonus')) return t('bonusAction');
  if (words.includes('reaction')) return t('reaction');
  return /^1? ?action$/.test(words) ? '' : time;
}

/** What a spell takes of a turn. A longer casting does not fit in one. */
export function castingPart(time: string): TurnPart | null {
  const words = normalized(time).trim();
  if (words.includes('bonus')) return 'bonus';
  if (words.includes('reaction')) return 'reaction';
  return !words || words.includes('action') ? 'action' : null;
}
