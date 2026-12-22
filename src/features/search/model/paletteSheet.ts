import {
  castsSpells, combatFeatures, combatSpells, weaponRolls,
} from '@/features/combat/model';
import {
  abilityModifier, afterDeathSave, areDeathSavesOver, formatModifier, initiativeBonus, needsDeathSaves, savingThrowBonus, skillBonus,
  spellAttackBonus,
} from '@/features/character/model';
import {
  allowsAdvantage, checkRequest, expressionRequest, readFavoriteRolls, readyRollExpressions, ROLL_MODES, withSheetValues, type RollMode,
} from '@/features/dice/model';
import { spellSlotRows, spendSpellSlot } from '@/features/magic/model';
import { inBothLanguages, t, type TranslationKey } from '@/shared/i18n';
import { ABILITIES, SKILLS } from '@/shared/sheet/abilities';
import { fieldText } from '@/shared/sheet/fieldText';
import { inventoryQuantity, listRowCount, withStockChanged } from '@/shared/sheet/model';
import { adjustClassFeatureUses, classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { foldField, SECTIONS, sectionAnchor } from '@/shared/sheet/sections';
import {
  CLASS_FEATURES, INVENTORY, MAGIC_ITEMS, QUESTS, SPELLS, WEAPONS, type SheetList,
} from '@/shared/sheet/sheetLists';
import type { TileId } from '@/shared/sheet/tileLayout';
import type { SheetData } from '@/shared/sheet/types';
import { range } from '@/shared/utils/range';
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
function expressionActions(data: SheetData, field: string, name: string, mode: RollMode): PaletteAction[] {
  return readyRollExpressions(data, field).flatMap(({ expression: formula, name: rollName }, index) => {
    const title = joined(name, rollName.trim());
    const request = expressionRequest(formula, { name: title, label: joined(title, formula), mode });
    if (!request) return [];
    return [{
      id: `roll-${index}`,
      label: rollName.trim() || t(allowsAdvantage(request.expression) ? MODE_ACTIONS[mode] : 'roll'),
      value: formula,
      effect: { type: 'roll', request },
    } as const];
  });
}

/** Only touches what is really folded: looking at a row is not a change to undo. */
export function unfolded(data: SheetData, fields: (string | undefined)[]): SheetData {
  const folded = fields.filter((field) => field !== undefined && data[field] === 'true');
  return folded.length ? { ...data, ...Object.fromEntries(folded.map((field) => [field, 'false'])) } : data;
}

/** Opens the block, the row and its field. A block hidden from the sheet has nothing to show. */
function showAction(section: TileId, visible: ReadonlySet<string>, target: { selector: string; focus?: boolean; foldedField?: string }): PaletteAction[] {
  if (!visible.has(section)) return [];
  const { selector, focus = true, foldedField } = target;
  return [{
    id: 'show',
    label: t('paletteShow'),
    effect: {
      type: 'reveal', section, selector, takeFocus: focus, prepare: (data) => unfolded(data, [foldField(section), foldedField]),
    },
  }];
}

const encyclopediaAction = (name: string): PaletteAction => ({
  id: 'aidedd', label: 'AideDD ↗', effect: { type: 'link', href: `https://www.aidedd.org/search/?${new URLSearchParams({ q: name }).toString()}` },
});

const row = (section: TileId, list: SheetList, index: number, column: string) => ({
  selector: `[data-field="${list.field(index, column)}"]`,
  foldedField: section === 'equipement' ? undefined : list.field(index, 'replie'),
});

const namedRows = (data: SheetData, list: SheetList, column: string) => range(listRowCount(data, list))
  .map((index) => ({ index, title: text(data[list.field(index, column)]) }))
  .filter(({ title }) => title);

function checkEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  const abilities = ABILITIES.flatMap(({ key, labelKey }): PaletteEntry[] => {
    const ability = t(labelKey);
    const show = showAction('caracteristiques', visible, { selector: `[data-field="${key}"]` });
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
        ...showAction('caracteristiques', visible, { selector: `[data-skill="${skill.key}"]`, focus: false }),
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
      actions: save.actions.map((action) => (action.effect.type === 'roll' ? { ...action, value: undefined, effect: { ...action.effect, afterRoll: afterDeathSave } } : action)),
    });
  }
  return [...others, ...abilities, ...skills];
}

function weaponEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  return namedRows(data, WEAPONS, 'nom').map(({ index, title }) => {
    const {
      attack, attackAndDamage, bonus, damage,
    } = weaponRolls(data, index);
    const both = attackAndDamage(mode);
    return {
      key: `weapon-${index}`,
      icon: 'armes',
      kind: t('paletteWeapon'),
      title,
      detail: text(data[WEAPONS.field(index, 'type_degats')]),
      words: `${inBothLanguages('attack')} ${inBothLanguages('damage')} ${inBothLanguages('paletteWeapon')}`,
      text: text(data[WEAPONS.field(index, 'notes')]),
      rank: 0,
      actions: [
        {
          id: 'attack', label: t(mode === 'normal' ? 'paletteAttack' : MODE_ACTIONS[mode]), value: formatModifier(bonus), effect: { type: 'roll', request: attack(mode) },
        },
        ...(damage ? [{
          id: 'damage', label: t('damage'), value: damage.expression, effect: { type: 'roll', request: damage.normal },
        } as const] : []),
        ...(both ? [{ id: 'both', label: t('attackAndDamageShort'), effect: { type: 'roll', request: both } } as const] : []),
        ...expressionActions(data, WEAPONS.field(index, 'jets'), title, mode),
        ...showAction('armes', visible, row('armes', WEAPONS, index, 'nom')),
      ],
    };
  });
}

function spellEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  const slots = spellSlotRows(data);
  return combatSpells(data, true).map((spell): PaletteEntry => {
    const slot = spell.level ? slots.find(({ spellLevel, total, spent }) => spellLevel >= (spell.level ?? 0) && spent < total) : undefined;
    let level = '';
    if (spell.level === 0) level = t('cantripsShort');
    else if (spell.level) level = t('levelNumber', { level: spell.level });
    return {
      key: `spell-${spell.row}`,
      icon: 'sorts',
      kind: t('paletteSpell'),
      title: spell.name,
      detail: joined(level, spell.time, spell.range, spell.concentration && t('concentration'), spell.ritual && t('ritual')),
      words: inBothLanguages('paletteSpell'),
      text: spell.description,
      rank: 1,
      actions: [
        ...expressionActions(data, SPELLS.field(spell.row, 'jets'), spell.name, mode),
        ...(slot ? [{
          id: 'spend',
          label: t('paletteSpendSlot', { level: slot.spellLevel }),
          value: t('featureUsageCount', { remaining: slot.total - slot.spent, maximum: slot.total }),
          effect: {
            type: 'change', change: (current: SheetData) => spendSpellSlot(current, slot.spellLevel), message: t('paletteSlotSpent', { level: slot.spellLevel, remaining: slot.total - slot.spent - 1 }),
          },
        } as const] : []),
        ...showAction('sorts', visible, row('sorts', SPELLS, spell.row, 'nom')),
        encyclopediaAction(spell.name),
      ],
    };
  });
}

function featureEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  return combatFeatures(data, true).map(({ row: index, name, description }): PaletteEntry => {
    const usage = classFeatureUsage(data, index);
    return {
      key: `feature-${index}`,
      icon: 'capacites',
      kind: t('paletteFeature'),
      title: name,
      words: inBothLanguages('paletteFeature'),
      text: description,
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
        ...showAction('capacites', visible, row('capacites', CLASS_FEATURES, index, 'titre')),
        encyclopediaAction(name),
      ],
    };
  });
}

function bagEntries(data: SheetData, mode: RollMode, visible: ReadonlySet<string>): PaletteEntry[] {
  const items = namedRows(data, INVENTORY, 'nom').map(({ index, title }): PaletteEntry => {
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
        ...showAction('equipement', visible, row('equipement', INVENTORY, index, 'nom')),
      ],
    };
  });
  const links = namedRows(data, MAGIC_ITEMS, '').map(({ index, title }): PaletteEntry => ({
    key: `link-${index}`,
    icon: 'equipement',
    kind: t('paletteItem'),
    title,
    words: inBothLanguages('magicItemLinks'),
    rank: 4,
    actions: showAction('equipement', visible, { selector: `[data-field="${MAGIC_ITEMS.field(index)}"]` }),
  }));
  return [...items, ...links];
}

function questEntries(data: SheetData, visible: ReadonlySet<string>): PaletteEntry[] {
  return namedRows(data, QUESTS, 'titre').map(({ index, title }) => ({
    key: `quest-${index}`,
    icon: 'quetes',
    kind: t('paletteQuest'),
    title,
    detail: joined(text(data[QUESTS.field(index, 'pnj')]), text(data[QUESTS.field(index, 'lieu')])),
    words: inBothLanguages('paletteQuest'),
    text: ['recompense', 'description', 'notes'].map((column) => text(data[QUESTS.field(index, column)])).filter(Boolean).join('\n'),
    rank: 6,
    actions: showAction('quetes', visible, row('quetes', QUESTS, index, 'titre')),
  }));
}

const sectionEntries = (visible: ReadonlySet<string>): PaletteEntry[] => SECTIONS.filter(({ id }) => visible.has(id)).map(({ id, labelKey }) => ({
  key: `section-${id}`,
  icon: id,
  kind: t('paletteBlock'),
  title: t(labelKey),
  words: `${inBothLanguages(labelKey)} ${inBothLanguages('paletteBlock')}`,
  rank: 12,
  actions: showAction(id, visible, { selector: `#${sectionAnchor(id)}` }).map((action) => ({ ...action, label: t('paletteGo') })),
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
