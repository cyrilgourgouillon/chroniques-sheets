import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';

export const characterName = (data: SheetData) => fieldText(data.nom_personnage).trim() || t('unnamed');

export function characterDetail(data: SheetData) {
  const [className, level] = [fieldText(data.classe).trim(), fieldText(data.niveau).trim()];
  if (className && level) return t('classAndLevel', { className, level });
  return className || (level && t('levelNumber', { level }));
}
