import { characterStates, ConcentrationSave, exhaustionEffect } from '@/features/character';
import {
  CONDITIONS, exhaustionLevel, hasCondition, MAX_EXHAUSTION, withCondition, withExhaustion,
} from '@/features/character/model';
import { t } from '@/shared/i18n';
import { concentrationSpell, endConcentration } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  Line, Section, Stepper, Switch,
} from '../fields';

/** Every condition with what it does: the rules are read where they are applied. */
export default function StatesPanel() {
  const { data, apply } = useSheet();
  const spell = concentrationSpell(data);
  const exhaustion = exhaustionLevel(data);
  return (
    <>
      <Section title={t('concentration')}>
        {spell ? (
          <>
            <ConcentrationSave />
            <Line label={spell}><button type="button" className="quiet" aria-label={t('stopConcentratingOn', { name: spell })} onClick={() => apply(endConcentration)}>{t('stopConcentrating')}</button></Line>
            <p className="aside">{characterStates(data)[0].effect}</p>
          </>
        ) : <p className="aside">{t('concentrationNone')}</p>}
      </Section>
      <Section title={t('states')}>
        {CONDITIONS.map(({ value, labelKey, effectKey }) => (
          <Switch key={value} label={t(labelKey)} hint={t(effectKey)} checked={hasCondition(data, value)} onChange={(isActive) => apply((sheet) => withCondition(sheet, value, isActive))} />
        ))}
      </Section>
      <Section>
        <Line label={t('exhaustion')}>
          <Stepper label={t('exhaustion')} value={exhaustion ? String(exhaustion) : ''} max={MAX_EXHAUSTION} onChange={(level) => apply((sheet) => withExhaustion(sheet, Number.parseInt(level, 10) || 0))} />
        </Line>
        <p className="aside">{exhaustion ? exhaustionEffect(exhaustion) : t('exhaustionHint')}</p>
      </Section>
    </>
  );
}
