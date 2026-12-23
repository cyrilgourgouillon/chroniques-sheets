import {
  characterStates, currentRound, endFight, endingText, effectState, isPartSpent, nextTurn, startFight, TURN_PARTS, withEffect, withPart, type TurnPart,
} from '@/features/character/model';
import { inBothLanguages, t, type TranslationKey } from '@/shared/i18n';
import { roundsLeft } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteEntry } from './paletteTypes';
import { normalized } from './search';

const PART_NAMES: Record<TurnPart, TranslationKey> = { action: 'action', bonus: 'bonusAction', reaction: 'reaction' };

const command = (id: string, titleKey: TranslationKey, words: string, message: string, change: (data: SheetData) => SheetData, more: Partial<PaletteEntry> = {}): PaletteEntry => ({
  key: `command-${id}`,
  icon: 'combat',
  kind: t('paletteCommand'),
  title: t(titleKey),
  words: `${inBothLanguages(titleKey)} ${words}`,
  rank: 6,
  actions: [{ id: 'apply', label: t('paletteRun'), effect: { type: 'change', change, message } }],
  ...more,
});

/** Outside a fight, only its start. During one, the next turn and what is left of this one. */
export function turnEntries(data: SheetData): PaletteEntry[] {
  const round = currentRound(data);
  if (round === null) return [command('fight', 'startFight', 'nouveau tour combat initiative new fight round turn', t('fightStarted'), startFight, { rank: 9, shortcut: ['T'] })];
  const next = t('turnStarted', { round: round + 1 });
  return [
    command('turn', 'nextTurn', 'tour suivant combat next round turn', [next, endingText(data)].filter(Boolean).join('. '), nextTurn, { detail: next, shortcut: ['T'] }),
    ...TURN_PARTS.map((part) => {
      const isSpent = isPartSpent(data, part);
      const title = t(isSpent ? 'paletteRestorePart' : 'paletteSpendPart', { name: t(PART_NAMES[part]) });
      return command(`turn-${part}`, PART_NAMES[part], '', title, (sheet) => withPart(sheet, part, !isSpent), { title });
    }),
    command('fight', 'endFight', 'combat arreter terminer fight stop', t('fightEnded'), endFight, { rank: 9 }),
  ];
}

const EFFECT = /^(?:effet|effect)\s*:?\s+(\S.*?)(?:\s+(\d{1,3})(?:\s*(?:tours?|rounds?))?)?$/is;

/** `effet bénédiction 10`: noted with its rounds, or without. */
export function effectEntries(data: SheetData, input: string): PaletteEntry[] {
  const [, name, count] = EFFECT.exec(input.trim()) ?? [];
  if (!name) return [];
  const running = characterStates(data).find(({ id }) => id.startsWith(effectState('')) && normalized(id) === normalized(effectState(name)));
  const effect = running?.label ?? name.charAt(0).toLocaleUpperCase() + name.slice(1);
  const rounds = Number(count) || null;
  const lasting = rounds ?? roundsLeft(data, effectState(effect));
  const title = t('paletteAddEffect', { name: effect });
  const detail = lasting === null ? undefined : t(lasting === 1 ? 'oneRound' : 'roundCount', { count: lasting });
  return [{
    key: 'effect',
    icon: 'heart',
    kind: t('states'),
    title,
    detail,
    rank: 0,
    actions: [{
      id: 'apply', label: t('paletteApply'), effect: { type: 'change', change: (sheet) => withEffect(sheet, effect, rounds), message: [title, detail].filter(Boolean).join(', ') },
    }],
  }];
}
