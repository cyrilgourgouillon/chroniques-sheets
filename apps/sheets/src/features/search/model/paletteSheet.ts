import { afterAttack, ammunitionOf, weaponRolls } from '@/features/combat/model';
import {
  abilityModifier, afterDeathSave, areDeathSavesOver, DEATH_SAVE_ACTION, formatModifier, initiativeBonus, needsDeathSaves, savingThrowBonus, skillBonus,
  spellAttackBonus, spendPart,
} from '@/features/character/model';
import {
  allowsAdvantage, checkRequest, expressionRequest, readFavoriteRolls, readyRollExpressions, ROLL_MODES, withSheetValues, type RollMode,
} from '@/features/dice/model';
import {
  castingPart, castsSpells, castSpell, knownSpells, slotForSpell,
} from '@/features/magic/model';
import { inBothLanguages, t, type TranslationKey } from '@/shared/i18n';
import { ABILITIES, SKILLS } from '@/shared/sheet/abilities';
import { fieldText } from '@/shared/sheet/fieldText';
import { inventoryQuantity, withStockChanged } from '@/shared/sheet/model';
import { adjustClassFeatureUses, classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import {
  filledRows, ROW_LISTS, rowTitleField, type RowListKey,
} from '@/shared/sheet/rowLists';
import { QUEST_STATUSES } from '@/shared/sheet/questStatuses';
import { SECTIONS, sectionAnchor } from '@/shared/sheet/sections';
import {
  CLASS_FEATURES, INVENTORY, QUESTS, SPELLS, WEAPONS,
} from '@/shared/sheet/sheetLists';
import type { TileId } from '@/shared/sheet/tileLayout';
import type { SheetData } from '@/shared/sheet/types';
import { encyclopediaLink } from '@/shared/utils/encyclopediaLink';
import type { PaletteAction, PaletteEntry } from './paletteTypes';

const MODE_ACTIONS: Record<RollMode, TranslationKey> = { normal: 'roll', avantage: 'advantage', desavantage: 'disadvantage' };

const text = (value: unknown) => fieldText(value).trim();
const joined = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' · ');

/** The same check in its three modes, the wanted one first. */
export function checkActions(label: string, bonus: number, wanted: RollMode): PaletteAction[] {
  const modes = [...ROLL_MODES].sort((left, right) => Number(right.value === wanted) - Number(left.value === wanted));
  return modes.map(({ value }, index) => ({
    id: value,
    label: t(MODE_ACTIONS[value]),
    value: index === 0 ? formatModifier(bonus) : undefined,
    effect: { type: 'roll', request: checkRequest(label, bonus, value) },
  }));
}

/** The dice written next to a weapon, a spell, a feature or an item. */
function expressionActions(data: SheetData, field: string, name: string, mode: RollMode, afterRoll?: (data: SheetData) => SheetData): PaletteAction[] {
  return readyRollExpressions(data, field).flatMap(({ expression: formula, name: rollName }, index) => {
    const title = joined(name, rollName.trim());
    const request = expressionRequest(formula, {
      name: title, label: joined(title, formula), mode, fromSheet: true,
    });
    if (!request) return [];
    return [{
      id: `roll-${index}`,
      label: rollName.trim() || t(allowsAdvantage(request.expression) ? MODE_ACTIONS[mode] : 'roll'),
      value: formula,
      effect: { type: 'roll', request, afterRoll },
    } as const];
  });
}

/** Goes to a part of the page. A block hidden from it has nothing to show. */
function showAction(section: TileId, visible: ReadonlySet<string>, selector: string): PaletteAction[] {
  return visible.has(section) ? [{ id: 'show', label: t('paletteShow'), effect: { type: 'reveal', selector } }] : [];
}

/** A row can be seen on the page, and changed from anywhere. */
const rowActions = (list: RowListKey, row: number, visible: ReadonlySet<string>): PaletteAction[] => [
  ...showAction(ROW_LISTS[list].section, visible, `[data-field="${rowTitleField(list, row)}"]`),
  { id: 'edit', label: t('modify'), effect: { type: 'edit', target: { kind: 'row', list, row } } },
];

const encyclopediaAction = (name: string): PaletteAction => ({ id: 'aidedd', label: 'AideDD ↗', effect: { type: 'link', href: encyclopediaLink(name) } });

/** Rows without a name could not be told apart: the page shows them, the search does not. */
const namedRows = (data: SheetData, list: RowListKey) => filledRows(data, list).filter(({ title }) => title);

function checkEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  const abilities = ABILITIES.flatMap(({ key, labelKey }): PaletteEntry[] => {
    const ability = t(labelKey);
    const show = showAction('caracteristiques', visible, `[data-field="${key}"]`);
    const entry = (kind: 'check' | 'save', titleKey: TranslationKey, wordsKey: TranslationKey, bonus: number, rank: number): PaletteEntry => ({
      key: `${kind}-${key}`,
      icon: 'caracteristiques',
      kind: t(wordsKey),
      title: t(titleKey, { ability }),
      words: `${inBothLanguages(labelKey)} ${inBothLanguages(wordsKey)} ${kind === 'save' ? 'save js' : ''}`,
      rank,
      actions: [...checkActions(t(titleKey, { ability }), bonus, mode), ...show],
    });
    return [
      entry('check', 'abilityCheckFor', 'abilityCheck', abilityModifier(data[key]), 30),
      entry('save', 'savingThrowFor', 'savingThrow', savingThrowBonus(data, key), 31),
    ];
  });
  const skills = SKILLS.map((skill): PaletteEntry => {
    const ability = ABILITIES.find(({ key }) => key === skill.ability);
    return {
      key: `skill-${skill.key}`,
      icon: 'caracteristiques',
      kind: t('paletteSkill'),
      title: t(skill.labelKey),
      detail: ability && t(ability.labelKey),
      words: `${inBothLanguages(skill.labelKey)} ${inBothLanguages('paletteSkill')}`,
      rank: 20,
      actions: [
        ...checkActions(t(skill.labelKey), skillBonus(data, skill), mode),
        ...showAction('caracteristiques', visible, `[data-skill="${skill.key}"]`),
      ],
    };
  });
  const roll = (key: string, label: string, words: string, bonus: number): PaletteEntry => ({
    key, icon: 'combat', kind: t('paletteRoll'), title: label, words, rank: 5, actions: checkActions(label, bonus, mode),
  });
  const others = [roll('initiative', t('initiative'), inBothLanguages('initiative'), initiativeBonus(data))];
  if (castsSpells(data)) others.push(roll('spell-attack', t('spellAttack'), inBothLanguages('spellAttack'), spellAttackBonus(data)));
  if (needsDeathSaves(data) && !areDeathSavesOver(data)) {
    const save = roll('death-save', t('deathSave'), inBothLanguages('deathSave'), 0);
    others.push({
      ...save,
      actions: save.actions.map((action) => (action.effect.type === 'roll' ? {
        ...action,
        value: undefined,
        effect: {
          ...action.effect, afterRoll: afterDeathSave, actionKey: DEATH_SAVE_ACTION, isFinal: true,
        },
      } : action)),
    });
  }
  return [...others, ...abilities, ...skills];
}

function weaponEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  return namedRows(data, 'armes').map(({ row: index, title }) => {
    const {
      attack, attackAndDamage, bonus, damage,
    } = weaponRolls(data, index);
    const both = attackAndDamage(mode);
    const ammunition = ammunitionOf(data, index);
    const afterRoll = afterAttack(data, { ...attack(mode) });
    return {
      key: `weapon-${index}`,
      icon: 'armes',
      kind: t('paletteWeapon'),
      title,
      detail: [text(data[WEAPONS.field(index, 'type_degats')]), ammunition && t('ammunitionLeft', { name: ammunition.name, count: ammunition.left })].filter(Boolean).join(' · '),
      words: `${inBothLanguages('attack')} ${inBothLanguages('damage')} ${inBothLanguages('paletteWeapon')}`,
      text: ['botte', 'proprietes', 'notes'].map((field) => text(data[WEAPONS.field(index, field)])).filter(Boolean).join(' '),
      rank: 0,
      actions: [
        {
          id: 'attack', label: t(mode === 'normal' ? 'paletteAttack' : MODE_ACTIONS[mode]), value: formatModifier(bonus), effect: { type: 'roll', request: attack(mode), afterRoll },
        },
        ...(damage ? [{
          id: 'damage', label: t('damage'), value: damage.expression, effect: { type: 'roll', request: damage.normal },
        } as const] : []),
        ...(both ? [{ id: 'both', label: t('attackAndDamageShort'), effect: { type: 'roll', request: both, afterRoll } } as const] : []),
        ...expressionActions(data, WEAPONS.field(index, 'jets'), title, mode),
        ...rowActions('armes', index, visible),
      ],
    };
  });
}

function spellEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  return knownSpells(data).filter(({ title }) => title).map((spell): PaletteEntry => {
    const slot = spell.level ? slotForSpell(data, spell.level) : undefined;
    let level = '';
    if (spell.level === 0) level = t('cantripsShort');
    else if (spell.level) level = t('levelNumber', { level: spell.level });
    return {
      key: `spell-${spell.row}`,
      icon: 'sorts',
      kind: t('paletteSpell'),
      title: spell.title,
      detail: joined(level, spell.time, spell.range, spell.concentration && t('concentration'), spell.ritual && t('ritual')),
      words: inBothLanguages('paletteSpell'),
      text: spell.description,
      rank: 1,
      actions: [
        // A cantrip has no slot to spend: rolling its dice is casting it.
        ...expressionActions(data, SPELLS.field(spell.row, 'jets'), spell.title, mode, spell.level === 0 ? (current) => spendPart(current, castingPart(spell.time)) : undefined),
        ...(slot ? [{
          id: 'spend',
          label: t('paletteSpendSlot', { level: slot.spellLevel }),
          value: t('featureUsageCount', { remaining: slot.total - slot.spent, maximum: slot.total }),
          effect: {
            type: 'change', change: (current: SheetData) => castSpell(current, spell, slot.spellLevel), message: t('paletteSlotSpent', { level: slot.spellLevel, remaining: slot.total - slot.spent - 1 }),
          },
        } as const] : []),
        ...rowActions('sorts', spell.row, visible),
        encyclopediaAction(spell.title),
      ],
    };
  });
}

function featureEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  return namedRows(data, 'capacites').map(({ row: index, title: name }): PaletteEntry => {
    const usage = classFeatureUsage(data, index);
    return {
      key: `feature-${index}`,
      icon: 'capacites',
      kind: t('paletteFeature'),
      title: name,
      words: inBothLanguages('paletteFeature'),
      text: fieldText(data[CLASS_FEATURES.field(index, 'description')]),
      rank: 2,
      actions: [
        ...expressionActions(data, CLASS_FEATURES.field(index, 'jets'), name, mode),
        ...(usage ? [{
          id: 'use',
          label: t('useFeature'),
          value: t('featureUsageCount', usage),
          disabled: usage.remaining === 0,
          effect: {
            type: 'change', change: (current: SheetData) => adjustClassFeatureUses(current, index, 1), message: t('paletteFeatureUsed', { name, remaining: usage.remaining - 1, maximum: usage.maximum }),
          },
        } as const] : []),
        ...rowActions('capacites', index, visible),
        encyclopediaAction(name),
      ],
    };
  });
}

function bagEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  const items = namedRows(data, 'inventaire').map(({ row: index, title }): PaletteEntry => {
    const quantity = inventoryQuantity(data, index);
    const stock = (change: 1 | -1): PaletteAction => ({
      id: change > 0 ? 'more' : 'less',
      label: change > 0 ? '+1' : '−1',
      disabled: quantity + change < 0,
      effect: {
        type: 'change', change: (current) => withStockChanged(current, index, change), message: t('paletteStockChanged', { name: title, before: quantity, after: quantity + change }),
      },
    });
    return {
      key: `item-${index}`,
      icon: 'equipement',
      kind: t('paletteItem'),
      title,
      detail: `× ${quantity}`,
      words: inBothLanguages('paletteItem'),
      rank: 3,
      actions: [
        ...expressionActions(data, INVENTORY.field(index, 'jets'), title, mode),
        ...(quantity ? [stock(-1)] : []),
        stock(1),
        ...rowActions('inventaire', index, visible),
      ],
    };
  });
  const links = namedRows(data, 'liens_magiques').map(({ row: index, title }): PaletteEntry => ({
    key: `link-${index}`,
    icon: 'equipement',
    kind: t('paletteItem'),
    title,
    words: inBothLanguages('magicItems'),
    rank: 4,
    actions: [...rowActions('liens_magiques', index, visible), encyclopediaAction(title)],
  }));
  return [...items, ...links];
}

function questEntries(data: SheetData, visible: ReadonlySet<string>): PaletteEntry[] {
  return namedRows(data, 'quetes').map(({ row: index, title }) => ({
    key: `quest-${index}`,
    icon: 'quetes',
    kind: t('paletteQuest'),
    title,
    detail: joined(text(data[QUESTS.field(index, 'pnj')]), text(data[QUESTS.field(index, 'lieu')])),
    words: inBothLanguages('paletteQuest'),
    text: ['recompense', 'description', 'notes'].map((column) => text(data[QUESTS.field(index, column)])).filter(Boolean).join('\n'),
    rank: 6,
    actions: [
      ...rowActions('quetes', index, visible),
      // Named after the quest, as in `quête luth terminée`, a status comes first.
      ...QUEST_STATUSES.filter(({ value }) => value !== (text(data[QUESTS.field(index, 'statut')]) || QUEST_STATUSES[0].value)).map(({ value, labelKey }): PaletteAction => ({
        id: `status-${value}`,
        label: t(labelKey),
        effect: { type: 'change', change: (current) => ({ ...current, [QUESTS.field(index, 'statut')]: value }), message: `${title} : ${t(labelKey).toLocaleLowerCase()}` },
      })),
    ],
  }));
}

/** What players also call these blocks. */
const SECTION_WORDS: Partial<Record<TileId, string>> = {
  equipement: 'inventaire objets magiques lies equipement inventory magic items attuned gear equipment', quetes: 'missions journal log', capacites: 'aptitudes traits dons talents feats traits', sorts: 'grimoire spells spellbook', armes: 'armes weapons', header: 'histoire personnalite ideal lien defaut apparence story backstory personality ideal bond flaw',
};

const sectionEntries = (visible: ReadonlySet<string>): PaletteEntry[] => SECTIONS.filter(({ id }) => visible.has(id)).map(({ id, labelKey }) => ({
  key: `section-${id}`,
  icon: id,
  kind: t('paletteBlock'),
  title: t(labelKey),
  words: `${inBothLanguages(labelKey)} ${SECTION_WORDS[id] ?? ''} ${inBothLanguages('paletteBlock')}`,
  rank: 12,
  actions: showAction(id, visible, `#${sectionAnchor(id)}`).map((action) => ({ ...action, label: t('paletteGo') })),
}));

const favoriteEntries = (data: SheetData, mode: RollMode): PaletteEntry[] => readFavoriteRolls(data).flatMap(({ name, expression: typed }, index) => {
  const expression = withSheetValues(typed, data);
  const request = expressionRequest(expression, { name, label: joined(name, expression), mode });
  return request ? [{
    key: `favorite-${index}`,
    icon: 'die',
    kind: t('paletteFavorite'),
    title: name,
    detail: expression,
    words: inBothLanguages('paletteFavorite'),
    rank: 4,
    actions: [{
      id: 'roll', label: t('roll'), value: expression, effect: { type: 'roll', request },
    }],
  } satisfies PaletteEntry] : [];
});

/** Everything on the sheet that can be rolled, used or shown. A thing with nothing to do is left out. */
export const sheetEntries = (data: SheetData, visible: ReadonlySet<string>, mode: RollMode = 'normal'): PaletteEntry[] => [
  ...weaponEntries(data, mode, visible),
  ...spellEntries(data, mode, visible),
  ...featureEntries(data, mode, visible),
  ...bagEntries(data, mode, visible),
  ...favoriteEntries(data, mode),
  ...questEntries(data, visible),
  ...checkEntries(data, mode, visible),
  ...sectionEntries(visible),
].filter(({ actions }) => actions.length > 0);
