import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';

export const characterName = (data: SheetData) => fieldText(data.nom_personnage).trim() || t('unnamed');

export function characterDetail(data: SheetData) {
  const level = fieldText(data.niveau);
  return [fieldText(data.classe), level && t('rosterLevel', { level })].filter(Boolean).join(' · ');
}
