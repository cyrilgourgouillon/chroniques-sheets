import {
  SLOT_PROGRESSIONS, slotProgression, spellSlotOverrideField, spellSlotRows, withSlotProgression, type SlotProgression,
} from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { Choice, NumberLine, Section } from '../fields';
import { hasOwnSlots } from '../model/levelChanges';

const PROGRESSION_KEYS = {
  full: ['slotsFull', 'slotsFullFor'],
  half: ['slotsHalf', 'slotsHalfFor'],
  third: ['slotsThird', 'slotsThirdFor'],
  pact: ['slotsPact', 'slotsPactFor'],
} as const satisfies Record<SlotProgression, unknown>;

/** How many slots of each level the character has. A field left empty follows the level of the character. */
export default function SlotsPanel() {
  const { data, apply } = useSheet();
  const slots = spellSlotRows(data);
  const progression = slotProgression(data);
  const backToLevel = () => apply((sheet) => ({ ...sheet, ...Object.fromEntries(slots.map(({ spellLevel }) => [spellSlotOverrideField(spellLevel), ''])) }));
  return (
    <>
      <Section title={t('slotsProgression')}>
        <Choice
          big
          label={t('slotsProgression')}
          value={progression}
          options={SLOT_PROGRESSIONS.map((value) => ({ value, label: t(PROGRESSION_KEYS[value][0]), detail: t(PROGRESSION_KEYS[value][1]) }))}
          onPick={(value) => apply((sheet) => withSlotProgression(sheet, SLOT_PROGRESSIONS.find((known) => known === value) ?? 'full'))}
        />
        {progression === 'pact' && <p className="aside">{t('pactMagicHint')}</p>}
      </Section>
      <Section title={t('slotsByLevel')}>
        <p className="aside">{t('slotsHint')}</p>
        {slots.map(({ spellLevel, defaultTotal }) => (
          <NumberLine key={spellLevel} label={t('levelNumber', { level: spellLevel })} field={spellSlotOverrideField(spellLevel)} max={20} placeholder={String(defaultTotal)} />
        ))}
        {hasOwnSlots(data) && <button type="button" className="quiet" onClick={backToLevel}>{t('slotsBackToLevel')}</button>}
      </Section>
    </>
  );
}
