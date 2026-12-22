import {
  derivedSpellAttackBonus, derivedSpellcastingModifier, derivedSpellSaveDC, spellcastingAbility,
} from '@/features/character/model';
import { PACT_MAGIC_FIELD, spellSlotOverrideField, spellSlotRows } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { formatModifier } from '@/shared/utils/formatModifier';
import {
  AutoLine, Choice, FlagSwitch, Fold, Folds, NumberLine, Section,
} from '../fields';
import { abilityOptions } from './abilityOptions';

/** Where the magic comes from, what it is worth, and how much of it there is. */
export default function CastingPanel() {
  const { data, update, apply } = useSheet();
  const slots = spellSlotRows(data);
  const forced = slots.some(({ spellLevel }) => fieldText(data[spellSlotOverrideField(spellLevel)]).trim());
  const totals = slots.map(({ total }) => total).filter(Boolean).join(', ') || t('noneYet');
  return (
    <>
      <Section title={t('magicSourceQuestion')}>
        <Choice label={t('spellcastingAbility')} value={spellcastingAbility(data)} options={abilityOptions(data)} onPick={(ability) => update('caracteristique_incantation', ability)} />
      </Section>
      <Section title={t('computedBySheet')}>
        <AutoLine label={t('modifier')} field="modificateur_incantation" computed={formatModifier(derivedSpellcastingModifier(data))} />
        <AutoLine label={t('spellSaveDc')} field="dd_sauvegarde" computed={String(derivedSpellSaveDC(data))} />
        <AutoLine label={t('spellAttack')} field="bonus_attaque_sort" computed={formatModifier(derivedSpellAttackBonus(data))} />
      </Section>
      <Section><FlagSwitch field={PACT_MAGIC_FIELD} label={t('pactMagic')} hint={t('pactMagicHint')} /></Section>
      <Folds>
        <Fold title={t('slots')} summary={t(forced ? 'slotsChanged' : 'slotsByLevel', { totals })}>
          {slots.map(({ spellLevel, defaultTotal }) => (
            <NumberLine key={spellLevel} label={t('levelNumber', { level: spellLevel })} field={spellSlotOverrideField(spellLevel)} max={20} placeholder={String(defaultTotal)} />
          ))}
          {forced && (
            <button type="button" className="quiet" onClick={() => apply((sheet) => ({ ...sheet, ...Object.fromEntries(slots.map(({ spellLevel }) => [spellSlotOverrideField(spellLevel), ''])) }))}>
              {t('slotsBackToLevel')}
            </button>
          )}
        </Fold>
      </Folds>
    </>
  );
}
