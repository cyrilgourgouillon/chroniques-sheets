import {
  ABILITIES, SKILLS, sortSkills,
} from '@/features/character';
import {
  abilityModifier, abilityScore, formatModifier, isFlagged, savingThrowBonus, skillBonus, skillMultiplier,
} from '@/features/character/model';
import { RollButton } from '@/features/dice';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import SummarySection from './SummarySection';

/** A dot for proficiency, two for expertise. */
function ProficiencyMark({ rank }: { rank: number }) {
  if (!rank) return null;
  return <i className="summary-proficiency" data-rank={rank} title={t(rank > 1 ? 'expertise' : 'proficient')} aria-hidden="true" />;
}

/** The raw ability check and the saving throw, side by side: the two rolls a table asks for by ability. */
export function SummaryAbilities() {
  const { data } = useSheet();
  return (
    <SummarySection title={t('checksAndSaves')} className="summary-saves" anchor="summary-checks">
      <table className="summary-abilities">
        <thead>
          <tr>
            <th scope="col">{t('ability')}</th>
            <th scope="col">{t('abilityCheck')}</th>
            <th scope="col">{t('savingThrow')}</th>
          </tr>
        </thead>
        <tbody>
          {ABILITIES.map(({ key, labelKey }) => {
            const ability = t(labelKey);
            const check = abilityModifier(data[key]);
            const save = savingThrowBonus(data, key);
            return (
              <tr key={key}>
                <th scope="row">
                  {ability}
                  {' '}
                  <small>{abilityScore(data[key])}</small>
                </th>
                <td>
                  <RollButton label={t('abilityCheckFor', { ability })} bonus={check} className="roll-chip">
                    <b>{formatModifier(check)}</b>
                  </RollButton>
                </td>
                <td>
                  <RollButton label={t('savingThrowFor', { ability })} bonus={save} className="roll-chip">
                    <ProficiencyMark rank={isFlagged(data, `save_${key}`) ? 1 : 0} />
                    <b>{formatModifier(save)}</b>
                  </RollButton>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </SummarySection>
  );
}

export function SummarySkills() {
  const { data } = useSheet();
  return (
    <SummarySection title={t('skills')} className="summary-skill-card" anchor="summary-skills">
      <div className="summary-skills">
        {sortSkills(SKILLS).map((skill) => (
          <RollButton key={skill.key} label={t(skill.labelKey)} bonus={skillBonus(data, skill)} className="summary-skill">
            <ProficiencyMark rank={isFlagged(data, skill.key) ? Math.min(2, skillMultiplier(data, skill.key)) : 0} />
            <span>{t(skill.labelKey)}</span>
            <b>{formatModifier(skillBonus(data, skill))}</b>
          </RollButton>
        ))}
      </div>
    </SummarySection>
  );
}
