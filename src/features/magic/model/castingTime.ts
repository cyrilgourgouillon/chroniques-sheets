import { t } from '@/shared/i18n';
import { normalized } from '@/shared/utils/normalized';

/** What a casting time says at a glance. A plain action is what is expected: it goes without saying. */
export function castingTimeTag(time: string) {
  const words = normalized(time);
  if (words.includes('bonus')) return t('bonusAction');
  if (words.includes('reaction')) return t('reaction');
  return /^1? ?action$/.test(words) ? '' : time;
}
