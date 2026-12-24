import {
  activeConditions, characterStates, DEATH_SAVE_FAILURE, DEATH_SAVE_SUCCESS, deathSaveMarks, stateLabel,
} from '@/features/character/model';
import { spellSlotRows } from '@/features/magic/model';
import { t, type TranslationKey } from '@/shared/i18n';
import { ABILITIES, SKILLS } from '@/shared/sheet/abilities';
import { nameOf, readCompanions } from '@/shared/sheet/companions';
import { COIN_TYPES } from '@/shared/sheet/currency';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetHistoryEntry } from '@/shared/sheet/model';
import { classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { QUEST_STATUSES } from '@/shared/sheet/questStatuses';
import { rowTitleField, type RowListKey } from '@/shared/sheet/rowLists';
import type { SheetData } from '@/shared/sheet/types';

export interface NamedChange {
  id: string;
  /** What the player knows it as: “Hit points”, or the name of a weapon. */
  subject: string;
  /** Which part of it, for something that has several. */
  detail?: string;
  /** Left out when the values would mean nothing on screen. */
  before?: string;
  after?: string;
  /** A long text, better read as a comparison. */
  isText?: boolean;
}

const FIELD_NAMES: Record<string, TranslationKey> = {
  nom_personnage: 'characterName',
  classe: 'characterClass',
  sous_classe: 'subclass',
  espece: 'species',
  historique: 'characterBackground',
  alignement: 'alignment',
  niveau: 'level',
  px: 'xp',
  inspiration: 'inspiration',
  etats: 'states',
  epuisement: 'exhaustion',
  concentration: 'concentration',
  effets: 'effects',
  tour: 'round',
  tour_action: 'action',
  tour_bonus: 'bonusAction',
  tour_reaction: 'reaction',
  points_vie_actuel: 'hitPointsLabel',
  points_vie_temp: 'temporaryHitPoints',
  points_vie_max: 'maximumHitPoints',
  des_vie: 'hitDice',
  des_vie_max: 'hitDice',
  des_vie_type: 'hitDie',
  classe_armure: 'armorClass',
  bouclier: 'shield',
  initiative: 'initiative',
  vitesse: 'speed',
  perception_passive: 'passivePerception',
  bonus_maitrise: 'proficiencyBonus',
  caracteristique_incantation: 'spellcastingAbility',
  dd_sauvegarde: 'spellSaveDc',
  bonus_attaque_sort: 'spellAttack',
  magie_pacte: 'pactMagic',
  progression_sorts: 'slotsProgressionName',
  armures_legeres: 'lightArmor',
  armures_intermediaires: 'mediumArmor',
  armures_lourdes: 'heavyArmor',
  armures_boucliers: 'shields',
  armes_maitrises: 'weapons',
  outils_maitrises: 'tools',
  langues: 'languages',
  apparence: 'appearance',
  trait_personnalite: 'personality',
  ideal: 'idealLabel',
  lien: 'bondLabel',
  defaut: 'flawLabel',
  equipement: 'bagNotes',
  notes: 'notes',
  theme: 'sheetAppearance',
  jeu_de_des: 'diceSet',
  couleur_d20: 'd20Color',
  tile_layout: 'panelLayout',
  jets_favoris: 'diceFavorites',
  tri_competences: 'skills',
};
/** Stored in a form that would not be readable. */
const WITHOUT_VALUE = new Set(['theme', 'jeu_de_des', 'couleur_d20', 'tile_layout', 'jets_favoris', 'tri_competences']);

/** An empty amount is worth nothing, not unknown. */
const AMOUNTS = new Set<string>(['epuisement', 'points_vie_actuel', 'points_vie_temp', 'px', 'quantite', ...COIN_TYPES]);

const COLUMN_NAMES: Record<string, TranslationKey> = {
  nom: 'name',
  titre: 'name',
  notes: 'notes',
  description: 'effect',
  jets: 'otherRolls',
  combat: 'keepAtHand',
  degats_de: 'damageDice',
  type_degats: 'damageType',
  bonus: 'attackBonus',
  bonus_degats: 'damageBonus',
  maitrise: 'proficientWeapon',
  caracteristique: 'ability',
  munition: 'ammunition',
  usages_max: 'numberOfUses',
  niveau: 'level',
  temps: 'castingTime',
  portee: 'range',
  concentration: 'concentration',
  rituel: 'ritual',
  materiel: 'component',
  quantite: 'quantity',
  statut: 'status',
  pnj: 'questGiver',
  lieu: 'location',
  recompense: 'reward',
};
const ROW_FIELD = /^(arme|capacite|sort|inventaire|lien_magique|quete)(\d+)(?:_(.+))?$/;
const LIST_OF_PREFIX: Record<string, RowListKey> = {
  arme: 'armes', capacite: 'capacites', sort: 'sorts', inventaire: 'inventaire', lien_magique: 'liens_magiques', quete: 'quetes',
};
/** Written along with another field, for older versions. */
const SHADOW_FIELD = /^(concentration_dd|arme\d+_degats|sort\d+_cantrip|capacite_utilisee\d+|capacite\d+_(innee|repos_court|repos_long|recup_.+)|\w+_replie|\w+_lignes)$/;
const SPELL_SLOT = /^emplacement_sort_(\d+)_\d+$/;
const COMPANION_FIELD = /^compagnon\d+_/;

function readable(value: unknown, { isFlag, isAmount }: { isFlag: boolean; isAmount: boolean }): string {
  if (isFlag) return t(value === true || value === 'true' ? 'yes' : 'no');
  if (Array.isArray(value)) {
    return value.map((item) => (item && typeof item === 'object' ? fieldText((item as Record<string, unknown>).expression) : fieldText(item))).filter(Boolean).join(', ');
  }
  const text = fieldText(value).trim();
  if (isAmount && !text) return '0';
  const known = ABILITIES.find(({ key }) => key === text) ?? QUEST_STATUSES.find(({ value: status }) => status === text);
  return known ? t(known.labelKey) : text;
}

const isFlagValue = (value: unknown) => ['true', 'false', true, false].includes(value as string | boolean);

type Change = SheetHistoryEntry<SheetData>['changes'][number];

function nameChange(change: Change, before: SheetData, after: SheetData): NamedChange | null {
  const { field, textArea } = change;
  if (SHADOW_FIELD.test(field)) return null;
  const counted = (key: string, subject: string, read: (sheet: SheetData) => string): NamedChange => ({
    id: key, subject, before: read(before), after: read(after),
  });
  if (field.startsWith(DEATH_SAVE_SUCCESS)) return counted(DEATH_SAVE_SUCCESS, t('restSaveSuccesses'), (sheet) => String(deathSaveMarks(sheet, DEATH_SAVE_SUCCESS)));
  if (field.startsWith(DEATH_SAVE_FAILURE)) return counted(DEATH_SAVE_FAILURE, t('restSaveFailures'), (sheet) => String(deathSaveMarks(sheet, DEATH_SAVE_FAILURE)));
  const slot = Number(SPELL_SLOT.exec(field)?.[1]);
  if (slot) {
    return counted(`slot-${slot}`, t('slotsOfLevel', { level: slot }), (sheet) => {
      const level = spellSlotRows(sheet).find(({ spellLevel }) => spellLevel === slot);
      return level ? `${level.total - level.spent} / ${level.total}` : '';
    });
  }
  if (field.startsWith('avatar_')) return { id: 'avatar', subject: t('portrait') };
  if (COMPANION_FIELD.test(field)) {
    const [then, now] = [before, after].map((sheet) => readCompanions(sheet).map(nameOf).join(', '));
    // The same ones, but one of them has a new portrait.
    return { id: 'compagnons', subject: t('companions'), ...(then === now ? { detail: t('portrait') } : { before: then, after: now }) };
  }
  if (field === 'durees') return counted(field, t('durations'), (sheet) => characterStates(sheet).filter(({ rounds }) => rounds !== null).map(stateLabel).join(', '));
  if (field === 'etats') return counted(field, t('states'), (sheet) => activeConditions(sheet).map(({ labelKey }) => t(labelKey)).join(', '));

  const [, prefix, number, column] = ROW_FIELD.exec(field) ?? [];
  const kind = {
    isFlag: isFlagValue(change.before) || isFlagValue(change.after),
    isAmount: AMOUNTS.has(column ?? field),
  };
  const values = WITHOUT_VALUE.has(field) ? {} : {
    before: readable(change.before, kind), after: readable(change.after, kind), isText: textArea,
  };
  if (prefix) {
    const row = Number(number) - 1;
    const title = rowTitleField(LIST_OF_PREFIX[prefix], row);
    const subject = fieldText(after[title]).trim() || fieldText(before[title]).trim() || t('untitled');
    if (column === 'usages_depenses') {
      return counted(field, subject, (sheet) => {
        const usage = classFeatureUsage(sheet, row);
        return usage ? `${usage.remaining} / ${usage.maximum}` : '';
      });
    }
    const columnName = COLUMN_NAMES[column ?? 'nom'];
    return {
      id: field,
      subject,
      detail: columnName ? t(columnName) : column.replaceAll('_', ' '),
      ...values,
    };
  }
  const ability = ABILITIES.find(({ key }) => key === field || field === `save_${key}`);
  if (ability) {
    return {
      id: field, subject: t(ability.labelKey), detail: field === ability.key ? undefined : t('savingThrow'), ...values,
    };
  }
  const skill = SKILLS.find(({ key }) => key === field || field === `${key}_particularite`);
  if (skill) {
    return {
      id: field, subject: t(skill.labelKey), detail: t(field === skill.key ? 'proficiencyLabel' : 'expertise'), ...values,
    };
  }
  const coin = COIN_TYPES.find((type) => type === field);
  if (coin) return { id: field, subject: t(coin), ...values };
  return { id: field, subject: FIELD_NAMES[field] ? t(FIELD_NAMES[field]) : field.replaceAll('_', ' '), ...values };
}

/** What an action did, in the words of the sheet. Boxes that count together make a single change. */
export function namedChanges({ before, changes }: SheetHistoryEntry<SheetData>): NamedChange[] {
  const after = { ...before };
  changes.forEach((change) => { after[change.field] = change.after; });
  const named = new Map<string, NamedChange>();
  changes.forEach((change) => {
    const name = nameChange(change, before, after);
    if (name && !named.has(name.id)) named.set(name.id, name);
  });
  // An amount that goes from nothing to 0 has not changed for the player.
  return [...named.values()].filter((change) => change.before === undefined || change.before !== change.after);
}

/** “Hit points”, “Rapier and Dagger”, “Hit points and 4 others”. */
export function historyTitle(entry: SheetHistoryEntry<SheetData>): string {
  if (entry.label) return entry.label;
  const [first, ...others] = [...new Set(namedChanges(entry).map(({ subject }) => subject))];
  if (!first) return t('sheetChanged');
  if (!others.length) return first;
  return others.length === 1 ? t('changedTogether', { first, second: others[0] }) : t('changedWithOthers', { first, count: others.length });
}
