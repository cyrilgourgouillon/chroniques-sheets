import {
  afterHitDie, hitDieExpression, maxHitDice, remainingHitDice,
} from '@/features/character/model';
import { expressionRequest } from '@/features/dice/model';
import { restoreSpellSlot, spellSlotRows, spendSpellSlot } from '@/features/magic/model';
import { inBothLanguages, t } from '@/shared/i18n';
import { readHitPoints } from '@/shared/sheet/model';
import { adjustClassFeatureUses, classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { filledRows } from '@/shared/sheet/rowLists';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteEntry } from './paletteTypes';
import { normalized } from './search';

/** Something spent and given back, counted on the sheet. */
interface Reserve {
  key: string;
  icon: PaletteEntry['icon'];
  kind: string;
  title: string;
  left: number;
  total: number;
  /** One more, or one less. */
  step: (data: SheetData, direction: 1 | -1) => SheetData;
}

function reserveEntry({
  key, icon, kind, title: reserve, left, total, step,
}: Reserve, change: number): PaletteEntry {
  const direction = change > 0 ? 1 : -1;
  const count = Math.min(Math.abs(change), direction > 0 ? total - left : left);
  const after = left + direction * count;
  const title = `${direction > 0 ? '+' : '−'}${count || 1} · ${reserve}`;
  const detail = `${left} → ${after} / ${total}`;
  const apply = (data: SheetData) => Array.from({ length: count }).reduce<SheetData>((sheet) => step(sheet, direction), data);
  return {
    key,
    icon,
    kind,
    title,
    detail: count ? detail : t(direction > 0 ? 'paletteNothingSpent' : 'paletteNothingLeft'),
    rank: 0,
    actions: [{
      id: 'apply', label: t('paletteApply'), disabled: !count, effect: { type: 'change', change: apply, message: `${title} : ${detail}` },
    }],
  };
}

/** `emplacement 2`, `emplacements de niveau 2`, `slot 2`, or all of them without a number. */
const SLOTS = /^(?:emplacements?|slots?|spell slots?)(?:\s+(?:de\s+|of\s+)?(?:sorts?\s+)?(?:de\s+)?(?:niveau|niv\.?|level)?\s*(\d))?$/;

const readSlotLevel = (name: string) => {
  const match = SLOTS.exec(normalized(name).trim());
  return match && { level: match[1] ? Number(match[1]) : null };
};

export const namesSlots = (name: string) => readSlotLevel(name) !== null;

/** Spell slots taken or given back. Without a level, every one that can be. */
export function slotEntries(data: SheetData, name: string, change: number): PaletteEntry[] {
  const wanted = readSlotLevel(name);
  if (!wanted) return [];
  return spellSlotRows(data)
    .filter(({ spellLevel, total, spent }) => total > 0 && (wanted.level ? spellLevel === wanted.level : (change > 0 ? spent : total - spent) > 0))
    .map(({ spellLevel, total, spent }) => reserveEntry({
      key: `slot-${spellLevel}`,
      icon: 'sorts',
      kind: t('magicBlock'),
      title: t('slotsOfLevel', { level: spellLevel }),
      left: total - spent,
      total,
      step: (sheet, direction) => (direction > 0 ? restoreSpellSlot(sheet, spellLevel) : spendSpellSlot(sheet, spellLevel)),
    }, change));
}

/** The features that count their uses, by the start of any word of their name. */
export function featureUseEntries(data: SheetData, name: string, change: number): PaletteEntry[] {
  const wanted = normalized(name).trim();
  if (wanted.length < 3) return [];
  return filledRows(data, 'capacites').flatMap(({ row, title }) => {
    const usage = classFeatureUsage(data, row);
    const words = normalized(title).split(' ');
    if (!usage || !words.some((_, index) => words.slice(index).join(' ').startsWith(wanted))) return [];
    return [reserveEntry({
      key: `uses-${row}`,
      icon: 'capacites',
      kind: t('paletteFeature'),
      title,
      left: usage.remaining,
      total: usage.maximum,
      step: (sheet, direction) => adjustClassFeatureUses(sheet, row, direction > 0 ? -1 : 1),
    }, change)];
  });
}

/** One hit die, outside a rest: it heals once it has landed. */
export function hitDieEntry(data: SheetData): PaletteEntry[] {
  const expression = hitDieExpression(data);
  const request = expressionRequest(expression, { name: t('hitDie'), fromSheet: true });
  if (!request) return [];
  const { current, maximum } = readHitPoints(data);
  const remaining = remainingHitDice(data);
  return [{
    key: 'hit-die',
    icon: 'shortRest',
    kind: t('healing'),
    title: t('hitDie'),
    detail: [`${remaining} / ${maxHitDice(data)}`, `${current} / ${maximum ?? '?'} ${t('hitPointsShort')}`].join(' · '),
    words: `${inBothLanguages('hitDie')} ${inBothLanguages('hitDice')}`,
    rank: 5,
    actions: [{
      id: 'roll',
      label: t('roll'),
      value: expression,
      disabled: !remaining,
      effect: {
        type: 'roll', request, afterRoll: afterHitDie, isFinal: true,
      },
    }],
  }];
}
