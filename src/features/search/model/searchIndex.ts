import { t } from '@/shared/i18n';
/**
 * The sheet search index: one flat entry per thing a player can jump to, plus
 * the grouping the results panel displays. Pure functions over the field map.
 */
import { ABILITIES, SKILLS } from '@/shared/sheet/abilities';
import { QUEST_STATUSES } from '@/shared/sheet/questStatuses';
import {
  CLASS_FEATURES, INVENTORY, MAGIC_ITEMS, QUESTS, SPELLS, WEAPONS,
} from '../../../shared/sheet/sheetLists';
import { SECTIONS, sectionAnchor } from '../../../shared/sheet/sections';
import { listRowCount } from '../../../shared/sheet/model/sheetRows';
import { CLASS_FEATURE_RESTS, classFeatureRecovery, classFeatureUsage } from '../../../shared/sheet/model/classFeatureUsage';
import { weaponAttackBonus, weaponDetails } from '../../combat/model/weaponMath';
import { range } from '../../../shared/utils/range';
import {
  abilityModifier, formatModifier, savingThrowBonus, skillBonus,
} from '../../character/model/characterMath';
import { matchingEntries, normalized, scopedSearch } from './search';
import { isCantrip } from '../../magic/model/spells';

export type SheetValues = Record<string, unknown>;

export type SearchBadge = {
  label: string;
  value: string;
  tone?: string;
};

export type SearchEntry = {
  /** Stable identity: the field, the selector, or the title as a last resort. */
  key: string;
  title: string;
  detail?: string;
  preview?: string;
  badges: SearchBadge[];
  largeText?: Array<{ text: string; normalized: string }>;
  searchText: string;
  hideDetail?: boolean;
  field?: string;
  targetSelector?: string;
  section: string;
  row?: number;
  kind?: 'section';
  matchContext?: string;
};

export type SearchGroup = {
  section: string;
  label: string;
  entries: SearchEntry[];
};

export const MAX_SEARCH_RESULTS = 8;

/**
 * Imported sheets may hold numbers or objects where a string is expected:
 * numbers are kept, anything else that is not text becomes empty.
 */
export const safeText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
};

const cell = (data: SheetValues, field: string) => safeText(data[field]).trim();

/** `'💪 Force'` → `'Force'`. */
export const withoutIcon = (label: string) => label.replace(/^\S+\s/, '');

export function sectionLabel(id: string) {
  const section = SECTIONS.find((entry) => entry.id === id);
  return section ? t(section.labelKey) : undefined;
}

const badge = (label: string, value: string, tone = 'category'): SearchBadge => ({ label, value, tone });

/* ------------------------------------------------------------------ inventory */

export type InventoryItem = { row: number; itemName: string; quantity: number };

export const inventoryQuantity = (data: SheetValues, row: number) => Math.max(
  0,
  Number.parseInt(safeText(data[INVENTORY.field(row, 'quantite')]), 10) || 0,
);

/** Every named inventory row, with its stock (empty stock included). */
export const inventoryItems = (data: SheetValues): InventoryItem[] => range(listRowCount(data, INVENTORY))
  .map((row) => ({ row, itemName: cell(data, INVENTORY.field(row, 'nom')), quantity: inventoryQuantity(data, row) }))
  .filter(({ itemName }) => itemName);

export const findInventoryItem = (items: InventoryItem[], name: string) => {
  const needle = normalized(name.trim());
  return items.find(({ itemName }) => normalized(itemName) === needle);
};

/* ---------------------------------------------------------------------- index */

type AddRowsOptions = {
  detailFields?: string[];
  largeTextFields?: string[];
  previewFields?: string[];
  hideDetail?: boolean;
  badges?: (row: number) => SearchBadge[];
};

export function buildSearchIndex(data: SheetValues): SearchEntry[] {
  const entries: SearchEntry[] = [];

  SECTIONS.forEach(({ id, label, labelKey }) => {
    const title = t(labelKey);
    const targetSelector = `#${sectionAnchor(id)}`;
    entries.push({
      key: targetSelector, title, badges: [], searchText: title === label ? label : `${label} ${title}`, section: id, kind: 'section', targetSelector,
    });
  });

  ABILITIES.forEach((ability) => {
    const score = cell(data, ability.key) || '—';
    const modifier = formatModifier(abilityModifier(data[ability.key]));
    const save = formatModifier(savingThrowBonus(data, ability.key));
    entries.push({
      key: ability.key,
      title: withoutIcon(t(ability.labelKey)),
      badges: [
        badge(t('score'), score, 'score'),
        badge(t('mod'), modifier, 'modifier'),
        badge(t('savingThrow'), save, save.startsWith('-') ? 'negative' : 'positive'),
      ],
      searchText: `${ability.label} ${t(ability.labelKey)} ${t('savingThrow')} ${score} ${modifier} ${save} jet de sauvegarde sauvegarde`,
      section: 'caracteristiques',
      field: ability.key,
    });
  });

  SKILLS.forEach((skill) => {
    const ability = ABILITIES.find(({ key }) => key === skill.ability);
    const abilityLabel = ability ? withoutIcon(t(ability.labelKey)) : skill.ability;
    const bonus = formatModifier(skillBonus(data, skill));
    const targetSelector = `[data-skill="${skill.key}"]`;
    entries.push({
      key: targetSelector,
      title: t(skill.labelKey),
      detail: t('skillWithDetail', { detail: abilityLabel }),
      badges: [badge(t('searchBonus'), bonus, bonus.startsWith('-') ? 'negative' : 'positive')],
      searchText: `${skill.label} ${t(skill.labelKey)} ${skill.ability} ${abilityLabel} ${bonus}`,
      section: 'caracteristiques',
      targetSelector,
    });
  });

  const addRows = (list, section: string, titleField = 'nom', options: AddRowsOptions = {}) => {
    const {
      detailFields = [], largeTextFields = [], previewFields = [], hideDetail, badges: rowBadges = () => [],
    } = options;
    range(listRowCount(data, list)).forEach((row) => {
      const field = list.field(row, titleField);
      const title = cell(data, field);
      if (!title) return;
      const values = (fields: string[]) => fields.map((name) => cell(data, list.field(row, name))).filter(Boolean);
      const badges = rowBadges(row);
      entries.push({
        key: field,
        title,
        detail: values(detailFields).join(' · '),
        preview: values(previewFields).join('\n'),
        badges,
        largeText: values(largeTextFields).map((text) => ({ text, normalized: normalized(text) })),
        searchText: [
          title,
          values(detailFields.filter((name) => !largeTextFields.includes(name))).join(' · '),
          ...badges.flatMap(({ label, value }) => [label, value]),
        ].join(' '),
        hideDetail,
        field,
        section,
        row,
      });
    });
  };

  addRows(SPELLS, 'sorts', 'nom', {
    detailFields: ['notes'],
    previewFields: ['notes'],
    largeTextFields: ['notes'],
    hideDetail: true,
    badges: (row) => [
      badge(t('levelLabel'), isCantrip(data, row) ? t('searchCantrip') : cell(data, SPELLS.field(row, 'niveau')) || '—', 'score'),
    ],
  });
  addRows(WEAPONS, 'armes', 'nom', {
    detailFields: ['notes'],
    previewFields: ['notes'],
    largeTextFields: ['notes'],
    hideDetail: true,
    badges: (row) => {
      const weapon = weaponDetails(data, row);
      const bonus = formatModifier(weaponAttackBonus(data, row));
      const damage = [weapon.damageDice, weapon.damageType].filter(Boolean).join(' ');
      return [
        ...(weapon.bonus || weapon.proficient ? [badge(t('attack'), bonus, 'modifier')] : []),
        ...(damage ? [badge(t('damage'), damage, 'score')] : []),
      ];
    },
  });
  addRows(INVENTORY, 'equipement', 'nom', {
    badges: (row) => [badge(t('quantity'), String(inventoryQuantity(data, row)), 'score')],
  });
  addRows(MAGIC_ITEMS, 'equipement');
  addRows(CLASS_FEATURES, 'capacites', 'titre', {
    detailFields: ['description'],
    previewFields: ['description'],
    largeTextFields: ['description'],
    hideDetail: true,
    badges: (row) => (classFeatureUsage(data, row) ? CLASS_FEATURE_RESTS
      .filter(({ rest }) => classFeatureRecovery(data, row, rest).mode !== 'none')
      .map(({ labelKey }) => badge(t('searchRecharge'), t(labelKey))) : []),
  });
  addRows(QUESTS, 'quetes', 'titre', {
    detailFields: ['pnj', 'lieu', 'recompense', 'description', 'notes'],
    previewFields: ['pnj', 'lieu', 'recompense', 'description', 'notes'],
    largeTextFields: ['description', 'notes'],
    hideDetail: true,
    badges: (row) => {
      const status = QUEST_STATUSES.find(({ value }) => value && value === data[QUESTS.field(row, 'statut')]);
      if (!status) return [];
      let tone = 'score';
      if (status.value === 'terminee') tone = 'positive';
      if (status.value === 'echouee' || status.value === 'abandonnee') tone = 'negative';
      return [badge(t('status'), t(status.labelKey), tone)];
    },
  });
  return entries;
}

/* --------------------------------------------------------------------- search */

/**
 * Free-text search over the visible sections. The best matches are kept, then
 * grouped by section in order of their best hit, with plain section shortcuts
 * last. `options` is the same entries flattened in display order, which is the
 * order keyboard navigation follows.
 */
export function searchSheet(
  entries: SearchEntry[],
  query: string,
  visibleSections: ReadonlySet<string>,
): { groups: SearchGroup[]; options: SearchEntry[] } {
  const scoped = scopedSearch(query);
  if (!scoped.term) return { groups: [], options: [] };

  const matches: SearchEntry[] = matchingEntries(
    entries.filter((entry) => visibleSections.has(entry.section) && (!scoped.section || entry.section === scoped.section)),
    scoped.term,
    MAX_SEARCH_RESULTS,
  );
  const groups: SearchGroup[] = [];
  matches.filter((entry) => entry.kind !== 'section').forEach((entry) => {
    const group = groups.find(({ section }) => section === entry.section);
    if (group) group.entries.push(entry);
    else groups.push({ section: entry.section, label: sectionLabel(entry.section) || t('otherResults'), entries: [entry] });
  });
  const sections = matches.filter((entry) => entry.kind === 'section');
  if (sections.length) groups.push({ section: 'sections', label: t('sections'), entries: sections });

  return { groups, options: groups.flatMap((group) => group.entries) };
}
