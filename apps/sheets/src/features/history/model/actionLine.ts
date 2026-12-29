import { DEATH_SAVE_ACTION, restOf } from '@/features/character/model';
import { t } from '@/shared/i18n';
import { COIN_TYPES } from '@/shared/sheet/currency';
import { readHitPoints, sheetAfterChange, type SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import type { IconName } from '@/shared/ui/common/Icon';
import { namedChanges, type NamedChange } from './changeNames';

type Entry = SheetHistoryEntry<SheetData>;

/** The parts of a sheet that an action may be about. */
const KIND_ICONS = {
  life: 'heart', combat: 'combat', magic: 'sorts', bag: 'equipement', story: 'notes', sheet: 'character',
} as const satisfies Record<string, IconName>;
type ActionKind = keyof typeof KIND_ICONS;

/** What an action was, as it is told in one line. */
export interface ActionLine {
  kind: ActionKind;
  icon: IconName;
  title: string;
  /** What it adds or takes away, when that is a number: `+8`. */
  delta?: string;
  /** Hit points: for better or for worse. */
  tone?: 'gain' | 'loss';
  changes: NamedChange[];
}

const FIELDS_OF_KIND: readonly (readonly [ActionKind, RegExp])[] = [
  ['life', /^(points_vie_|des_vie|mort_|etats$|epuisement$|concentration|effets$|durees$|inspiration$)/],
  ['magic', /^(sort\d|sorts_|emplacement_sort|caracteristique_incantation$|dd_sauvegarde$|bonus_attaque_sort$|magie_pacte$|progression_sorts$)/],
  ['bag', /^(inventaire|lien_magique|liens_magiques|equipement$)/],
  ['story', /^(quete|notes$|compagnon|apparence$|trait_personnalite$|ideal$|lien$|defaut$)/],
  ['combat', /^(arme\d|armes_lignes|capacite|tour(_|$)|classe_armure$|bouclier$|initiative$|vitesse$)/],
];
const COINS: ReadonlySet<string> = new Set(COIN_TYPES);
const kindOf = (field: string): ActionKind => (COINS.has(field) ? 'bag' : FIELDS_OF_KIND.find(([, fields]) => fields.test(field))?.[0] ?? 'sheet');

const HIT_POINTS = new Set(['points_vie_actuel', 'points_vie_temp']);
/** They are counted, but the difference tells nothing. */
const WITHOUT_DELTA = new Set(['tour', 'classe_armure', 'initiative']);
const signed = (amount: number) => `${amount < 0 ? '−' : '+'}${Math.abs(amount)}`;

/** `4` and `7` are three apart, and so are `4 / 7` and `1 / 7`. */
function differenceOf({ before = '', after = '' }: NamedChange) {
  const [then, now] = [before, after].map((text) => /^(-?\d+)(?: \/ (\d+))?$/.exec(text));
  if (!then || !now || then[2] !== now[2]) return 0;
  return Number(now[1]) - Number(then[1]);
}

/** Damage and healing, whatever else they bring with them. A higher maximum is neither. */
function woundOf(entry: Entry): Pick<ActionLine, 'title' | 'delta' | 'tone'> | null {
  const fields = entry.changes.map(({ field }) => field);
  if (!fields.some((field) => HIT_POINTS.has(field)) || fields.includes('points_vie_max') || fields.includes('niveau')) return null;
  const [was, is] = [readHitPoints(entry.before), readHitPoints(sheetAfterChange(entry))];
  const [current, temporary] = [is.current - was.current, is.temporary - was.temporary];
  if (current + temporary < 0) return { title: t('damage'), delta: signed(current + temporary), tone: 'loss' };
  if (current > 0) return { title: t('healing'), delta: signed(current), tone: 'gain' };
  return temporary > 0 ? { title: t('temporaryHitPoints'), delta: signed(temporary), tone: 'gain' } : null;
}

/** “Hit points”, “Rapier and Dagger”, “Hit points and 4 others”. */
function namesOf(changes: readonly NamedChange[]) {
  const [first, ...others] = [...new Set(changes.map(({ subject }) => subject))];
  if (!first) return t('sheetChanged');
  if (!others.length) return first;
  return others.length === 1 ? t('changedTogether', { first, second: others[0] }) : t('changedWithOthers', { first, count: others.length });
}

export function describeAction(entry: Entry): ActionLine {
  const changes = namedChanges(entry);
  const rest = restOf(entry.mergeKey);
  if (entry.label) {
    return {
      kind: 'sheet', icon: 'file', title: entry.label, changes,
    };
  }
  if (rest) {
    return {
      kind: 'life', icon: rest === 'long' ? 'longRest' : 'shortRest', title: t(rest === 'long' ? 'longRest' : 'shortRest'), changes,
    };
  }
  const wound = woundOf(entry);
  const fields = entry.changes.map(({ field }) => field);
  const main = fields.find((field) => changes.some(({ id }) => id === field)) ?? fields[0] ?? '';
  const kind = wound ? 'life' : kindOf(main);
  const icon = KIND_ICONS[kind];
  if (entry.mergeKey === `action:${DEATH_SAVE_ACTION}`) {
    return {
      kind, icon: 'die', title: t('deathSave'), changes,
    };
  }
  if (wound) {
    return {
      kind, icon, changes, ...wound,
    };
  }
  const difference = changes.length === 1 && !WITHOUT_DELTA.has(changes[0].id) ? differenceOf(changes[0]) : 0;
  const isMoney = changes.length > 0 && changes.every(({ id }) => COINS.has(id));
  const unit = isMoney ? ` ${changes[0].subject.toLowerCase()}` : '';
  return {
    kind, icon, title: isMoney ? t('purse') : namesOf(changes), changes, ...(difference ? { delta: `${signed(difference)}${unit}` } : {}),
  };
}

/** The action in a few words, for a message: “Damage −12”. */
export function historyTitle(entry: Entry) {
  const { title, delta } = describeAction(entry);
  return [title, delta].filter(Boolean).join(' ');
}
