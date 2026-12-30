import {
  getLanguage, inBothLanguages, t, type TranslationKey,
} from '@/shared/i18n';
import type { EditTarget } from '@/shared/sheet/editing';
import { nameOf, readCompanions } from '@/shared/sheet/companions';
import { canKeepAwake } from '@/shared/hooks/useScreenAwake';
import { DEFAULT_PREFERENCES, type Preferences } from '@/shared/preferences';
import { ABILITIES } from '@/shared/sheet/abilities';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import { fieldText } from '@/shared/sheet/fieldText';
import { filledRows, ROW_LISTS } from '@/shared/sheet/rowLists';
import { sectionLabelKey, type SectionId } from '@/shared/sheet/sections';
import type { SheetData } from '@/shared/sheet/types';
import { keepsItsTiles } from '@/shared/theme';
import type { IconName } from '@/shared/ui/common/Icon';
import { hasInspiration, nextLevel } from '@/features/character/model';
import { afterAttack } from '@/features/combat/model';
import type { DiceSetId, RollRequest } from '@/features/dice/model';
import { TOURS, toursFor } from '@/features/navigation/tours';
import { inspirationEntry } from './paletteAmounts';
import {
  browseEffect, diceColorEntries, diceSetEntries, themeEntries,
} from './paletteLooks';
import { turnEntries } from './paletteTurn';
import type { PaletteEffect, PaletteEntry, ShellCommand } from './paletteTypes';

/** The panels that need nothing but their name. */
type PanelKind = Exclude<EditTarget['kind'], 'row' | 'order' | 'ability' | 'levelGained'>;

export interface PaletteContext {
  data: SheetData;
  /** The blocks shown on the sheet. */
  visible: ReadonlySet<string>;
  /** What redoing would bring back. */
  lastUndone?: string | null;
  /** What undoing would take back, when there is something. */
  lastChange: string | null;
  /** What was rolled last, to be rolled again. */
  lastRoll?: RollRequest | null;
  characters: { id: string; label: string; detail: string }[];
  themes: readonly { value: string; labelKey: TranslationKey }[];
  /** The dice sets already found. */
  foundDice?: readonly DiceSetId[];
  isNotebookFound?: boolean;
  /** What this browser likes. */
  preferences?: Preferences;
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
  aliases?: readonly string[];
}

const command = (id: string, icon: IconName, {
  titleKey, title = t(titleKey), words = '', detail, shortcut, effect, rank = 11, aliases,
}: CommandOptions): PaletteEntry => ({
  key: `command-${id}`,
  icon,
  kind: t('paletteCommand'),
  title,
  detail,
  words: `${inBothLanguages(titleKey)} ${words}`,
  shortcut,
  aliases,
  rank,
  actions: [{ id: 'run', label: t('paletteRun'), effect }],
});

const shell = (name: ShellCommand, value?: string): PaletteEffect => ({ type: 'shell', command: name, value });

const panel = (kind: PanelKind): PaletteEffect => ({ type: 'edit', target: { kind } });

/** Those that are turned on or off without opening anything. */
const TOGGLES = [
  { id: 'dark-tiles', preference: 'darkTiles', words: 'mode theme sombre dark mode theme' },
  { id: 'keep-awake', preference: 'keepAwake', words: 'veille batterie sleep awake battery' },
  { id: 'key-shortcuts', preference: 'keyShortcuts', words: 'clavier keyboard' },
  { id: 'plain-sheet', preference: 'plainSheet', words: 'simple calme trouvailles calm quiet finds' },
  { id: 'animated-dice', preference: 'animatedDice', words: 'rapide 3d resultat fast result' },
  { id: 'reduce-motion', preference: 'reduceMotion', words: 'animations mouvement calme animation' },
  { id: 'critical-effects', preference: 'criticalEffects', words: 'critiques critique 20 1 scene critical' },
  { id: 'ask-roll-mode', preference: 'askRollMode', words: 'desavantage tactile ecran disadvantage touch finger' },
  { id: 'manual-throw', preference: 'manualDiceThrow', words: 'manuel main souris doigt manual hand' },
] as const;

/** As in the settings, those that would change nothing are left out. */
function hasSay(preference: (typeof TOGGLES)[number]['preference'], data: SheetData, { animatedDice, plainSheet }: Preferences, isNotebookFound: boolean) {
  if (preference === 'darkTiles') return !keepsItsTiles(fieldText(data.theme) || DEFAULT_THEME);
  if (preference === 'keepAwake') return canKeepAwake();
  // Nothing says that there is something to find.
  if (preference === 'plainSheet') return isNotebookFound || plainSheet;
  return animatedDice || !['criticalEffects', 'manualDiceThrow'].includes(preference);
}

function toggleEntries(data: SheetData, preferences: Preferences, isNotebookFound: boolean): PaletteEntry[] {
  return TOGGLES.filter(({ preference }) => hasSay(preference, data, preferences, isNotebookFound)).map(({ id, preference, words }) => {
    const isOn = preferences[preference];
    const message = t('paletteFact', { name: t(preference), value: t(isOn ? 'paletteOff' : 'paletteOn').toLocaleLowerCase() });
    const entry = command(id, 'settings', {
      titleKey: preference, words, detail: t(isOn ? 'paletteOn' : 'paletteOff'), effect: { type: 'preference', changes: { [preference]: !isOn }, message },
    });
    return { ...entry, actions: entry.actions.map((action) => ({ ...action, label: t(isOn ? 'paletteTurnOff' : 'paletteTurnOn') })) };
  });
}

/** Each ability has its own panel, and each list its order. Too many of them for the list of all the commands. */
const panelEntries = (data: SheetData): PaletteEntry[] => [
  ...ABILITIES.map(({ key, labelKey }) => command(`ability-${key}`, 'caracteristiques', {
    titleKey: labelKey, title: t('editNamed', { name: t(labelKey) }), words: 'modifier score caracteristique edit ability', effect: { type: 'edit', target: { kind: 'ability', ability: key } }, rank: 32,
  })),
  ...Object.values(ROW_LISTS).filter(({ key }) => filledRows(data, key).length > 1).map(({ key, section, names }) => {
    const titleKey = key === 'liens_magiques' ? 'magicItems' : sectionLabelKey(section as SectionId);
    return command(`order-${key}`, 'emplacements_sorts', {
      titleKey, title: t('orderRowsOf', { title: t(titleKey) }), words: `${names.join(' ')} ordonner ordre ranger reorder sort order`, effect: { type: 'edit', target: { kind: 'order', list: key } }, rank: 13,
    });
  }),
];

export function commandEntries({
  data, lastChange, lastUndone, lastRoll, characters, themes, foundDice = [], isNotebookFound = false, preferences = DEFAULT_PREFERENCES,
}: PaletteContext): PaletteEntry[] {
  const language = getLanguage();
  const nextLanguage = language === 'fr' ? 'en' : 'fr';
  const themeChoices = themeEntries(data, themes);
  const diceChoices = diceSetEntries(data, foundDice);
  const colorChoices = diceColorEntries(data);
  const wornIn = (entries: PaletteEntry[]) => entries.find(({ isWorn }) => isWorn)?.title;
  return [
    ...(lastChange ? [command('undo', 'undo', {
      titleKey: 'paletteUndo', words: 'defaire revenir ctrl z revert', detail: lastChange, shortcut: ['Ctrl', 'Z'], effect: shell('undo'), rank: 7,
    })] : []),
    ...(lastUndone ? [command('redo', 'redo', {
      titleKey: 'paletteRedo', words: 'refaire remettre ctrl y redo restore', detail: lastUndone, shortcut: ['Ctrl', 'Y'], effect: shell('redo'), rank: 7,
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
    command('identity', 'character', { titleKey: 'editIdentity', words: 'nom classe sous-classe niveau espece historique alignement experience name class subclass level species background alignment', effect: panel('identity') }),
    command('hit-points', 'heart', { titleKey: 'editHitPoints', words: 'pv maximum des de vie soigner temporaires hp hit dice heal temporary', effect: panel('hitPoints') }),
    command('states', 'heart', {
      titleKey: 'editStates', words: 'etat condition empoisonne concentration epuisement', shortcut: ['E'], effect: panel('states'),
    }),
    ...(nextLevel(data) ? [command('level-up', 'star', { titleKey: 'levelUp', words: 'niveau progression level xp', effect: panel('levelUp') })] : []),
    command('defense', 'maitrises', { titleKey: 'editDefense', words: 'ca armure bouclier vitesse initiative ac armor shield speed', effect: panel('defense') }),
    command('skills', 'caracteristiques', { titleKey: 'paletteEditSkills', words: 'competences maitrise expertise skills', effect: panel('skills') }),
    command('proficiencies', 'maitrises', {
      titleKey: 'paletteEditProficiencies', words: 'langues outils armures armes languages tools armor weapons', effect: panel('proficiencies'), aliases: ['langue', 'langues', 'language', 'languages'],
    }),
    command('coins', 'equipement', { titleKey: 'paletteEditCoins', words: 'argent monnaie pieces or bourse money purse coins gold', effect: panel('coins') }),
    command('story', 'header', { titleKey: 'paletteEditStory', words: 'personnalite ideal lien defaut traits apparence description background ideal bond flaw appearance', effect: panel('story') }),
    command('bag-notes', 'notes', { titleKey: 'paletteEditBagNotes', words: 'sac equipement bag', effect: panel('bagNotes') }),
    command('casting', 'sorts', { titleKey: 'editCasting', words: 'dd magie dc magic', effect: panel('casting') }),
    command('slots', 'emplacements_sorts', { titleKey: 'editSlots', words: 'nombre emplacement niveau magie pacte recuperer rendre number slot pact magic recover', effect: panel('slots') }),
    command('notes', 'notes', { titleKey: 'editNotes', words: 'journal carnet diary', effect: panel('notes') }),
    command('dice', 'die', {
      titleKey: 'openDice', words: 'lancer jet plateau roll tray', shortcut: ['D'], effect: shell('open-tool', 'dice'),
    }),
    command('appearance', 'character', {
      titleKey: 'editAppearance', words: 'portrait avatar style coller copier paste copy look', shortcut: ['A'], effect: panel('portrait'),
    }),
    command('theme', 'star', {
      titleKey: 'paletteChangeTheme', words: 'couleurs apparence colors look', detail: wornIn(themeChoices), effect: browseEffect('theme', language),
    }),
    ...(diceChoices.length ? [command('dice-set', 'die', {
      titleKey: 'paletteChangeDice', words: `${inBothLanguages('diceSet')} choisir choose`, detail: wornIn(diceChoices), effect: browseEffect('dice', language),
    })] : []),
    ...(colorChoices.length ? [command('dice-color', 'die', {
      titleKey: 'paletteChangeColor', words: 'd20 teinte colour color', detail: wornIn(colorChoices), effect: browseEffect('color', language),
    })] : []),
    command('companions', 'companions', {
      titleKey: 'openCompanions', words: `ami amis groupe tablee inviter partager portrait friends party invite share ${readCompanions(data).map(nameOf).join(' ')}`, shortcut: ['C'], effect: shell('open-tool', 'companions'),
    }),
    ...(readCompanions(data).length ? [command('party-photo', 'companions', {
      titleKey: 'partyPhoto', words: 'compagnons amis image partager friends picture share', effect: shell('open-tool', 'party-photo'),
    })] : []),
    command('layout', 'emplacements_sorts', {
      titleKey: 'paletteLayout', words: 'disposition ordre colonnes masquer afficher blocs layout panels move hide', shortcut: ['B'], effect: shell('open-tool', 'layout'),
    }),
    command('settings', 'settings', {
      titleKey: 'openSettings', words: 'reglages options preferences', shortcut: ['P'], effect: shell('open-tool', 'settings'),
    }),
    command('dice-settings', 'settings', { titleKey: 'diceSettings', words: 'reglages options couleur settings', effect: shell('open-tool', 'settings-dice') }),
    command('throw-settings', 'settings', { titleKey: 'paletteThrowSettings', words: 'reglages taille puissance rotation des options size power spin dice', effect: shell('open-tool', 'settings-throws') }),
    command('display-settings', 'settings', { titleKey: 'paletteDisplaySettings', words: 'reglages langue animations ecran options language screen', effect: shell('open-tool', 'settings-display') }),
    ...toggleEntries(data, preferences, isNotebookFound),
    command('history', 'history', {
      titleKey: 'paletteHistory', words: 'historique modifications changes', shortcut: ['H'], effect: shell('open-tool', 'history'),
    }),
    command('session', 'session', {
      titleKey: 'sessionSummary', words: 'nouvelle repartir zero new start over bilan seance statistiques stats resume chance partager image album passees precedentes recap share luck past', shortcut: ['S'], effect: shell('open-tool', 'session'),
    }),
    command('statistics', 'die', {
      titleKey: 'statistics', words: 'stats chance moyenne des depuis toujours total record average luck lifetime all time', effect: shell('open-tool', 'statistics'),
    }),
    ...(isNotebookFound ? [command('notebook', 'notebook', { titleKey: 'notebook', words: 'carnet trouvailles souvenirs cartes secrets notebook finds', effect: shell('open-tool', 'notebook') })] : []),
    command('shortcuts', 'info', {
      titleKey: 'help', words: 'clavier syntaxe raccourcis clavier keyboard', shortcut: ['?'], effect: shell('open-tool', 'shortcuts'),
    }),
    ...toursFor(data).map((id) => command(`guide-${id}`, 'tour', {
      titleKey: TOURS[id].titleKey, title: t('paletteGuide', { name: t(TOURS[id].titleKey) }), words: 'guide aide comment tutoriel tour rapide apprendre how help tutorial learn', effect: shell('guide', id), rank: 13,
    })),
    command('roster', 'character', {
      titleKey: 'paletteRoster', words: 'personnages fiches liste changer dupliquer supprimer sheets list switch duplicate delete', effect: shell('roster'), aliases: ['personnages', 'characters', 'fiches'],
    }),
    command('new-character', 'character', { titleKey: 'newCharacter', words: 'nouveau nouvelle personnage perso fiche new character sheet', effect: shell('new-character') }),
    command('import', 'file', { titleKey: 'importCharacter', words: 'charger ouvrir fichier json load open file', effect: shell('import') }),
    command('paste', 'file', { titleKey: 'pasteCharacterJson', words: 'coller personnage fiche importer import paste character', effect: shell('paste') }),
    command('export', 'file', { titleKey: 'paletteExport', words: 'sauvegarder telecharger json download backup save', effect: shell('export') }),
    command('import-all', 'file', { titleKey: 'importAllCharacters', words: 'restaurer sauvegarde collection restore backup', effect: shell('import-all') }),
    command('export-all', 'file', { titleKey: 'exportAllCharacters', words: 'sauvegarder sauvegarde collection backup save', effect: shell('export-all') }),
    command('file', 'file', { titleKey: 'paletteFile', words: 'fichier lier synchroniser sauvegarde file link sync', effect: shell('open-tool', 'file') }),
    command('json', 'file', {
      titleKey: 'openJsonEditor', words: 'json brut donnees raw data', effect: shell('json'), aliases: ['json'],
    }),
    command('portraits', 'companions', {
      titleKey: 'palettePortraits', words: 'application atelier pnj personnage non joueur jeton visage npc non player character token face app', detail: t('palettePortraitsDetail'), effect: shell('portraits'),
    }),
    command('language', 'tour', { titleKey: 'paletteLanguage', words: 'langue francais anglais english french language', effect: { type: 'language', language: nextLanguage } }),
    ...panelEntries(data),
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
    ...diceChoices,
    ...themeChoices,
    ...colorChoices,
  ];
}
