import {
  getLanguage, inBothLanguages, t, type TranslationKey,
} from '@/shared/i18n';
import type { EditTarget } from '@/shared/sheet/editing';
import { nameOf, readCompanions } from '@/shared/sheet/companions';
import type { SheetData } from '@/shared/sheet/types';
import type { IconName } from '@/shared/ui/common/Icon';
import { hasInspiration, nextLevel } from '@/features/character/model';
import { afterAttack } from '@/features/combat/model';
import type { DiceSetId, RollRequest } from '@/features/dice/model';
import { TOURS, toursFor } from '@/features/navigation/tours';
import { inspirationEntry } from './paletteAmounts';
import { diceSetEntries } from './paletteDice';
import { turnEntries } from './paletteTurn';
import type { PaletteEffect, PaletteEntry, ShellCommand } from './paletteTypes';

/** The panels that need nothing but their name. */
type PanelKind = Exclude<EditTarget['kind'], 'row' | 'order' | 'ability' | 'levelGained'>;

export interface PaletteContext {
  data: SheetData;
  /** The blocks shown on the sheet. */
  visible: ReadonlySet<string>;
  /** What undoing would take back, when there is something. */
  lastChange: string | null;
  /** What was rolled last, to be rolled again. */
  lastRoll?: RollRequest | null;
  characters: { id: string; label: string; detail: string }[];
  themes: readonly { value: string; labelKey: TranslationKey }[];
  /** The dice sets already found. */
  foundDice?: readonly DiceSetId[];
  isNotebookFound?: boolean;
}

interface CommandOptions {
  titleKey: TranslationKey;
  /** When the name of the command says more than its usual title. */
  title?: string;
  /** Other ways to ask for it, in either language. */
  words?: string;
  detail?: string;
  shortcut?: readonly string[];
  effect: PaletteEffect;
  rank?: number;
}

const command = (id: string, icon: IconName, {
  titleKey, title = t(titleKey), words = '', detail, shortcut, effect, rank = 11,
}: CommandOptions): PaletteEntry => ({
  key: `command-${id}`,
  icon,
  kind: t('paletteCommand'),
  title,
  detail,
  words: `${inBothLanguages(titleKey)} ${words}`,
  shortcut,
  rank,
  actions: [{ id: 'run', label: t('paletteRun'), effect }],
});

const shell = (name: ShellCommand, value?: string): PaletteEffect => ({ type: 'shell', command: name, value });

const panel = (kind: PanelKind): PaletteEffect => ({ type: 'edit', target: { kind } });

export function commandEntries({
  data, lastChange, lastRoll, characters, themes, foundDice = [], isNotebookFound = false,
}: PaletteContext): PaletteEntry[] {
  const nextLanguage = getLanguage() === 'fr' ? 'en' : 'fr';
  return [
    ...(lastChange ? [command('undo', 'undo', {
      titleKey: 'paletteUndo', words: 'defaire revenir ctrl z revert', detail: lastChange, shortcut: ['Ctrl', 'Z'], effect: shell('undo'), rank: 7,
    })] : []),
    ...(lastRoll ? [command('again', 'reroll', {
      titleKey: 'diceReroll', title: t('paletteRollAgain', { label: lastRoll.label }), words: 'encore relancer refaire rejouer again repeat reroll', effect: { type: 'roll', request: lastRoll, afterRoll: afterAttack(data, lastRoll) }, rank: 7,
    })] : []),
    command('rest-court', 'shortRest', {
      titleKey: 'shortRest', words: 'repos rest dormir', effect: panel('shortRest'), rank: 7,
    }),
    command('rest-long', 'longRest', {
      titleKey: 'longRest', words: 'repos rest dormir nuit', effect: panel('longRest'), rank: 7,
    }),
    ...turnEntries(data),
    { ...inspirationEntry(data, !hasInspiration(data)), rank: 11, shortcut: ['I'] },
    command('identity', 'character', { titleKey: 'editIdentity', words: 'nom classe niveau espece historique name class level species background', effect: panel('identity') }),
    command('hit-points', 'heart', { titleKey: 'editHitPoints', words: 'pv maximum des de vie hp hit dice', effect: panel('hitPoints') }),
    command('states', 'heart', {
      titleKey: 'editStates', words: 'etat condition empoisonne concentration epuisement', shortcut: ['E'], effect: panel('states'),
    }),
    ...(nextLevel(data) ? [command('level-up', 'star', { titleKey: 'levelUp', words: 'niveau progression level xp', effect: panel('levelUp') })] : []),
    command('defense', 'maitrises', { titleKey: 'editDefense', words: 'ca armure bouclier vitesse initiative ac armor shield speed', effect: panel('defense') }),
    command('casting', 'sorts', { titleKey: 'editCasting', words: 'dd magie dc magic', effect: panel('casting') }),
    command('slots', 'emplacements_sorts', { titleKey: 'editSlots', words: 'nombre emplacement niveau magie pacte number slot pact magic', effect: panel('slots') }),
    command('notes', 'notes', { titleKey: 'editNotes', words: 'journal carnet diary', effect: panel('notes') }),
    command('dice', 'die', {
      titleKey: 'openDice', words: 'lancer jet plateau roll tray', shortcut: ['D'], effect: shell('open-tool', 'dice'),
    }),
    command('appearance', 'character', {
      titleKey: 'editAppearance', words: 'portrait avatar', shortcut: ['A'], effect: panel('portrait'),
    }),
    command('companions', 'companions', {
      titleKey: 'openCompanions', words: `ami amis groupe tablee inviter partager portrait friends party invite share ${readCompanions(data).map(nameOf).join(' ')}`, shortcut: ['C'], effect: shell('open-tool', 'companions'),
    }),
    command('layout', 'emplacements_sorts', {
      titleKey: 'paletteLayout', words: 'disposition ordre colonnes masquer afficher blocs layout panels move hide', shortcut: ['B'], effect: shell('open-tool', 'layout'),
    }),
    command('settings', 'settings', {
      titleKey: 'openSettings', words: 'reglages options preferences', shortcut: ['P'], effect: shell('open-tool', 'settings'),
    }),
    command('history', 'history', {
      titleKey: 'paletteHistory', words: 'historique modifications changes', shortcut: ['H'], effect: shell('open-tool', 'history'),
    }),
    command('session', 'session', {
      titleKey: 'sessionSummary', words: 'bilan seance statistiques stats resume chance partager image recap share luck', shortcut: ['S'], effect: shell('open-tool', 'session'),
    }),
    command('statistics', 'die', {
      titleKey: 'statistics', words: 'stats chance moyenne des depuis toujours total record average luck lifetime all time', effect: shell('open-tool', 'statistics'),
    }),
    ...(isNotebookFound ? [command('notebook', 'notebook', { titleKey: 'notebook', words: 'carnet trouvailles souvenirs cartes secrets notebook finds', effect: shell('open-tool', 'notebook') })] : []),
    command('shortcuts', 'info', {
      titleKey: 'openKeyboardShortcuts', words: 'aide clavier syntaxe help keyboard', shortcut: ['?'], effect: shell('open-tool', 'shortcuts'),
    }),
    ...toursFor(data).map((id) => command(`guide-${id}`, 'tour', {
      titleKey: TOURS[id].titleKey, title: t('paletteGuide', { name: t(TOURS[id].titleKey) }), words: 'guide aide comment tutoriel tour rapide apprendre how help tutorial learn', effect: shell('guide', id), rank: 13,
    })),
    command('export', 'file', { titleKey: 'paletteExport', words: 'sauvegarder telecharger json download backup save', effect: shell('export') }),
    command('language', 'tour', { titleKey: 'paletteLanguage', words: 'langue francais anglais english french language', effect: { type: 'preference', language: nextLanguage } }),
    ...characters.map(({ id, label, detail }): PaletteEntry => ({
      key: `character-${id}`,
      icon: 'character',
      kind: t('paletteCharacter'),
      title: label,
      detail,
      words: `${inBothLanguages('paletteCharacter')} changer ouvrir switch`,
      rank: 8,
      actions: [{ id: 'open', label: t('paletteOpen'), effect: shell('character', id) }],
    })),
    ...diceSetEntries(data, foundDice),
    ...themes.filter(({ value }) => value !== (data.theme || 'fighter')).map(({ value, labelKey }): PaletteEntry => ({
      key: `theme-${value}`,
      icon: 'star',
      kind: t('paletteTheme'),
      title: t('paletteThemeNamed', { theme: t(labelKey) }),
      words: `${inBothLanguages(labelKey)} ${inBothLanguages('paletteTheme')} couleur color`,
      rank: 14,
      actions: [{ id: 'apply', label: t('paletteApply'), effect: { type: 'change', change: (current) => ({ ...current, theme: value }), message: t('paletteThemeNamed', { theme: t(labelKey) }) } }],
    })),
  ];
}
