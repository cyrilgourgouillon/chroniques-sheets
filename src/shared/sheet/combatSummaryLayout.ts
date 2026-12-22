export const COMBAT_SUMMARY_BLOCKS = [
  { id: 'statistics', labelKey: 'combatStatistics', defaultVisible: true },
  { id: 'attacks', labelKey: 'attacks', defaultVisible: true },
  { id: 'classFeatures', labelKey: 'classFeaturesHeading', defaultVisible: true },
  { id: 'items', labelKey: 'combatItems', defaultVisible: true },
  { id: 'spellcasting', labelKey: 'spellcasting', defaultVisible: true },
  { id: 'spellSlots', labelKey: 'spellSlots', defaultVisible: true },
  { id: 'spells', labelKey: 'combatSpells', defaultVisible: true },
  { id: 'savingThrows', labelKey: 'checksAndSaves', defaultVisible: true },
  { id: 'skills', labelKey: 'skills', defaultVisible: true },
  { id: 'coins', labelKey: 'coins', defaultVisible: false },
  { id: 'appearance', labelKey: 'appearance', defaultVisible: false },
] as const;

type BlockId = (typeof COMBAT_SUMMARY_BLOCKS)[number]['id'];
type BlockVisibility = Record<BlockId, boolean>;

export function readCombatSummaryLayout(value: unknown): BlockVisibility {
  const saved = value && typeof value === 'object' ? value as Partial<BlockVisibility> : {};
  return Object.fromEntries(COMBAT_SUMMARY_BLOCKS.map(({ id, defaultVisible }) => [
    id,
    typeof saved[id] === 'boolean' ? saved[id] : defaultVisible,
  ])) as BlockVisibility;
}
