import { t } from '@/shared/i18n';
import { classFeatureRecovery } from '@/shared/sheet/model/classFeatureUsage';
import type { SheetData } from '@/shared/sheet/types';

/** The rest that gives the uses back, in a few words. Empty when none does. */
export function recoveryText(data: SheetData, row: number) {
  const short = classFeatureRecovery(data, row, 'court');
  if (short.mode === 'all') return t('shortRest');
  if (short.mode === 'partial') return t('perShortRest', { amount: short.amount });
  return classFeatureRecovery(data, row, 'long').mode === 'none' ? '' : t('longRest');
}
