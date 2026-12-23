import {
  derivedSpellAttackBonus, derivedSpellcastingModifier, derivedSpellSaveDC, spellcastingAbility,
} from '@/features/character/model';
import { spellSlotRows } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import type { EditTarget } from '@/shared/sheet/editing';
import { useSheet } from '@/shared/sheet/SheetContext';
import { formatModifier } from '@/shared/utils/formatModifier';
import {
  AutoLine, Choice, Line, Section,
} from '../fields';
import { abilityOptions } from './abilityOptions';

/** Where the magic comes from, what it is worth, and how much of it there is. */
export default function CastingPanel({ goTo }: { goTo: (target: EditTarget) => void }) {
  const { data, update } = useSheet();
  const totals = spellSlotRows(data).map(({ total }) => total).filter(Boolean).join(', ');
  return (
    <>
      <Section title={t('magicSourceQuestion')}>
        <Choice label={t('spellcastingAbility')} value={spellcastingAbility(data)} options={abilityOptions(data)} onPick={(ability) => update('caracteristique_incantation', ability)} />
      </Section>
      <Section title={t('computedBySheet')}>
        <AutoLine label={t('modifier')} field="modificateur_incantation" computed={formatModifier(derivedSpellcastingModifier(data))} />
        <AutoLine label={t('spellSaveDc')} field="dd_sauvegarde" computed={String(derivedSpellSaveDC(data))} />
        <AutoLine label={t('spellAttack')} field="bonus_attaque_sort" computed={formatModifier(derivedSpellAttackBonus(data))} />
        <Line label={t('slots')}>
          <span className="auto">
            <b>{totals || t('noneYet')}</b>
            <button type="button" className="quiet" data-leads-to="slots" aria-label={t('editSlots')} onClick={() => goTo({ kind: 'slots' })}>{t('modify')}</button>
          </span>
        </Line>
      </Section>
    </>
  );
}
