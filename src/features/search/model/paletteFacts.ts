import {
  derivedPassivePerception, derivedSpellSaveDC, formatModifier, proficiencyBonus,
} from '@/features/character/model';
import { castsSpells } from '@/features/magic/model';
import {
  getLanguage, inBothLanguages, t, type TranslationKey,
} from '@/shared/i18n';
import type { EditTarget } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import type { IconName } from '@/shared/ui/common/Icon';
import type { PaletteEntry } from './paletteTypes';

/** What one is asked for in the middle of a game, and only has to read. Enter opens the panel that changes it. */
export function factEntries(data: SheetData): PaletteEntry[] {
  const read = (field: string) => fieldText(data[field]).trim();
  const fact = (id: string, icon: IconName, titleKey: TranslationKey, value: string, target: EditTarget, aliases: readonly string[]): PaletteEntry => ({
    key: `fact-${id}`,
    icon,
    kind: t('paletteOnSheet'),
    title: t('paletteFact', { name: t(titleKey), value }),
    words: inBothLanguages(titleKey),
    aliases,
    // After what can be rolled: `perception` is a check before it is a figure.
    rank: 34,
    actions: [{ id: 'edit', label: t('modify'), effect: { type: 'edit', target } }],
  });
  return [
    fact('armor-class', 'maitrises', 'armorClass', read('classe_armure') || '—', { kind: 'defense' }, ['ca', 'ac']),
    fact('speed', 'combat', 'speed', read('vitesse') || '—', { kind: 'defense' }, []),
    fact('passive-perception', 'caracteristiques', 'passivePerception', read('perception_passive') || String(derivedPassivePerception(data)), { kind: 'defense' }, []),
    fact('proficiency-bonus', 'caracteristiques', 'proficiencyBonus', formatModifier(proficiencyBonus(data)), { kind: 'defense' }, []),
    ...(castsSpells(data) ? [fact('spell-dc', 'sorts', 'spellSaveDc', read('dd_sauvegarde') || String(derivedSpellSaveDC(data)), { kind: 'casting' }, ['dd', 'dc', 'dd des sorts', 'spell dc'])] : []),
    fact('experience', 'star', 'paletteExperience', `${(Number(read('px')) || 0).toLocaleString(getLanguage())} ${t('experienceShort')}`, { kind: 'identity' }, ['xp', 'px']),
  ];
}
