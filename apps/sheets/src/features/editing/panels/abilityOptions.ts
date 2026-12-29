import { abilityModifier } from '@/features/character/model';
import { t } from '@/shared/i18n';
import { ABILITIES } from '@/shared/sheet/abilities';
import type { SheetData } from '@/shared/sheet/types';
import { formatModifier } from '@/shared/utils/formatModifier';
import type { Option } from '../fields';

/** The six abilities with what each one is worth. */
export const abilityOptions = (data: SheetData): Option[] => ABILITIES.map(({ key, shortKey }) => ({
  value: key, label: t(shortKey), detail: formatModifier(abilityModifier(data[key])), data: { ability: key },
}));
